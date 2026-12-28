# Changelog

All notable playbook releases, model-wave verifications, Decision Studio tools, and MIT engineering-kit enhancements are documented in this file.

> **Follow updates without commit noise:** Click **Watch → Custom → Releases** at the top of this repository to be notified only when a new version ships.

## [Unreleased]

### Fixed

- **All four KQL queries** (PTU cache release gate, BCP failover gate, data grounding gate, chargeback rollup) failed to compile (`coalesce` mixing `dynamic` with other types) and filtered on `Type`, which is the table name, so they matched nothing.
- The **PTU cache gate** now reads OpenTelemetry GenAI token names (older names still work), sizes each deployment separately, supports GPT-6.2 and long-context calls, and fails on unknown models or missing data instead of passing.
- The **BCP gate** skips agent and tool spans, which repeat their child calls' tokens. The **data grounding gate** filters on `DependencyType`.
- The PTU gate also flags successful calls with unfamiliar operation names, and the chargeback query counts calls that are missing tokens and excludes rerank and retrieval spans.

### Added

- `npm run verify` compile-checks every published KQL query.
- License line on playbook and paper pages, where the site footer is hidden.

### Changed

- The home page badge states the licenses: MIT for code, CC BY 4.0 for docs.

## [2.0.1] - 2026-12-04

### Fixed

- **GitHub Marketplace readiness (`action.yml`):** Shortened `description` to 121 characters (within GitHub Marketplace's 125-character validation limit) for seamless Action publishing.
- **GitHub README rendering (`README.md`):** Added clickable OpenGraph hero banner (`og-card.png`), replaced raw `<video>` tag (stripped by GitHub Markdown) with a clickable studio film card (`readme-video-card.png`), and removed the cold-start `0`-star badge.
- **Search indexing (`docs/public/robots.txt`):** Added `robots.txt` pointing crawlers to `https://jluocsa.github.io/enterprise-azure-ai-hub/sitemap.xml`.

## [2.0.0] - 2026-12-04

### Added

- **5 Live Full-Stack Playbooks (39 Chapters + Regulated Profile):**
  - **Playbook 01 · Prompt Caching & PTU Economics (`GPT-5.6` / `GPT-6` / `GPT-6.1`):** 15 chapters + Regulated Multi-Engagement Ethical-Wall Profile (`Posture A/B`, `2.56×` spike prevention, `71%` seasonal TCO savings).
  - **Playbook 02 · Multi-Backend Foundry APIM AI Gateway:** 6 chapters covering `Retry-After` circuit breakers, SKU parameter stripping, SSE safety, and out-of-band FinOps OpenTelemetry headers.
  - **Playbook 03 · Multi-Region Foundry BCP & Failover:** 6 chapters covering Global / Data Zone / Regional residency, cold-cache failover surge math, Cosmos DB & AI Search stamp parity, and Game-Day drill protocols.
  - **Playbook 04 · Agentic Harness, Foundry IQ RAG & Evals:** 6 chapters covering ACA Dynamic Sessions microVM isolation, Content Understanding ingestion, AG-UI SSE isolation, and 7-layer deterministic release gates.
  - **Playbook 05 · AI Data Strategy, Fabric–Foundry & Governance:** 6 chapters covering Microsoft Fabric / OneLake & Fabric IQ, Purview DSPM for AI, `<=5m`/`<=15m` Entra ACL tombstoning, Cosmos DB DiskANN/RRF hybrid search, and `D1–D12` data-plane readiness gates.
- **6-Tool Interactive Client-Side Decision Studio (`/studio/`):** Two-Regime PTU/TCO Simulator, APIM XML Policy Builder, BCP Residency & Surge Advisor, ACA Sandbox & Eval Contract Builder, AI Data Strategy Advisor, and 30-Minute Intake Triage Scorecard.
- **Executable MIT Release Gates (`docs/public/kits/` + Reusable GitHub Action `action.yml`):**
  - `pcr_lint.py` (`PCR000–PCR006` static prompt-caching linter)
  - `agent_release_gate.py` (`ARG001–ARG007` deterministic agent trace contract gate)
  - `bcp_snapshot_gate.py` (multi-region snapshot parity & freshness gate)
  - `data_readiness_gate.py` (`DRG001–DRG007` Fabric/Purview/Cosmos/AI Search data-plane gate)
  - `apim-foundry-spillover-policy.xml` + 3 Application Insights KQL workbooks (`ptu-cache-release-gate.kql`, `bcp-failover-readiness-gate.kql`, `data-grounding-freshness-gate.kql`)
  - Unified reusable composite GitHub Action (`uses: jluocsa/enterprise-azure-ai-hub@v2`) with inline PR annotations and job summaries.
- **64 Standing Cutover Checklists & 2 Printable Executive White Papers (`@media print`).**
- **5:45 Full-Stack Studio Walkthrough Film:** 11-chapter 1080p HD film with neural voiceover, ambient score, and synchronized WebVTT captions.
- **Closed-Loop Dual-Agent Continuous Improvement Engine:** `hub-improver` + read-only `hub-arb-reviewer` with cross-platform background daemon and GitHub Actions orchestration.
