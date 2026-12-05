# Security & Confidentiality Policy

## Scope

This repository contains public, sanitized enterprise architecture playbooks, a client-side interactive Decision Studio, and zero-dependency MIT release gates (`pcr_lint.py`, `agent_release_gate.py`, `bcp_snapshot_gate.py`, `data_readiness_gate.py`, APIM spillover XML, KQL workbooks, and `action.yml`).

Please report either of the following privately:

1. **Security vulnerabilities** in repository tooling, automation scripts, GitHub Actions (`action.yml`), Decision Studio components, or MIT release-gate kits under `docs/public/kits/`.
2. **Sanitization or confidentiality leaks** (any accidentally committed customer name, tenant/subscription GUID, internal email, credential, or un-cleared IP disclosure that bypassed `npm run check:sanitized`).

## How to Report Privately

**Please do not open a public Issue for security vulnerabilities or confidentiality leaks.**

Instead, report privately using GitHub's native private vulnerability reporting:

- Open a private report at [GitHub Security Advisories](https://github.com/jluocsa/enterprise-azure-ai-hub/security/advisories/new).

Include:

- Affected file path, commit SHA, or release tag
- Clear reproduction steps or pattern details
- Suggested remediation (if known)

## Response Expectations

- **Initial acknowledgment:** Within 2 business days
- **Sanitization / secret remediation:** Prioritized immediately upon confirmation, including adding regression patterns to `scripts/check-sanitized.mjs`
- **Tooling vulnerability fixes:** Addressed via a patched release and documented in `CHANGELOG.md`
