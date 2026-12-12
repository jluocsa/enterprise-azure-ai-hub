#!/usr/bin/env node
/**
 * Enterprise Azure AI Solution Industrialization Hub — Bounded PR Auto-Fix Agent Harness
 *
 * Pilot security & integrity guardrails:
 *   1. Strict `docs/**` sandbox (`isAllowedFixPath`): never modifies workflows, agents, hooks,
 *      sanitizers, test runners (`scripts/**`), `package.json`, `action.yml`, or `LICENSE*`.
 *   2. Hard-stop on sanitization leaks (`isSanitizationFailure`): a follow-up commit cannot erase
 *      a leaked identifier from git history — escalates immediately with `needs-human`.
 *   3. Hard-stop on external forks, unauthorized authors, Draft PRs, `no-automerge`, `needs-human`,
 *      and non-opted-in feature branches (allows `ship/*`, `improve/auto-*`, or explicit `auto-fix` label).
 *   4. Hard circuit breaker (`MAX_AUTO_FIX_ATTEMPTS = 2`) tracked via `Auto-Fix-Attempt:` commit trailers.
 *   5. Defense-in-depth verification: asserts agent rubric digest matches trusted base, enforces
 *      post-edit path allowlist, runs trusted sanitizer on the candidate commit, verifies merged
 *      `baseSha + newHeadSha` passes `npm run verify`, and performs a fast-forward push ONLY when
 *      `origin/<headRefName>` still equals `expectedHead` (never `--force`).
 */

import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkProtectedFiles, evaluatePrEligibility, resolveCopilotLoader } from './pr-agent-review.mjs'

const SELF = path.resolve(fileURLToPath(import.meta.url))
const ROOT = path.resolve(path.dirname(SELF), '..')
const DEFAULT_REPO_SLUG = 'jluocsa/enterprise-azure-ai-hub'
export const MAX_AUTO_FIX_ATTEMPTS = 2
const MAX_REASON_CHARS = 14000

const SANITIZATION_FAILURE_RE =
  /(check:sanitized|Sanitization gate FAILED|CONFIDENTIAL_BANNER|INTERNAL_EMAIL|RAW_GUID|INTERNAL_FEED|LOCAL_DENYLIST|LOCAL_EMAIL_DOMAIN|UNVERIFIED_PDF)/i

function setGitHubOutput(name, value) {
  const outFile = process.env.GITHUB_OUTPUT
  if (!outFile) return
  try {
    fs.appendFileSync(outFile, `${name}=${String(value)}\n`, 'utf8')
  } catch {}
}

function writeResultFile(resultPath, payload) {
  if (!resultPath) return
  try {
    fs.writeFileSync(resultPath, JSON.stringify(payload, null, 2), 'utf8')
  } catch {}
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex')
}

function runCmd(cmd, args, { cwd = ROOT, env = process.env, timeout = 300000, allowFail = false } = {}) {
  const res = spawnSync(cmd, args, {
    cwd,
    env: {
      ...env,
      GIT_TERMINAL_PROMPT: '0',
      GCM_INTERACTIVE: 'never',
      PYTHONUTF8: '1',
      PYTHONIOENCODING: 'utf-8',
      CI: '1',
    },
    encoding: 'utf8',
    timeout,
    windowsHide: true,
    maxBuffer: 30 * 1024 * 1024,
  })
  if (res.error && !allowFail) throw res.error
  if (res.status !== 0 && !allowFail) {
    throw new Error(`${cmd} ${args.join(' ')} exited ${res.status}: ${(res.stderr || res.stdout || '').trim().slice(0, 800)}`)
  }
  return res
}

