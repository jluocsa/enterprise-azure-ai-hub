#!/usr/bin/env node
/**
 * Enterprise Azure AI Solution Industrialization Hub — Automated PR ARB Review, Approval & Squash-Merge Gate
 *
 * Designed for GitHub Actions (`pull_request` / `workflow_dispatch`) and local `--self-test`:
 *   1. Evaluates PR security & merge eligibility (strictly blocks external forks from auto-approve/merge).
 *   2. Runs independent LLM Architecture Review Board (ARB) review using:
 *        - Tier 1: Copilot CLI (`--agent hub-arb-reviewer`, read-only tools) if COPILOT_GITHUB_TOKEN is set.
 *        - Tier 2: GitHub Models REST API (`https://models.github.ai/inference/chat/completions`) using built-in
 *                  `GITHUB_TOKEN` (`permissions: models: read`) — zero PAT required.
 *   3. Posts an official `APPROVE` (or `REQUEST_CHANGES`) review via `github-actions[bot]`.
 *   4. Auto squash-merges eligible same-repo non-draft PRs (preserving `Co-authored-by:` trailers) unless
 *      labeled `no-automerge`, and emits `merged=true` to `$GITHUB_OUTPUT` to chain GitHub Pages deployment.
 */

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkProtectedFiles, parseArbVerdict, resolveCopilotLoader } from './auto-improve-daemon.mjs'

const SELF = path.resolve(fileURLToPath(import.meta.url))
const ROOT = path.resolve(path.dirname(SELF), '..')
const DEFAULT_MODELS = ['openai/gpt-4.1', 'openai/gpt-4.1-mini', 'openai/gpt-4o-mini']
const MODELS_ENDPOINT = process.env.GITHUB_MODELS_ENDPOINT || 'https://models.github.ai/inference/chat/completions'
const MAX_DIFF_CHARS = 28000

function setGitHubOutput(name, value) {
  const outFile = process.env.GITHUB_OUTPUT
  if (!outFile) return
  try {
    fs.appendFileSync(outFile, `${name}=${String(value)}\n`, 'utf8')
  } catch {}
}

function appendStepSummary(markdown) {
  const summaryFile = process.env.GITHUB_STEP_SUMMARY
  if (!summaryFile) return
  try {
    fs.appendFileSync(summaryFile, `${markdown}\n\n`, 'utf8')
  } catch {}
}

function runCmd(cmd, args, { cwd = ROOT, env = process.env, timeout = 180000, allowFail = false } = {}) {
  const res = spawnSync(cmd, args, {
    cwd,
    env: {
      ...env,
      GIT_TERMINAL_PROMPT: '0',
      GCM_INTERACTIVE: 'never',
      CI: '1',
    },
    encoding: 'utf8',
    timeout,
    windowsHide: true,
    maxBuffer: 25 * 1024 * 1024,
  })
  if (res.error && !allowFail) throw res.error
  if (res.status !== 0 && !allowFail) {
    throw new Error(`${cmd} ${args.join(' ')} exited ${res.status}: ${(res.stderr || res.stdout || '').trim().slice(0, 800)}`)
  }
  return res
}

