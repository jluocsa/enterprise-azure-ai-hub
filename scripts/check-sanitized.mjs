import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SELF = path.resolve(fileURLToPath(import.meta.url))

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'cache'])
const TEXT_EXTS = new Set([
  '.md',
  '.vue',
  '.mts',
  '.ts',
  '.js',
  '.mjs',
  '.py',
  '.html',
  '.kql',
  '.xml',
  '.bicep',
  '.svg',
  '.yml',
  '.yaml',
  '.json',
  '.srt',
  '.vtt',
  '.cff',
  '.txt',
])

// Generic public-safe confidentiality, internal-email, GUID & internal-feed patterns.
// Sensitive customer, stakeholder, org-code, and invention-disclosure denylist terms
// belong exclusively in the gitignored `.sanitize-local.txt` file (never committed).
const FORBIDDEN_RULES = [
  { id: 'CONFIDENTIAL_BANNER', regex: /\b(customer-confidential|microsoft\s+confidential|internal\s+use\s+only|do\s+not\s+distribute)\b/gi, reason: 'Confidentiality banner not permitted in public-ready hub' },
  { id: 'INTERNAL_EMAIL', regex: /[a-z0-9._%+-]+@microsoft\.com\b/gi, reason: 'Corporate email address detected' },
  { id: 'RAW_GUID', regex: /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, reason: 'Raw tenant/subscription/object GUID detected' },
  { id: 'INTERNAL_FEED', regex: /pkgs\.visualstudio\.com/gi, reason: 'Internal Azure Artifacts npm feed URL must not appear in lockfiles or docs' },
]

// Optional gitignored local-only term list (.sanitize-local.txt, one entry per line).
// Supports:
//   - plain terms (case-insensitive word-boundary match, spaces match \s+)
//   - `case:TERM` (case-sensitive word-boundary match for short acronyms)
//   - `@domain.com` (case-insensitive corporate/customer email domain match)
const localTermsPath = path.join(ROOT, '.sanitize-local.txt')
if (fs.existsSync(localTermsPath)) {
  const escapeTerm = s =>
    s
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\s+/g, '\\s+')
  const ciTerms = []
  const csTerms = []
  const emailDomains = []

  for (const rawLine of fs.readFileSync(localTermsPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    if (line.startsWith('@') && line.length > 1) {
      emailDomains.push(escapeTerm(line.slice(1)))
    } else if (line.startsWith('case:') && line.length > 5) {
      csTerms.push(escapeTerm(line.slice(5).trim()))
    } else {
      ciTerms.push(escapeTerm(line))
    }
  }

  if (ciTerms.length > 0) {
    FORBIDDEN_RULES.push({
      id: 'LOCAL_DENYLIST',
      regex: new RegExp(`\\b(${ciTerms.join('|')})\\b`, 'gi'),
      reason: 'Local denylist identifier must be stripped',
    })
  }
  if (csTerms.length > 0) {
    FORBIDDEN_RULES.push({
      id: 'LOCAL_DENYLIST_CASE',
      regex: new RegExp(`\\b(${csTerms.join('|')})\\b`, 'g'),
      reason: 'Local case-sensitive denylist acronym must be stripped',
    })
  }
  if (emailDomains.length > 0) {
    FORBIDDEN_RULES.push({
      id: 'LOCAL_EMAIL_DOMAIN',
      regex: new RegExp(`[a-z0-9._%+-]+@(${emailDomains.join('|')})\\b`, 'gi'),
      reason: 'Local denylist email address detected',
    })
  }
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

const files = walk(ROOT)
const violations = []
let scannedTextFiles = 0
let scannedPdfFiles = 0

for (const file of files) {
  if (path.resolve(file) === SELF || path.resolve(file) === localTermsPath) continue
  const ext = path.extname(file).toLowerCase()
  const rel = path.relative(ROOT, file)

  if (path.basename(file) === 'package-lock.json') {
    const content = fs.readFileSync(file, 'utf8')
    const feedMatches = [...content.matchAll(/pkgs\.visualstudio\.com/gi)]
    for (const m of feedMatches) {
      violations.push(`${rel}: [INTERNAL_FEED] "${m[0]}" — Lockfile must resolve from public registry.npmjs.org`)
    }
  } else if (TEXT_EXTS.has(ext)) {
    scannedTextFiles++
    const content = fs.readFileSync(file, 'utf8')
    for (const rule of FORBIDDEN_RULES) {
      const matches = [...content.matchAll(rule.regex)]
      for (const m of matches) {
        violations.push(`${rel}: [${rule.id}] "${m[0]}" — ${rule.reason}`)
      }
    }
  } else if (ext === '.pdf') {
    let pyOut = null
    for (const pyBin of ['python3', 'python']) {
      try {
        pyOut = execFileSync(
          pyBin,
          [
            '-c',
            'import sys, pypdf; r = pypdf.PdfReader(sys.argv[1]); print("\\n".join(p.extract_text() or "" for p in r.pages)); print(str(dict(r.metadata or {})))',
            file,
          ],
          { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }
        )
        break
      } catch {}
    }
    if (pyOut === null) {
      violations.push(`${rel}: [UNVERIFIED_PDF] Could not extract PDF text (install python3 + pypdf or replace binary PDF with a Markdown subpage)`)
    } else {
      scannedPdfFiles++
      for (const rule of FORBIDDEN_RULES) {
        const matches = [...pyOut.matchAll(rule.regex)]
        for (const m of matches) {
          violations.push(`${rel} (PDF text/metadata): [${rule.id}] "${m[0]}" — ${rule.reason}`)
        }
      }
    }
  }
}

if (violations.length > 0) {
  console.error(`❌ Sanitization check FAILED with ${violations.length} violation(s):`)
  for (const v of violations) console.error('  -', v)
  process.exit(1)
}

console.log(`✅ Sanitization gate PASSED (${scannedTextFiles} source files + ${scannedPdfFiles} PDF file(s) verified clean).`)