export function isAllowedFixPath(relPath) {
  const raw = String(relPath || '').trim()
  if (!raw) return false
  const norm = raw.replace(/\\/g, '/').replace(/^\.\//, '')
  if (norm.startsWith('/') || /^[a-zA-Z]:/.test(norm)) return false
  if (norm.split('/').includes('..')) return false
  if (!norm.startsWith('docs/')) return false
  if (norm.startsWith('docs/public/video/')) return false
  if (checkProtectedFiles([norm]).length > 0) return false
  return true
}

export function isSanitizationFailure(failureStage, failureText = '') {
  if (String(failureStage || '').toLowerCase() === 'sanitization') return true
  return SANITIZATION_FAILURE_RE.test(String(failureText || ''))
}

export function countAutoFixAttempts(commitLogText) {
  let count = 0
  for (const rawLine of String(commitLogText || '').split(/\r?\n/)) {
    if (/^Auto-Fix-Attempt:\s*\d+/i.test(rawLine.trim())) {
      count++
    }
  }
  return count
}

export function evaluateAutoFixEligibility(pr, repoSlug, { changedFiles = [], failureStage = 'verify', failureText = '', priorAttempts = 0 } = {}) {
  const baseElig = evaluatePrEligibility(pr, repoSlug)
  const headRef = String(pr.headRefName || '')
  const labels = (pr.labels || []).map(l => String(typeof l === 'string' ? l : l?.name || '').toLowerCase())
  const hasAutoFixLabel = labels.includes('auto-fix')
  const hasNeedsHumanLabel = labels.includes('needs-human')
  const hasNoAutoMergeLabel = labels.includes('no-automerge')
  const isAutomatedBranch = headRef.startsWith('ship/') || headRef.startsWith('improve/auto-')
  const isOptOutBranch = headRef.startsWith('draft/') || headRef.startsWith('manual/')

  if (String(pr.state || 'OPEN').toUpperCase() !== 'OPEN') {
    return { eligible: false, escalateHuman: false, code: 'not_open', reason: `PR state is ${pr.state}; skipping auto-fix.` }
  }
  if (!baseElig.isSameRepo || !baseElig.isAllowedAuthor) {
    return { eligible: false, escalateHuman: false, code: 'untrusted_pr', reason: baseElig.reason }
  }
  if (hasNeedsHumanLabel) {
    return { eligible: false, escalateHuman: false, code: 'already_needs_human', reason: 'PR already carries `needs-human` label; halting auto-fix.' }
  }
  if (pr.isDraft || isOptOutBranch || hasNoAutoMergeLabel) {
    return {
      eligible: false,
      escalateHuman: false,
      code: 'opt_out',
      reason: 'PR is Draft, on a `draft/*` or `manual/*` branch, or carries `no-automerge`; auto-fix skipped.',
    }
  }
  if (!isAutomatedBranch && !hasAutoFixLabel) {
    return {
      eligible: false,
      escalateHuman: false,
      code: 'branch_not_opted_in',
      reason: `Branch \`${headRef}\` is a human feature branch without the \`auto-fix\` label; skipping auto-fix to avoid pushing onto an active local branch.`,
    }
  }
  if (isSanitizationFailure(failureStage, failureText)) {
    return {
      eligible: false,
      escalateHuman: true,
      code: 'sanitization_leak',
      reason: 'Sanitization gate failed. Auto-fix is permanently blocked because a follow-up commit cannot remove leaked identifiers from git history; rewrite/squash history manually.',
    }
  }
  const disallowed = (changedFiles || []).filter(f => !isAllowedFixPath(f))
  if (disallowed.length > 0) {
    return {
      eligible: false,
      escalateHuman: true,
      code: 'outside_docs_sandbox',
      reason: `PR modifies non-docs or protected path(s) (${disallowed.slice(0, 6).join(', ')}); auto-fix is strictly scoped to \`docs/**\` PRs and escalates governance/script changes to a human.`,
    }
  }
  if (priorAttempts >= MAX_AUTO_FIX_ATTEMPTS) {
    return {
      eligible: false,
      escalateHuman: true,
      code: 'max_attempts',
      reason: `Reached hard circuit breaker (${priorAttempts}/${MAX_AUTO_FIX_ATTEMPTS} auto-fix attempts); escalating PR to human review.`,
    }
  }
  return {
    eligible: true,
    escalateHuman: false,
    code: 'eligible',
    nextAttempt: priorAttempts + 1,
    reason: `Eligible for bounded docs/** auto-fix (attempt ${priorAttempts + 1}/${MAX_AUTO_FIX_ATTEMPTS}).`,
  }
}

function escalatePrToHuman({ prNumber, repoSlug, headSha, reason }) {
  runCmd('gh', ['pr', 'edit', String(prNumber), '-R', repoSlug, '--add-label', 'needs-human'], { allowFail: true })
  const body = [
    '🛑 **Bounded PR Auto-Fix Agent — Escalated to Human Review (`needs-human`)**',
    '',
    `- **Commit:** \`${headSha ? headSha.slice(0, 12) : 'n/a'}\``,
    `- **Reason:** ${reason}`,
    '',
    '_Remove the `needs-human` label after resolving manually if you want automated checks to resume._',
  ].join('\n')
  runCmd('gh', ['pr', 'comment', String(prNumber), '-R', repoSlug, '--body', body], { allowFail: true })
}

function unlinkIfSymlink(p) {
  try {
    if (fs.lstatSync(p).isSymbolicLink()) fs.unlinkSync(p)
  } catch {}
}

function parseCliArgs(argv) {
  const out = {
    selfTest: false,
    prNumber: process.env.PR_NUMBER || '',
    expectedHead: process.env.EXPECTED_HEAD_SHA || '',
    expectedBaseSha: process.env.EXPECTED_BASE_SHA || '',
    failureStage: process.env.AUTO_FIX_STAGE || 'verify',
    reasonFile: process.env.AUTO_FIX_REASON_FILE || '',
    repoDir: process.env.CANDIDATE_WORKDIR || ROOT,
    rubricDir: process.env.TRUSTED_RUBRIC_DIR || ROOT,
    resultFile: '',
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--self-test') out.selfTest = true
    else if (a === '--pr' && argv[i + 1]) out.prNumber = argv[++i]
    else if (a === '--expected-head' && argv[i + 1]) out.expectedHead = argv[++i]
    else if (a === '--expected-base-sha' && argv[i + 1]) out.expectedBaseSha = argv[++i]
    else if (a === '--failure-stage' && argv[i + 1]) out.failureStage = argv[++i]
    else if (a === '--reason-file' && argv[i + 1]) out.reasonFile = argv[++i]
    else if (a === '--repo-dir' && argv[i + 1]) out.repoDir = argv[++i]
    else if (a === '--rubric-dir' && argv[i + 1]) out.rubricDir = argv[++i]
    else if (a === '--result-file' && argv[i + 1]) out.resultFile = argv[++i]
  }
  return out
}

function fetchPrMetadata(prNumber, repoSlug) {
  const out = runCmd('gh', [
    'pr',
    'view',
    String(prNumber),
    '-R',
    repoSlug,
    '--json',
    'number,title,url,state,isDraft,headRefName,headRefOid,baseRefName,author,labels,headRepository,headRepositoryOwner',
  ]).stdout
  return JSON.parse(out)
}

function runSelfTest() {
  const [, repoName] = DEFAULT_REPO_SLUG.split('/')

  // 1. Strict docs/** allowlist
  if (!isAllowedFixPath('docs/index.md') || !isAllowedFixPath('docs/public/kits/pcr_lint.py') || !isAllowedFixPath('docs/.vitepress/theme/custom.css')) {
    throw new Error('Expected valid docs/** paths to be allowed')
  }
  for (const denied of [
    'scripts/check-sanitized.mjs',
    'scripts/pr-agent-review.mjs',
    'scripts/check-studio-ptu.test.mjs',
    '.github/workflows/pr-agent-review-merge.yml',
    '.github/agents/hub-pr-fixer.agent.md',
    '.githooks/pre-push',
    'package.json',
    'LICENSE',
    'docs/public/video/intro.mp4',
    'docs/../scripts/pr-auto-fix.mjs',
  ]) {
    if (isAllowedFixPath(denied)) {
      throw new Error(`Expected disallowed path to be rejected: ${denied}`)
    }
  }

  // 2. Sanitization hard-stop
  const baseOwnerPr = {
    state: 'OPEN',
    author: { login: 'jluocsa' },
    headRefName: 'ship/fix-docs-20261211',
    headRepository: { name: repoName },
    headRepositoryOwner: { login: 'jluocsa' },
    isDraft: false,
    labels: [],
  }
  const sanRes = evaluateAutoFixEligibility(baseOwnerPr, DEFAULT_REPO_SLUG, {
    changedFiles: ['docs/index.md'],
    failureStage: 'verify',
    failureText: 'docs/index.md: [RAW_GUID] detected — Sanitization gate FAILED',
    priorAttempts: 0,
  })
  if (sanRes.eligible || !sanRes.escalateHuman || sanRes.code !== 'sanitization_leak') {
    throw new Error(`Expected sanitization hard-stop escalation, got ${JSON.stringify(sanRes)}`)
  }

  // 3. External fork blocked
  const forkRes = evaluateAutoFixEligibility(
    { ...baseOwnerPr, author: { login: 'outsider' }, headRepositoryOwner: { login: 'outsider' } },
    DEFAULT_REPO_SLUG,
    { changedFiles: ['docs/index.md'], failureText: 'link broken', priorAttempts: 0 }
  )
  if (forkRes.eligible || forkRes.escalateHuman) {
    throw new Error(`Expected fork PR to be silently blocked, got ${JSON.stringify(forkRes)}`)
  }

  // 4. Human feature branch without auto-fix label is skipped without stomping
  const featureRes = evaluateAutoFixEligibility(
    { ...baseOwnerPr, headRefName: 'feat/my-branch' },
    DEFAULT_REPO_SLUG,
    { changedFiles: ['docs/index.md'], failureText: 'link broken', priorAttempts: 0 }
  )
  if (featureRes.eligible || featureRes.code !== 'branch_not_opted_in') {
    throw new Error(`Expected non-opted-in feature branch to skip, got ${JSON.stringify(featureRes)}`)
  }

  // 5. Feature branch WITH `auto-fix` label IS eligible
  const optedInRes = evaluateAutoFixEligibility(
    { ...baseOwnerPr, headRefName: 'feat/my-branch', labels: [{ name: 'auto-fix' }] },
    DEFAULT_REPO_SLUG,
    { changedFiles: ['docs/index.md'], failureText: 'link broken', priorAttempts: 0 }
  )
  if (!optedInRes.eligible || optedInRes.nextAttempt !== 1) {
    throw new Error(`Expected opted-in feature branch to be eligible, got ${JSON.stringify(optedInRes)}`)
  }

  // 6. Protected/non-docs path escalates to human
  const govRes = evaluateAutoFixEligibility(baseOwnerPr, DEFAULT_REPO_SLUG, {
    changedFiles: ['docs/index.md', '.github/workflows/pr-agent-review-merge.yml'],
    failureText: 'verify failed',
    priorAttempts: 0,
  })
  if (govRes.eligible || !govRes.escalateHuman || govRes.code !== 'outside_docs_sandbox') {
    throw new Error(`Expected non-docs PR to escalate, got ${JSON.stringify(govRes)}`)
  }

  // 7. Max 2 attempts circuit breaker
  const attempts = countAutoFixAttempts('fix 1\nAuto-Fix-Attempt: 1/2\nfix 2\nAuto-Fix-Attempt: 2/2\n')
  if (attempts !== 2) throw new Error(`Expected 2 prior attempts, got ${attempts}`)
  const capRes = evaluateAutoFixEligibility(baseOwnerPr, DEFAULT_REPO_SLUG, {
    changedFiles: ['docs/index.md'],
    failureText: 'verify failed',
    priorAttempts: attempts,
  })
  if (capRes.eligible || !capRes.escalateHuman || capRes.code !== 'max_attempts') {
    throw new Error(`Expected max_attempts circuit breaker, got ${JSON.stringify(capRes)}`)
  }

  console.log('✅ pr-auto-fix.mjs self-test PASSED (docs/** sandbox, sanitization hard-stop, fork block, opt-in branch guard & 2-attempt circuit breaker verified).')
}

function finalize(resultFile, payload) {
  setGitHubOutput('fixed', String(Boolean(payload.fixed)))
  setGitHubOutput('escalated', String(Boolean(payload.escalated)))
  setGitHubOutput('new_head_sha', String(payload.newHeadSha || ''))
  writeResultFile(resultFile, payload)
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2))
  if (args.selfTest) {
    runSelfTest()
    return
  }

  const repoSlug = process.env.GITHUB_REPOSITORY || DEFAULT_REPO_SLUG
  const prNumber = Number(args.prNumber)
  if (!prNumber || Number.isNaN(prNumber)) {
    throw new Error('PR_NUMBER env var or --pr <number> is required.')
  }
  if (!args.expectedHead || !args.expectedBaseSha) {
    throw new Error('--expected-head and --expected-base-sha are required for immutable SHA binding.')
  }

  const expectedHead = args.expectedHead.trim().toLowerCase()
  const expectedBaseSha = args.expectedBaseSha.trim().toLowerCase()
  const repoDir = path.resolve(args.repoDir)
  const trustedRubricDir = path.resolve(args.rubricDir)
  const failureText =
    args.reasonFile && fs.existsSync(args.reasonFile)
      ? fs.readFileSync(args.reasonFile, 'utf8').slice(0, MAX_REASON_CHARS)
      : ''

  const pr = fetchPrMetadata(prNumber, repoSlug)
  const actualHead = String(pr.headRefOid || '').trim().toLowerCase()
  if (actualHead !== expectedHead) {
    const msg = `PR #${prNumber} head moved (${expectedHead.slice(0, 12)} -> ${actualHead.slice(0, 12)}); aborting auto-fix.`
    console.log(msg)
    finalize(args.resultFile, { fixed: false, escalated: false, reason: msg })
    return
  }

  const baseRef = pr.baseRefName || 'main'
  const headRef = pr.headRefName
  runCmd('git', ['fetch', 'origin', baseRef, headRef], { cwd: repoDir, allowFail: true })

  // Fail-closed remote ref checks before touching anything
  const remoteBaseRes = runCmd('git', ['ls-remote', '--heads', 'origin', baseRef], { cwd: repoDir, allowFail: true })
  const remoteBaseSha = (remoteBaseRes.status === 0 ? remoteBaseRes.stdout.trim().split(/\s+/)[0] : '').trim().toLowerCase()
  if (!remoteBaseSha || remoteBaseSha !== expectedBaseSha) {
    const msg = `Base ref \`origin/${baseRef}\` changed or could not be resolved; skipping auto-fix.`
    console.log(msg)
    finalize(args.resultFile, { fixed: false, escalated: false, reason: msg })
    return
  }

  const changedFiles = runCmd('git', ['diff', '--name-only', '--no-renames', `${expectedBaseSha}...${expectedHead}`], { cwd: repoDir })
    .stdout.split(/\r?\n/)
    .map(s => s.trim())
    .filter(Boolean)
  const commitLog = runCmd('git', ['--no-pager', 'log', `${expectedBaseSha}..${expectedHead}`, '--format=%B'], {
    cwd: repoDir,
    allowFail: true,
  }).stdout
  const priorAttempts = countAutoFixAttempts(commitLog)

  const elig = evaluateAutoFixEligibility(pr, repoSlug, {
    changedFiles,
    failureStage: args.failureStage,
    failureText,
    priorAttempts,
  })
  console.log(`Auto-fix eligibility for PR #${prNumber} @ ${expectedHead.slice(0, 12)}: ${elig.reason}`)

  if (!elig.eligible) {
    if (elig.escalateHuman) {
      escalatePrToHuman({ prNumber, repoSlug, headSha: expectedHead, reason: elig.reason })
    }
    finalize(args.resultFile, { fixed: false, escalated: elig.escalateHuman, code: elig.code, reason: elig.reason })
    return
  }

  // Resolve Copilot CLI + token (cloud requires HUB_AUTOMATION_PAT/COPILOT_GITHUB_TOKEN; local uses gh auth token)
  let token = (process.env.COPILOT_GITHUB_TOKEN || process.env.HUB_AUTOMATION_PAT || '').trim()
  if (!token && process.env.GITHUB_ACTIONS !== 'true') {
    const tokRes = runCmd('gh', ['auth', 'token'], { cwd: repoDir, allowFail: true })
    if (tokRes.status === 0) token = tokRes.stdout.trim()
  }
  const repoLocalLoader = path.join(repoDir, 'node_modules', '@github', 'copilot', 'npm-loader.js')
  const loader = fs.existsSync(repoLocalLoader) ? repoLocalLoader : resolveCopilotLoader()
  if (!token || !loader || !fs.existsSync(loader)) {
    const msg = 'Copilot CLI or automation token not configured; skipping LLM auto-fix.'
    console.log(msg)
    finalize(args.resultFile, { fixed: false, escalated: false, code: 'no_copilot_cli', reason: msg })
    return
  }

  const trustedAgentPath = path.join(trustedRubricDir, '.github', 'agents', 'hub-pr-fixer.agent.md')
  const trustedSanitizerPath = path.join(trustedRubricDir, 'scripts', 'check-sanitized.mjs')
  if (!fs.existsSync(trustedAgentPath)) {
    throw new Error(`Trusted hub-pr-fixer agent spec missing at ${trustedAgentPath}`)
  }

  const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-autofix-'))
  const fixWt = path.join(tmpBase, 'fix-wt')
  const verifyWt = path.join(tmpBase, 'verify-wt')
  const rootModules = path.join(repoDir, 'node_modules')
  const verifyModules = path.join(verifyWt, 'node_modules')
  const localSan = path.join(repoDir, '.sanitize-local.txt')

  try {
    runCmd('git', ['worktree', 'add', '--detach', fixWt, expectedHead], { cwd: repoDir })

    // Defense-in-depth: ensure the fixer agent definition in fixWt is identical to trusted base,
    // and never expose `.sanitize-local.txt` or `node_modules` inside the LLM edit worktree.
    const candidateAgentPath = path.join(fixWt, '.github', 'agents', 'hub-pr-fixer.agent.md')
    const hadCandidateAgent = fs.existsSync(candidateAgentPath)
    if (!hadCandidateAgent || sha256File(candidateAgentPath) !== sha256File(trustedAgentPath)) {
      fs.mkdirSync(path.dirname(candidateAgentPath), { recursive: true })
      fs.copyFileSync(trustedAgentPath, candidateAgentPath)
    }

    const prompt = [
      `Fix Pull Request #${pr.number} ("${pr.title}") on branch \`${headRef}\` at commit ${expectedHead}.`,
      `Auto-Fix Attempt: ${elig.nextAttempt} of ${MAX_AUTO_FIX_ATTEMPTS}.`,
      `Failure Stage: ${args.failureStage}.`,
      `PR changed files (${changedFiles.length}): ${changedFiles.join(', ')}`,
      '',
      'STRICT SANDBOX: Edit ONLY files under `docs/` (excluding `docs/public/video/`). Never touch `.github/`, `.githooks/`, `scripts/`, `package.json`, `action.yml`, or `LICENSE`. Do NOT run git or gh commands.',
      '',
      '--- FAILURE OUTPUT / ARB FINDINGS ---',
      failureText || '(No diagnostic text captured; run `npm run verify` to reproduce.)',
      '--- END FAILURE OUTPUT ---',
      '',
      'Apply the minimal surgical fix under `docs/` so `npm run verify` and all 3 ARB gates pass cleanly.',
    ].join('\n')

    const fixAgentRes = runCmd(
      process.execPath,
      [
        loader,
        '-C',
        fixWt,
        '--agent',
        'hub-pr-fixer',
        '--available-tools',
        'view',
        'grep',
        'glob',
        'edit',
        'create',
        '--deny-tool',
        'write(.github/*)',
        '--deny-tool',
        'write(.githooks/*)',
        '--deny-tool',
        'write(scripts/*)',
        '--deny-tool',
        'write(package.json)',
        '--deny-tool',
        'write(package-lock.json)',
        '--deny-tool',
        'write(action.yml)',
        '--deny-tool',
        'write(LICENSE*)',
        '--disable-builtin-mcps',
        '-s',
        '-p',
        prompt,
      ],
      {
        cwd: fixWt,
        env: { ...process.env, GH_TOKEN: token, COPILOT_GITHUB_TOKEN: token },
        timeout: 420000,
        allowFail: true,
      }
    )

    // Restore trusted agent file if copied before inspecting diff
    if (hadCandidateAgent) {
      runCmd('git', ['checkout', '--', '.github/agents/hub-pr-fixer.agent.md'], { cwd: fixWt, allowFail: true })
    } else {
      fs.rmSync(candidateAgentPath, { force: true })
    }

    if (fixAgentRes.status !== 0) {
      const msg = `hub-pr-fixer exited ${fixAgentRes.status}; escalating to human review.`
      escalatePrToHuman({ prNumber, repoSlug, headSha: expectedHead, reason: msg })
      finalize(args.resultFile, { fixed: false, escalated: true, code: 'agent_failed', reason: msg })
      return
    }

    const dirtyLines = runCmd('git', ['status', '--porcelain'], { cwd: fixWt })
      .stdout.split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean)
    if (dirtyLines.length === 0) {
      const msg = 'hub-pr-fixer produced zero file changes; escalating to human review.'
      escalatePrToHuman({ prNumber, repoSlug, headSha: expectedHead, reason: msg })
      finalize(args.resultFile, { fixed: false, escalated: true, code: 'no_changes', reason: msg })
      return
    }

    runCmd('git', ['add', '-A'], { cwd: fixWt })
    const stagedFiles = runCmd('git', ['diff', '--cached', '--name-only', '--no-renames'], { cwd: fixWt })
      .stdout.split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean)

    const illegalEdits = stagedFiles.filter(f => !isAllowedFixPath(f))
    if (illegalEdits.length > 0) {
      const msg = `Blocked auto-fix: agent modified disallowed path(s) outside \`docs/**\` (${illegalEdits.join(', ')}).`
      escalatePrToHuman({ prNumber, repoSlug, headSha: expectedHead, reason: msg })
      finalize(args.resultFile, { fixed: false, escalated: true, code: 'sandbox_violation', reason: msg })
      return
    }

    // Commit locally in ephemeral worktree (still NOT pushed until merged-tree verification + sanitization pass)
    const ensureGitId = (k, v) => {
      const cur = runCmd('git', ['config', '--get', k], { cwd: fixWt, allowFail: true }).stdout.trim()
      if (!cur) runCmd('git', ['config', k, v], { cwd: fixWt })
    }
    ensureGitId('user.name', 'jluocsa')
    ensureGitId('user.email', '103165870+jluocsa@users.noreply.github.com')

    const commitMsg = [
      `fix(auto): resolve ${args.failureStage} findings on PR #${prNumber} (attempt ${elig.nextAttempt}/${MAX_AUTO_FIX_ATTEMPTS})`,
      '',
      `Auto-Fix-Attempt: ${elig.nextAttempt}/${MAX_AUTO_FIX_ATTEMPTS}`,
      `Auto-Fix-Parent-Head: ${expectedHead}`,
      'Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>',
    ].join('\n')
    runCmd('git', ['commit', '-m', commitMsg], { cwd: fixWt })
    const newHeadSha = runCmd('git', ['rev-parse', 'HEAD'], { cwd: fixWt }).stdout.trim().toLowerCase()

    // Verify merged candidate (newHeadSha + expectedBaseSha) with trusted sanitizer & full `npm run verify` BEFORE pushing
    runCmd('git', ['worktree', 'add', '--detach', verifyWt, newHeadSha], { cwd: repoDir })
    const mergeCheck = runCmd('git', ['merge', '--no-edit', expectedBaseSha], { cwd: verifyWt, allowFail: true })
    if (mergeCheck.status !== 0) {
      runCmd('git', ['merge', '--abort'], { cwd: verifyWt, allowFail: true })
      const msg = `Auto-fix commit ${newHeadSha.slice(0, 12)} conflicted with base ${expectedBaseSha.slice(0, 12)}; discarded without pushing.`
      escalatePrToHuman({ prNumber, repoSlug, headSha: expectedHead, reason: msg })
      finalize(args.resultFile, { fixed: false, escalated: true, code: 'merge_conflict', reason: msg })
      return
    }

    if (fs.existsSync(rootModules) && !fs.existsSync(verifyModules)) {
      fs.symlinkSync(rootModules, verifyModules, process.platform === 'win32' ? 'junction' : 'dir')
    }
    if (fs.existsSync(localSan)) {
      fs.copyFileSync(localSan, path.join(verifyWt, '.sanitize-local.txt'))
    }

    // Run trusted sanitizer on merged verifyWt
    const verifySanTarget = path.join(verifyWt, 'scripts', 'check-sanitized.mjs')
    fs.copyFileSync(trustedSanitizerPath, verifySanTarget)
    const sanCheck = runCmd(process.execPath, [verifySanTarget], { cwd: verifyWt, allowFail: true })
    if (sanCheck.status !== 0) {
      const msg = 'Auto-fix commit failed trusted sanitization gate; discarded without pushing.'
      escalatePrToHuman({ prNumber, repoSlug, headSha: expectedHead, reason: msg })
      finalize(args.resultFile, { fixed: false, escalated: true, code: 'fix_sanitization_failed', reason: msg })
      return
    }

    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm'
    const verifyRes = spawnSync(npmCmd, ['run', 'verify'], {
      cwd: verifyWt,
      encoding: 'utf8',
      timeout: 360000,
      windowsHide: true,
      shell: process.platform === 'win32',
    })
    if (verifyRes.status !== 0) {
      const errTail = `${verifyRes.stdout || ''}\n${verifyRes.stderr || ''}`.trim().slice(-500)
      const msg = `Auto-fix attempt ${elig.nextAttempt}/${MAX_AUTO_FIX_ATTEMPTS} did not pass \`npm run verify\` on the merged tree; discarded without pushing.\n\n\`\`\`text\n${errTail}\n\`\`\``
      escalatePrToHuman({ prNumber, repoSlug, headSha: expectedHead, reason: msg })
      finalize(args.resultFile, { fixed: false, escalated: true, code: 'fix_verify_failed', reason: msg })
      return
    }

    // Re-check live PR metadata & remote head SHA atomically before pushing (never overwrite newer commits!)
    const freshPr = fetchPrMetadata(prNumber, repoSlug)
    const freshElig = evaluateAutoFixEligibility(freshPr, repoSlug, {
      changedFiles,
      failureStage: args.failureStage,
      failureText,
      priorAttempts,
    })
    const freshHead = String(freshPr.headRefOid || '').trim().toLowerCase()
    const remoteHeadRes = runCmd('git', ['ls-remote', '--heads', 'origin', headRef], { cwd: repoDir, allowFail: true })
    const remoteHeadSha = (remoteHeadRes.status === 0 ? remoteHeadRes.stdout.trim().split(/\s+/)[0] : '').trim().toLowerCase()
    const freshBaseRes = runCmd('git', ['ls-remote', '--heads', 'origin', baseRef], { cwd: repoDir, allowFail: true })
    const freshBaseSha = (freshBaseRes.status === 0 ? freshBaseRes.stdout.trim().split(/\s+/)[0] : '').trim().toLowerCase()

    if (
      !freshElig.eligible ||
      freshHead !== expectedHead ||
      !remoteHeadSha ||
      remoteHeadSha !== expectedHead ||
      !freshBaseSha ||
      freshBaseSha !== expectedBaseSha
    ) {
      const msg = `PR #${prNumber} state, head SHA, or base SHA changed during auto-fix; discarded fix safely without pushing.`
      console.log(msg)
      finalize(args.resultFile, { fixed: false, escalated: false, code: 'head_or_base_moved', reason: msg })
      return
    }

    // Fast-forward push ONLY (never --force), using token auth cleanly in CI if present
    const pushEnv = { ...process.env, BYPASS_PR_HOOK: '1', GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }
    const remoteUrl = runCmd('git', ['remote', 'get-url', 'origin'], { cwd: repoDir }).stdout.trim()
    const pushToken = (process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '').trim()
    if (pushToken && /^https:\/\/github\.com\//i.test(remoteUrl)) {
      const basicAuth = Buffer.from(`x-access-token:${pushToken}`).toString('base64')
      pushEnv.GIT_CONFIG_COUNT = '1'
      pushEnv.GIT_CONFIG_KEY_0 = 'http.https://github.com/.extraheader'
      pushEnv.GIT_CONFIG_VALUE_0 = `AUTHORIZATION: basic ${basicAuth}`
    }

    const pushRes = runCmd('git', ['push', 'origin', `${newHeadSha}:refs/heads/${headRef}`], {
      cwd: fixWt,
      env: pushEnv,
      allowFail: true,
    })
    if (pushRes.status !== 0) {
      const msg = `Fast-forward push rejected for PR #${prNumber} (remote branch likely advanced): ${(pushRes.stderr || '').trim().slice(0, 240)}`
      console.log(msg)
      finalize(args.resultFile, { fixed: false, escalated: false, code: 'push_rejected', reason: msg })
      return
    }

    const summaryComment = [
      `🔧 **Bounded PR Auto-Fix Agent — Applied Verified Fix (Attempt ${elig.nextAttempt}/${MAX_AUTO_FIX_ATTEMPTS})**`,
      '',
      `- **Trigger:** \`${args.failureStage}\` failure at \`${expectedHead.slice(0, 12)}\``,
      `- **New Commit:** \`${newHeadSha.slice(0, 12)}\` (verified clean across trusted sanitization + merged-tree \`npm run verify\`)`,
      `- **Files Updated (\`docs/**\` sandbox):** ${stagedFiles.map(f => `\`${f}\``).join(', ')}`,
      '',
      '_Handing off to fresh independent read-only `hub-arb-reviewer` audit on the new commit._',
    ].join('\n')
    runCmd('gh', ['pr', 'comment', String(prNumber), '-R', repoSlug, '--body', summaryComment], { allowFail: true })

    console.log(`✅ Pushed verified auto-fix commit ${newHeadSha.slice(0, 12)} (attempt ${elig.nextAttempt}/${MAX_AUTO_FIX_ATTEMPTS}) to origin/${headRef}.`)
    finalize(args.resultFile, {
      fixed: true,
      escalated: false,
      newHeadSha,
      attempt: elig.nextAttempt,
      files: stagedFiles,
    })
  } finally {
    unlinkIfSymlink(verifyModules)
    runCmd('git', ['worktree', 'remove', '--force', fixWt], { cwd: repoDir, allowFail: true })
    runCmd('git', ['worktree', 'remove', '--force', verifyWt], { cwd: repoDir, allowFail: true })
    fs.rmSync(tmpBase, { recursive: true, force: true })
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === SELF) {
  main().catch(err => {
    console.error(`❌ pr-auto-fix failed: ${err.message}`)
    process.exit(1)
  })
}