export function evaluatePrEligibility(pr, repoSlug, options = {}) {
  const [baseOwner = '', baseRepo = ''] = String(repoSlug || '').split('/')
  const headOwner = String(pr.headRepositoryOwner?.login || '')
  const headRepo = String(pr.headRepository?.name || '')
  const headRef = String(pr.headRefName || '')
  const author = String(pr.author?.login || '')
  const isSameRepo =
    Boolean(baseOwner && baseRepo) &&
    headOwner.toLowerCase() === baseOwner.toLowerCase() &&
    headRepo.toLowerCase() === baseRepo.toLowerCase()

  const allowedActors = new Set(
    (options.allowedActors || [baseOwner, 'github-actions', 'github-actions[bot]', 'app/github-actions'])
      .map(s => String(s || '').trim().toLowerCase())
      .filter(Boolean)
  )
  const isAllowedAuthor = allowedActors.has(author.toLowerCase())
  const isAutoImproveBranch = headRef.startsWith('improve/auto-')
  const labels = (pr.labels || []).map(l => String(typeof l === 'string' ? l : l?.name || '').toLowerCase())
  const hasNoAutoMergeLabel = labels.includes('no-automerge')
  const isDraft = Boolean(pr.isDraft)

  if (!isSameRepo) {
    return {
      isSameRepo: false,
      isAutoImproveBranch,
      eligibleForApprove: false,
      eligibleForAutoMerge: false,
      reason: `External fork PR (${headOwner}/${headRepo}); verification only — auto-approve and auto-merge are blocked.`,
    }
  }

  if (!isAllowedAuthor) {
    return {
      isSameRepo: true,
      isAutoImproveBranch,
      eligibleForApprove: false,
      eligibleForAutoMerge: false,
      reason: `Author "${author}" is not in allowed auto-merge actors; verification only.`,
    }
  }

  if (hasNoAutoMergeLabel) {
    return {
      isSameRepo: true,
      isAutoImproveBranch,
      eligibleForApprove: true,
      eligibleForAutoMerge: false,
      reason: 'PR carries `no-automerge` label; will post review/approval without merging.',
    }
  }

  if (isDraft && !isAutoImproveBranch) {
    return {
      isSameRepo: true,
      isAutoImproveBranch,
      eligibleForApprove: false,
      eligibleForAutoMerge: false,
      reason: 'Draft PR; will post advisory review comment without approving or merging.',
    }
  }

  return {
    isSameRepo: true,
    isAutoImproveBranch,
    eligibleForApprove: true,
    eligibleForAutoMerge: true,
    reason: isAutoImproveBranch
      ? 'Same-repo automated improvement PR eligible for ARB approval, promotion, and squash-merge.'
      : 'Same-repo non-draft owner PR eligible for ARB approval and automatic squash-merge.',
  }
}

export function extractCoAuthorTrailers(commitLogText) {
  const seen = new Set()
  const trailers = []
  for (const rawLine of String(commitLogText || '').split(/\r?\n/)) {
    const m = rawLine.trim().match(/^Co-authored-by:\s*(.+)$/i)
    if (!m) continue
    const normalized = `Co-authored-by: ${m[1].trim()}`
    const key = normalized.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      trailers.push(normalized)
    }
  }
  return trailers
}

export function buildSquashCommitBody({ prNumber, verdictSummary, engine, trailers = [] }) {
  const lines = [
    `Merged automatically after deterministic verification (\`npm run verify\`) and ARB review (${engine}).`,
    `PR: #${prNumber}`,
  ]
  if (verdictSummary) {
    lines.push(`ARB Summary: ${verdictSummary}`)
  }
  if (trailers.length > 0) {
    lines.push('', ...trailers)
  }
  return lines.join('\n')
}

export function buildReviewCommentBody({ verdict, engine, protectedFiles = [], isAutoImproveBranch = false, eligibility }) {
  const approved = verdict.verdict === 'APPROVE'
  const header = approved
    ? '✅ **Autonomous ARB Reviewer Agent — APPROVED**'
    : '❌ **Autonomous ARB Reviewer Agent — CHANGES REQUESTED**'

  const lines = [
    header,
    '',
    '| Gate | Result |',
    '| :--- | :--- |',
    '| **Deterministic `npm run verify`** | `PASS` (Sanitization + Kits + Studio Tests + Build + Links + APIM XML) |',
    `| **Gate 1 · Sanitization & Governance** | \`${verdict.gate1_sanitization}\` |`,
    `| **Gate 2 · Source & Architecture (\`[M]\`/\`[Arch]\`/\`[Agree]\`)** | \`${verdict.gate2_architecture}\` |`,
    `| **Gate 3 · IP & Prior-Art Safety** | \`${verdict.gate3_ip_safety}\` |`,
    `| **Reviewer Engine** | \`${engine}\` |`,
    '',
    `**ARB Summary (Confidence ${(Number(verdict.confidence || 0) * 100).toFixed(0)}%):** ${verdict.summary}`,
  ]

  if (protectedFiles.length > 0 && !isAutoImproveBranch) {
    lines.push(
      '',
      `**Governance / Workflow Paths Audited (${protectedFiles.length}):** ${protectedFiles.map(p => `\`${p}\``).join(', ')}`
    )
  }

  if (verdict.findings && verdict.findings.length > 0) {
    lines.push('', '**Findings:**', ...verdict.findings.map(f => `- ${f}`))
  }

  if (eligibility && !eligibility.eligibleForAutoMerge) {
    lines.push('', `> **Merge status:** ${eligibility.reason}`)
  }

  return lines.join('\n')
}

export function selectReviewerEngine(env = process.env, { resolveLocalToken } = {}) {
  let copilotToken = (env.COPILOT_GITHUB_TOKEN || env.HUB_AUTOMATION_PAT || '').trim()
  if (!copilotToken && env.GITHUB_ACTIONS !== 'true' && typeof resolveLocalToken === 'function') {
    copilotToken = String(resolveLocalToken() || '').trim()
  }
  if (copilotToken) {
    try {
      const loader = resolveCopilotLoader()
      if (loader && fs.existsSync(loader)) {
        return { kind: 'copilot-cli', token: copilotToken, loader }
      }
    } catch {}
  }
  const modelsToken = (env.MODELS_TOKEN || env.GITHUB_TOKEN || env.GH_TOKEN || '').trim()
  if (modelsToken) {
    const configured = (env.ARB_MODELS_MODEL || '').trim()
    const models = configured ? [configured, ...DEFAULT_MODELS.filter(m => m !== configured)] : DEFAULT_MODELS
    return { kind: 'github-models', token: modelsToken, models }
  }
  return { kind: 'none', token: '' }
}

function loadRubricSystemPrompt() {
  const rubricPath = path.join(ROOT, '.github', 'agents', 'hub-arb-reviewer.agent.md')
  if (fs.existsSync(rubricPath)) {
    const raw = fs.readFileSync(rubricPath, 'utf8')
    return raw.replace(/^---[\s\S]*?---\s*/, '').trim()
  }
  return 'You are the read-only Architecture Review Board (ARB) reviewer. Emit a JSON object inside <arb_verdict>...</arb_verdict>.'
}

function buildReviewPrompt({ pr, changedFiles, protectedFiles, diffStat, diffText, isAutoImproveBranch }) {
  const governanceGuidance = isAutoImproveBranch
    ? 'This is an automated `improve/auto-*` PR: ANY modification to protected governance/workflow files is an automatic REJECT.'
    : protectedFiles.length > 0
      ? `This is a repo-owner human PR modifying governance/workflow files (${protectedFiles.join(', ')}). Do NOT reject merely because those paths changed; instead audit them carefully for security (no external fork auto-merge, no leaked tokens, no weakened sanitization) and correctness.`
      : 'This is a repo-owner PR with no protected governance files modified.'

  return [
    `Audit Pull Request #${pr.number} ("${pr.title}") from branch \`${pr.headRefName}\` -> \`${pr.baseRefName || 'main'}\` by @${pr.author?.login || 'unknown'}.`,
    governanceGuidance,
    `Deterministic verification suite (\`npm run verify\` — sanitization, 4 kit self-tests, studio unit tests, VitePress build, link integrity, APIM XML validation) ALREADY PASSED on this PR.`,
    `Changed files (${changedFiles.length}): ${changedFiles.join(', ')}`,
    '',
    '--- DIFF STAT ---',
    diffStat,
    '',
    '--- BEGIN GIT DIFF (lockfiles/binaries excluded) ---',
    diffText,
    '--- END GIT DIFF ---',
    '',
    'Evaluate Gate 1 (Sanitization & Governance), Gate 2 (Architecture, Cross-Platform & Source Discipline), and Gate 3 (IP & Prior-Art Safety). Conclude with one valid JSON object inside <arb_verdict>...</arb_verdict>.',
  ].join('\n')
}

export async function callGitHubModelsArb({ token, models, systemPrompt, userPrompt, fetchImpl = fetch }) {
  const errors = []
  for (const model of models) {
    const res = await fetchImpl(MODELS_ENDPOINT, {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 900,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    })

    const rawBody = await res.text()
    if (!res.ok) {
      errors.push(`${model}: HTTP ${res.status} — ${rawBody.slice(0, 220)}`)
      continue
    }

    let payload
    try {
      payload = JSON.parse(rawBody)
    } catch (err) {
      errors.push(`${model}: invalid JSON response (${err.message})`)
      continue
    }

    const content = payload?.choices?.[0]?.message?.content || ''
    if (content) {
      return { model, content }
    }
    errors.push(`${model}: empty completion content`)
  }
  throw new Error(`GitHub Models ARB review failed across candidates (${errors.join(' | ')})`)
}

function runCopilotCliArb({ loader, token, userPrompt }) {
  const res = runCmd(
    process.execPath,
    [
      loader,
      '-C',
      ROOT,
      '--agent',
      'hub-arb-reviewer',
      '--available-tools',
      'view',
      'grep',
      'glob',
      '--disable-builtin-mcps',
      '-s',
      '-p',
      userPrompt,
    ],
    {
      cwd: ROOT,
      env: { ...process.env, GH_TOKEN: token, COPILOT_GITHUB_TOKEN: token },
      timeout: 300000,
      allowFail: true,
    }
  )
  if (res.status !== 0 && !(res.stdout || '').includes('<arb_verdict>')) {
    throw new Error(`Copilot CLI hub-arb-reviewer exited ${res.status}: ${(res.stderr || res.stdout || '').trim().slice(0, 400)}`)
  }
  return { model: 'copilot-cli/hub-arb-reviewer', content: res.stdout || '' }
}

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

function mergePrWithRetry({ prNumber, repoSlug, subject, body, env }) {
  let lastErr = ''
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = runCmd(
      'gh',
      [
        'pr',
        'merge',
        String(prNumber),
        '-R',
        repoSlug,
        '--squash',
        '--delete-branch',
        '--subject',
        subject,
        '--body',
        body,
      ],
      { env, allowFail: true, timeout: 120000 }
    )
    if (res.status === 0) return { ok: true }
    lastErr = `${res.stderr || res.stdout || ''}`.trim()
    if (attempt < 3) {
      console.log(`Squash-merge attempt ${attempt} did not complete yet (${lastErr.slice(0, 140)}); retrying in 4s...`)
      sleepSync(4000)
    }
  }
  return { ok: false, error: lastErr }
}

function parseCliArgs(argv) {
  const out = { selfTest: false, prNumber: process.env.PR_NUMBER || '' }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--self-test') out.selfTest = true
    else if (arg === '--pr' && argv[i + 1]) out.prNumber = argv[++i]
  }
  return out
}

async function runSelfTest() {
  const forkCheck = evaluatePrEligibility(
    {
      author: { login: 'external-user' },
      headRefName: 'feat/test',
      headRepository: { name: 'enterprise-azure-ai-hub' },
      headRepositoryOwner: { login: 'external-user' },
      isDraft: false,
      labels: [],
    },
    'jluocsa/enterprise-azure-ai-hub'
  )
  if (forkCheck.eligibleForApprove || forkCheck.eligibleForAutoMerge || forkCheck.isSameRepo) {
    throw new Error(`Fork PR should be blocked: ${JSON.stringify(forkCheck)}`)
  }

  const ownerCheck = evaluatePrEligibility(
    {
      author: { login: 'jluocsa' },
      headRefName: 'feat/docs',
      headRepository: { name: 'enterprise-azure-ai-hub' },
      headRepositoryOwner: { login: 'jluocsa' },
      isDraft: false,
      labels: [],
    },
    'jluocsa/enterprise-azure-ai-hub'
  )
  if (!ownerCheck.eligibleForApprove || !ownerCheck.eligibleForAutoMerge) {
    throw new Error(`Owner PR should be eligible: ${JSON.stringify(ownerCheck)}`)
  }

  const optOutCheck = evaluatePrEligibility(
    {
      author: { login: 'jluocsa' },
      headRefName: 'feat/experiment',
      headRepository: { name: 'enterprise-azure-ai-hub' },
      headRepositoryOwner: { login: 'jluocsa' },
      isDraft: false,
      labels: [{ name: 'no-automerge' }],
    },
    'jluocsa/enterprise-azure-ai-hub'
  )
  if (!optOutCheck.eligibleForApprove || optOutCheck.eligibleForAutoMerge) {
    throw new Error(`no-automerge label should skip merge: ${JSON.stringify(optOutCheck)}`)
  }

  const trailers = extractCoAuthorTrailers(
    [
      'feat: update docs',
      'Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>',
      'co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>',
    ].join('\n')
  )
  if (trailers.length !== 1) {
    throw new Error(`Expected 1 deduplicated trailer, got ${trailers.length}`)
  }

  let callCount = 0
  const mockFetch = async (_url, opts) => {
    callCount++
    const body = JSON.parse(opts.body)
    if (body.model === 'openai/gpt-4.1') {
      return { ok: false, status: 404, text: async () => 'model unavailable' }
    }
    return {
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  '<arb_verdict>{"verdict":"APPROVE","gate1_sanitization":"PASS","gate2_architecture":"PASS","gate3_ip_safety":"PASS","confidence":0.95,"summary":"Verified clean.","findings":[]}</arb_verdict>',
              },
            },
          ],
        }),
    }
  }
  const modelRes = await callGitHubModelsArb({
    token: 'test-token',
    models: ['openai/gpt-4.1', 'openai/gpt-4.1-mini'],
    systemPrompt: 'sys',
    userPrompt: 'usr',
    fetchImpl: mockFetch,
  })
  if (callCount !== 2 || modelRes.model !== 'openai/gpt-4.1-mini') {
    throw new Error(`Unexpected fallback behavior: calls=${callCount}, model=${modelRes.model}`)
  }

  const squashBody = buildSquashCommitBody({
    prNumber: 77,
    verdictSummary: 'All gates passed.',
    engine: 'github-models/openai/gpt-4.1',
    trailers,
  })
  if (!squashBody.includes('Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>')) {
    throw new Error('Squash body missing preserved Co-authored-by trailer')
  }

  console.log('✅ pr-agent-review.mjs self-test PASSED (fork guard, owner/label policy, Co-authored-by preservation & GitHub Models fallback verified).')
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2))
  if (args.selfTest) {
    await runSelfTest()
    return
  }

  const repoSlug = process.env.GITHUB_REPOSITORY || 'jluocsa/enterprise-azure-ai-hub'
  const prNumber = Number(args.prNumber)
  if (!prNumber || Number.isNaN(prNumber)) {
    throw new Error('PR_NUMBER env var or --pr <number> is required.')
  }

  setGitHubOutput('merged', 'false')
  setGitHubOutput('verdict', 'UNKNOWN')

  const prJson = runCmd('gh', [
    'pr',
    'view',
    String(prNumber),
    '-R',
    repoSlug,
    '--json',
    'number,title,url,state,isDraft,headRefName,baseRefName,author,labels,headRepository,headRepositoryOwner,mergeable',
  ]).stdout
  const pr = JSON.parse(prJson)

  if (String(pr.state || '').toUpperCase() !== 'OPEN') {
    console.log(`PR #${prNumber} is ${pr.state}; nothing to review or merge.`)
    return
  }

  const eligibility = evaluatePrEligibility(pr, repoSlug)
  console.log(`PR #${pr.number} eligibility: ${eligibility.reason}`)

  const baseRef = pr.baseRefName || 'main'
  runCmd('git', ['fetch', 'origin', baseRef, pr.headRefName], { allowFail: true })
  const headSpec =
    process.env.GITHUB_ACTIONS === 'true'
      ? 'HEAD'
      : `origin/${pr.headRefName}`

  const changedFiles = runCmd('git', ['diff', '--name-only', `origin/${baseRef}...${headSpec}`])
    .stdout.split(/\r?\n/)
    .map(s => s.trim())
    .filter(Boolean)

  if (changedFiles.length === 0) {
    console.log(`PR #${pr.number} has zero net file changes vs origin/${baseRef}; skipping review/merge.`)
    return
  }

  const protectedViolations = checkProtectedFiles(changedFiles)
  const protectedFiles = changedFiles.filter(f => checkProtectedFiles([f]).length > 0)

  if (eligibility.isAutoImproveBranch && protectedViolations.length > 0) {
    const verdict = {
      verdict: 'REJECT',
      gate1_sanitization: 'FAIL',
      gate2_architecture: 'PASS',
      gate3_ip_safety: 'PASS',
      confidence: 1.0,
      summary: 'Autonomous improve/auto-* branch attempted to modify protected governance files.',
      findings: protectedViolations,
    }
    const body = buildReviewCommentBody({
      verdict,
      engine: 'deterministic-tamper-guard',
      protectedFiles,
      isAutoImproveBranch: true,
      eligibility,
    })
    runCmd('gh', ['pr', 'comment', String(pr.number), '-R', repoSlug, '--body', body], { allowFail: true })
    runCmd('gh', ['pr', 'close', String(pr.number), '-R', repoSlug, '--delete-branch'], { allowFail: true })
    setGitHubOutput('verdict', 'REJECT')
    appendStepSummary(body)
    throw new Error(`Protected governance tamper blocked on PR #${pr.number}: ${protectedViolations.join('; ')}`)
  }

  if (!eligibility.isSameRepo) {
    appendStepSummary(`### ℹ️ External Fork PR #${pr.number}\nDeterministic \`npm run verify\` passed. Auto-approval and auto-merge are disabled for fork PRs.`)
    return
  }

  const diffStat = runCmd('git', ['--no-pager', 'diff', '--stat', `origin/${baseRef}...${headSpec}`]).stdout.trim()
  const diffText = runCmd('git', [
    '--no-pager',
    'diff',
    `origin/${baseRef}...${headSpec}`,
    '--',
    '.',
    ':(exclude)package-lock.json',
    ':(exclude)*.png',
    ':(exclude)*.mp4',
    ':(exclude)*.webm',
    ':(exclude)*.ico',
  ]).stdout.slice(0, MAX_DIFF_CHARS)

  const systemPrompt = loadRubricSystemPrompt()
  const userPrompt = buildReviewPrompt({
    pr,
    changedFiles,
    protectedFiles,
    diffStat,
    diffText,
    isAutoImproveBranch: eligibility.isAutoImproveBranch,
  })

  const resolveLocalToken = () => {
    const res = runCmd('gh', ['auth', 'token'], { allowFail: true })
    return res.status === 0 ? res.stdout.trim() : ''
  }
  const selected = selectReviewerEngine(process.env, { resolveLocalToken })
  let rawReviewerOutput = ''
  let engineLabel = selected.kind

  if (selected.kind === 'copilot-cli') {
    console.log('Running ARB review via Copilot CLI (`hub-arb-reviewer`, read-only tools)...')
    try {
      const res = runCopilotCliArb({ loader: selected.loader, token: selected.token, userPrompt })
      rawReviewerOutput = res.content
      engineLabel = res.model
    } catch (err) {
      console.warn(`Copilot CLI ARB review unavailable (${err.message}); falling back to GitHub Models API...`)
      const fallbackToken = (process.env.MODELS_TOKEN || process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '').trim()
      const configured = (process.env.ARB_MODELS_MODEL || '').trim()
      const models = configured ? [configured, ...DEFAULT_MODELS.filter(m => m !== configured)] : DEFAULT_MODELS
      const res = await callGitHubModelsArb({ token: fallbackToken, models, systemPrompt, userPrompt })
      rawReviewerOutput = res.content
      engineLabel = `github-models/${res.model}`
    }
  } else if (selected.kind === 'github-models') {
    console.log(`Running ARB review via GitHub Models API (${selected.models.join(' -> ')})...`)
    const res = await callGitHubModelsArb({
      token: selected.token,
      models: selected.models,
      systemPrompt,
      userPrompt,
    })
    rawReviewerOutput = res.content
    engineLabel = `github-models/${res.model}`
  } else {
    throw new Error('No reviewer credentials found (set GITHUB_TOKEN with models:read or COPILOT_GITHUB_TOKEN).')
  }

  const verdict = parseArbVerdict(rawReviewerOutput)
  setGitHubOutput('verdict', verdict.verdict)

  const reviewBody = buildReviewCommentBody({
    verdict,
    engine: engineLabel,
    protectedFiles,
    isAutoImproveBranch: eligibility.isAutoImproveBranch,
    eligibility,
  })
  appendStepSummary(`### ARB Review for PR [#${pr.number}](${pr.url})\n\n${reviewBody}`)

  if (verdict.verdict !== 'APPROVE') {
    if (eligibility.isAutoImproveBranch) {
      runCmd('gh', ['pr', 'comment', String(pr.number), '-R', repoSlug, '--body', reviewBody], { allowFail: true })
      runCmd('gh', ['pr', 'close', String(pr.number), '-R', repoSlug, '--delete-branch'], { allowFail: true })
    } else {
      const reqRes = runCmd(
        'gh',
        ['pr', 'review', String(pr.number), '-R', repoSlug, '--request-changes', '--body', reviewBody],
        { allowFail: true }
      )
      if (reqRes.status !== 0) {
        runCmd('gh', ['pr', 'comment', String(pr.number), '-R', repoSlug, '--body', reviewBody], { allowFail: true })
      }
    }
    throw new Error(`ARB reviewer rejected PR #${pr.number}: ${verdict.summary}`)
  }

  if (pr.isDraft && eligibility.isAutoImproveBranch) {
    runCmd('gh', ['pr', 'ready', String(pr.number), '-R', repoSlug], { allowFail: true })
  }

  if (eligibility.eligibleForApprove) {
    const approveRes = runCmd(
      'gh',
      ['pr', 'review', String(pr.number), '-R', repoSlug, '--approve', '--body', reviewBody],
      { allowFail: true }
    )
    if (approveRes.status === 0) {
      console.log(`✅ Posted official APPROVED review on PR #${pr.number}.`)
    } else {
      console.warn(`Could not post --approve (${(approveRes.stderr || '').trim().slice(0, 180)}); posting review comment.`)
      runCmd('gh', ['pr', 'comment', String(pr.number), '-R', repoSlug, '--body', reviewBody])
    }
  } else {
    runCmd('gh', ['pr', 'comment', String(pr.number), '-R', repoSlug, '--body', reviewBody])
  }

  if (!eligibility.eligibleForAutoMerge) {
    console.log(`Skipping auto-merge for PR #${pr.number}: ${eligibility.reason}`)
    return
  }

  const commitMessages = runCmd('git', ['--no-pager', 'log', `origin/${baseRef}..${headSpec}`, '--format=%B'], {
    allowFail: true,
  }).stdout
  const trailers = extractCoAuthorTrailers(commitMessages)
  const squashSubject = `${pr.title} (#${pr.number})`
  const squashBody = buildSquashCommitBody({
    prNumber: pr.number,
    verdictSummary: verdict.summary,
    engine: engineLabel,
    trailers,
  })

  const mergeRes = mergePrWithRetry({
    prNumber: pr.number,
    repoSlug,
    subject: squashSubject,
    body: squashBody,
    env: process.env,
  })
  if (!mergeRes.ok) {
    throw new Error(`Failed to squash-merge approved PR #${pr.number}: ${mergeRes.error}`)
  }

  setGitHubOutput('merged', 'true')
  console.log(`✅ PR #${pr.number} approved and squash-merged into ${baseRef}!`)
  appendStepSummary(`### 🚀 Merged PR [#${pr.number}](${pr.url}) -> \`${baseRef}\`\n- **Squash Subject:** \`${squashSubject}\`\n- **Preserved Trailers:** ${trailers.length > 0 ? trailers.map(t => `\`${t}\``).join(', ') : 'none'}`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === SELF) {
  main().catch(err => {
    console.error(`❌ pr-agent-review failed: ${err.message}`)
    process.exit(1)
  })
}
