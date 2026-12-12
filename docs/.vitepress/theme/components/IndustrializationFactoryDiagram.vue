<script setup lang="ts">
import { useId } from 'vue'

const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const id = (suffix: string) => `ifd-${uid}-${suffix}`
</script>

<template>
  <div class="studio-diagram">
    <svg
      viewBox="0 0 1360 472"
      role="img"
      :aria-labelledby="`${id('title')} ${id('desc')}`"
    >
      <title :id="id('title')">Five-Stage Solution Industrialization Factory — Customer-Zero to 1:N Field Reuse</title>
      <desc :id="id('desc')">
        Governed five-stage architecture factory showing Stage 1 Customer-Zero measured production workload and telemetry flowing into Stage 2 Automated Sanitization Gate (check-sanitized.mjs), Stage 3 Peer Architecture Review ([M] Learn vs [Arch]), branching cleanly into Stage 4A Patent and IP Hold (confidential IP evaluation), Stage 4B Product and Learn PR (upstream graduation), and Stage 4C Field Playbook (Playbook, Decision Studio, and MIT kits), with 4B and 4C converging into Stage 5 1:N Field Reuse (ADS sessions, 3-week scopes, and CI gates).
      </desc>

      <defs>
        <linearGradient :id="id('bg')" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color: var(--sd-bg-1)" />
          <stop offset="52%" style="stop-color: var(--sd-bg-2)" />
          <stop offset="100%" style="stop-color: var(--sd-bg-3)" />
        </linearGradient>

        <radialGradient :id="id('glow-blue')" cx="88%" cy="14%" r="50%">
          <stop offset="0%" style="stop-color: var(--sd-glow-blue); stop-opacity: var(--sd-glow-blue-op)" />
          <stop offset="100%" style="stop-color: var(--sd-glow-blue); stop-opacity: 0" />
        </radialGradient>

        <radialGradient :id="id('glow-teal')" cx="12%" cy="86%" r="44%">
          <stop offset="0%" style="stop-color: var(--sd-glow-teal); stop-opacity: var(--sd-glow-teal-op)" />
          <stop offset="100%" style="stop-color: var(--sd-glow-teal); stop-opacity: 0" />
        </radialGradient>

        <linearGradient :id="id('ribbon')" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#0078d4" />
          <stop offset="48%" stop-color="#00b7c3" />
          <stop offset="100%" stop-color="#7c3aed" />
        </linearGradient>

        <linearGradient :id="id('card-default')" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color: var(--sd-card-default-1)" />
          <stop offset="100%" style="stop-color: var(--sd-card-default-2)" />
        </linearGradient>

        <linearGradient :id="id('card-teal')" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color: var(--sd-card-teal-1)" />
          <stop offset="100%" style="stop-color: var(--sd-card-teal-2)" />
        </linearGradient>

        <linearGradient :id="id('card-violet')" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color: var(--sd-card-violet-1)" />
          <stop offset="100%" style="stop-color: var(--sd-card-violet-2)" />
        </linearGradient>

        <linearGradient :id="id('card-amber')" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color: var(--sd-card-amber-1)" />
          <stop offset="100%" style="stop-color: var(--sd-card-amber-2)" />
        </linearGradient>

        <linearGradient :id="id('card-blue')" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color: var(--sd-card-blue-1)" />
          <stop offset="100%" style="stop-color: var(--sd-card-blue-2)" />
        </linearGradient>

        <linearGradient :id="id('card-emerald')" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color: var(--sd-card-emerald-1)" />
          <stop offset="100%" style="stop-color: var(--sd-card-emerald-2)" />
        </linearGradient>

        <pattern :id="id('grid')" width="32" height="32" patternUnits="userSpaceOnUse">
          <path
            d="M 32 0 L 0 0 0 32"
            fill="none"
            style="stroke: var(--sd-grid-stroke); stroke-opacity: var(--sd-grid-op)"
            stroke-width="1"
          />
        </pattern>

        <clipPath :id="id('clip')">
          <rect x="0" y="0" width="1360" height="472" rx="16" />
        </clipPath>

        <marker :id="id('arr-teal')" viewBox="0 0 10 10" markerWidth="8.5" markerHeight="8.5" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M1 1.5 L9 5 L1 8.5 L3 5 Z" fill="var(--sd-teal)" />
        </marker>
        <marker :id="id('arr-cyan')" viewBox="0 0 10 10" markerWidth="8.5" markerHeight="8.5" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M1 1.5 L9 5 L1 8.5 L3 5 Z" fill="var(--sd-cyan)" />
        </marker>
        <marker :id="id('arr-amber')" viewBox="0 0 10 10" markerWidth="8.5" markerHeight="8.5" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M1 1.5 L9 5 L1 8.5 L3 5 Z" fill="var(--sd-amber)" />
        </marker>
        <marker :id="id('arr-blue')" viewBox="0 0 10 10" markerWidth="8.5" markerHeight="8.5" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M1 1.5 L9 5 L1 8.5 L3 5 Z" fill="var(--sd-blue)" />
        </marker>
        <marker :id="id('arr-emerald')" viewBox="0 0 10 10" markerWidth="8.5" markerHeight="8.5" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M1 1.5 L9 5 L1 8.5 L3 5 Z" fill="var(--sd-emerald)" />
        </marker>
      </defs>

      <!-- Canvas & Studio Frame -->
      <g :clip-path="`url(#${id('clip')})`">
        <rect x="0" y="0" width="1360" height="472" :fill="`url(#${id('bg')})`" />
        <rect x="0" y="0" width="1360" height="472" :fill="`url(#${id('glow-blue')})`" />
        <rect x="0" y="0" width="1360" height="472" :fill="`url(#${id('glow-teal')})`" />
        <rect x="0" y="0" width="1360" height="472" :fill="`url(#${id('grid')})`" />
        <rect x="0" y="0" width="1360" height="4" :fill="`url(#${id('ribbon')})`" />
      </g>
      <rect x="0.75" y="0.75" width="1358.5" height="470.5" rx="15.5" fill="none" stroke="var(--sd-outer-border)" stroke-width="1.5" />

      <!-- Header -->
      <g class="sd-sans">
        <rect x="34" y="22" width="424" height="24" rx="12" fill="var(--sd-header-pill-bg)" stroke="var(--sd-header-pill-border)" stroke-opacity="0.7" stroke-width="1" />
        <circle cx="49" cy="34" r="3.5" fill="var(--sd-header-pill-dot)" />
        <text x="60" y="38" font-size="10.4" font-weight="700" letter-spacing="0.85" fill="var(--sd-header-pill-text)">
          OPERATING MODEL · FIVE-STAGE INDUSTRIALIZATION FACTORY
        </text>

        <text x="34" y="75" font-size="26" font-weight="700" letter-spacing="-0.4">
          <tspan fill="var(--sd-title-1)">Customer-Zero to </tspan>
          <tspan fill="var(--sd-title-accent)">1:N Field Reuse</tspan>
        </text>
        <text x="34" y="97" font-size="12.6" fill="var(--sd-subtitle)">
          Governed five-stage factory converting single-account breakthroughs into sanitized, peer-reviewed 1:N engineering assets
        </text>

        <!-- Legend -->
        <rect x="854" y="22" width="472" height="72" rx="11" fill="var(--sd-legend-bg)" style="fill-opacity: var(--sd-legend-op)" stroke="var(--sd-legend-border)" stroke-width="1.2" />
        <text x="872" y="39" font-size="9.6" font-weight="700" letter-spacing="0.9" fill="var(--sd-legend-kicker)">STAGE DISPOSITION LEGEND</text>

        <circle cx="878" cy="57" r="4.5" fill="var(--sd-teal)" />
        <text x="890" y="61" font-size="11.2" fill="var(--sd-text-2)">Customer-Zero &amp; Field Playbooks</text>
        <circle cx="1102" cy="57" r="4.5" fill="var(--sd-cyan)" />
        <text x="1114" y="61" font-size="11.2" fill="var(--sd-text-2)">Sanitization &amp; Peer ARB Gates</text>

        <circle cx="878" cy="79" r="4.5" fill="var(--sd-amber)" />
        <text x="890" y="83" font-size="11.2" fill="var(--sd-text-2)">Confidential Patent / IP Hold</text>
        <circle cx="1102" cy="79" r="4.5" fill="var(--sd-blue)" />
        <text x="1114" y="83" font-size="11.2" fill="var(--sd-text-2)">Upstream Learn &amp; AAC PR</text>
      </g>

      <!-- Main Pipeline Container -->
      <g class="sd-sans">
        <rect x="34" y="114" width="1292" height="284" rx="14" fill="var(--sd-panel-bg)" style="fill-opacity: var(--sd-panel-op)" stroke="var(--sd-panel-border)" stroke-width="1.2" />

        <!-- STAGE 1 -->
        <g class="sd-shadow">
          <rect x="52" y="170" width="198" height="172" rx="11" :fill="`url(#${id('card-teal')})`" stroke="var(--sd-teal)" stroke-width="1.6" />
          <rect x="52" y="170" width="198" height="4" rx="2" fill="var(--sd-teal)" />
          <rect x="66" y="185" width="66" height="19" rx="9.5" fill="var(--sd-teal-soft)" stroke="var(--sd-teal)" stroke-opacity="0.55" stroke-width="1" />
          <text x="99" y="198" text-anchor="middle" font-size="9.8" font-weight="700" letter-spacing="0.75" fill="var(--sd-teal-text)">STAGE 01</text>

          <text x="66" y="224" font-size="14.5" font-weight="700" fill="var(--sd-text-1)">Customer-Zero</text>
          <text x="66" y="242" font-size="11.4" font-weight="600" fill="var(--sd-teal-text)">Measured Production</text>

          <text x="66" y="266" font-size="11.4" fill="var(--sd-text-2)">• Live enterprise workload</text>
          <text x="66" y="284" font-size="11.4" fill="var(--sd-text-2)">• Measured PTU &amp; latency</text>
          <text x="66" y="302" font-size="11.4" fill="var(--sd-text-2)">• Verified wire telemetry</text>

          <rect x="66" y="314" width="114" height="19" rx="5" fill="var(--sd-teal-soft)" stroke="var(--sd-teal)" stroke-opacity="0.5" stroke-width="0.9" />
          <text x="123" y="327" text-anchor="middle" font-size="10.2" font-weight="700" fill="var(--sd-teal-text)">Proven Baseline</text>
        </g>

        <path d="M 250 256 H 284" stroke="var(--sd-teal)" stroke-width="2" fill="none" :marker-end="`url(#${id('arr-teal')})`" />

        <!-- STAGE 2 -->
        <g class="sd-shadow">
          <rect x="288" y="170" width="200" height="172" rx="11" :fill="`url(#${id('card-default')})`" stroke="var(--sd-cyan)" stroke-width="1.5" />
          <rect x="288" y="170" width="200" height="4" rx="2" fill="var(--sd-cyan)" />
          <rect x="302" y="185" width="66" height="19" rx="9.5" fill="var(--sd-cyan-soft)" stroke="var(--sd-cyan)" stroke-opacity="0.55" stroke-width="1" />
          <text x="335" y="198" text-anchor="middle" font-size="9.8" font-weight="700" letter-spacing="0.75" fill="var(--sd-cyan-text)">STAGE 02</text>

          <text x="302" y="224" font-size="14.5" font-weight="700" fill="var(--sd-text-1)">Sanitization Gate</text>
          <text x="302" y="242" class="sd-mono" font-size="11.2" font-weight="600" fill="var(--sd-cyan-text)">check-sanitized.mjs</text>

          <text x="302" y="266" font-size="11.4" fill="var(--sd-text-2)">• Strip customer &amp; user IDs</text>
          <text x="302" y="284" font-size="11.4" fill="var(--sd-text-2)">• Block emails &amp; raw GUIDs</text>
          <text x="302" y="302" font-size="11.4" fill="var(--sd-text-2)">• Zero-leak CI enforcement</text>

          <rect x="302" y="314" width="128" height="19" rx="5" fill="var(--sd-cyan-soft)" stroke="var(--sd-cyan)" stroke-opacity="0.5" stroke-width="0.9" />
          <text x="366" y="327" text-anchor="middle" font-size="10.2" font-weight="700" fill="var(--sd-cyan-text)">Automated CI Gate</text>
        </g>

        <path d="M 488 256 H 522" stroke="var(--sd-cyan)" stroke-width="2" fill="none" :marker-end="`url(#${id('arr-cyan')})`" />

        <!-- STAGE 3 -->
        <g class="sd-shadow">
          <rect x="526" y="170" width="206" height="172" rx="11" :fill="`url(#${id('card-violet')})`" stroke="var(--sd-violet)" stroke-width="1.6" />
          <rect x="526" y="170" width="206" height="4" rx="2" fill="var(--sd-violet)" />
          <rect x="540" y="185" width="66" height="19" rx="9.5" fill="var(--sd-violet-soft)" stroke="var(--sd-violet)" stroke-opacity="0.6" stroke-width="1" />
          <text x="573" y="198" text-anchor="middle" font-size="9.8" font-weight="700" letter-spacing="0.75" fill="var(--sd-violet-text)">STAGE 03</text>

          <text x="540" y="224" font-size="14.5" font-weight="700" fill="var(--sd-text-1)">Peer Arch Review</text>
          <text x="540" y="242" font-size="11.4" font-weight="600" fill="var(--sd-violet-text)">[M] Learn vs [Arch]</text>

          <text x="540" y="266" font-size="11.4" fill="var(--sd-text-2)">• Verify [M] Learn facts</text>
          <text x="540" y="284" font-size="11.4" fill="var(--sd-text-2)">• Separate [Arch] &amp; [Agree]</text>
          <text x="540" y="302" font-size="11.4" fill="var(--sd-text-2)">• Flag [Validate] probes</text>

          <rect x="540" y="314" width="118" height="19" rx="5" fill="var(--sd-violet-soft)" stroke="var(--sd-violet)" stroke-opacity="0.5" stroke-width="0.9" />
          <text x="599" y="327" text-anchor="middle" font-size="10.2" font-weight="700" fill="var(--sd-violet-text)">Peer ARB Gate</text>
        </g>

        <!-- Tri-Path Distribution Hub -->
        <path d="M 732 256 H 764" stroke="var(--sd-violet)" stroke-width="2" fill="none" />
        <circle cx="764" cy="256" r="3.6" fill="var(--sd-violet)" />
        <path d="M 764 256 V 176 Q 764 168 772 168 H 804" stroke="var(--sd-amber)" stroke-width="2" fill="none" :marker-end="`url(#${id('arr-amber')})`" />
        <path d="M 764 256 H 804" stroke="var(--sd-blue)" stroke-width="2" fill="none" :marker-end="`url(#${id('arr-blue')})`" />
        <path d="M 764 256 V 336 Q 764 344 772 344 H 804" stroke="var(--sd-emerald)" stroke-width="2" fill="none" :marker-end="`url(#${id('arr-emerald')})`" />

        <!-- STAGE 4A -->
        <g class="sd-shadow">
          <rect x="808" y="130" width="246" height="76" rx="10" :fill="`url(#${id('card-amber')})`" stroke="var(--sd-amber)" stroke-width="1.5" />
          <rect x="808" y="130" width="4.5" height="76" rx="2" fill="var(--sd-amber)" />
          <rect x="824" y="141" width="68" height="17" rx="8.5" fill="var(--sd-amber-soft)" stroke="var(--sd-amber)" stroke-opacity="0.6" stroke-width="0.9" />
          <text x="858" y="152.8" text-anchor="middle" font-size="9.2" font-weight="700" letter-spacing="0.5" fill="var(--sd-amber-text)">4A · IP HOLD</text>
          <text x="900" y="153.5" font-size="13.5" font-weight="700" fill="var(--sd-text-1)">Patent / IP Hold</text>
          <text x="824" y="175" font-size="11.1" fill="var(--sd-text-2)">• Confidential IP &amp; prior-art screen</text>
          <text x="824" y="193" font-size="11.1" fill="var(--sd-text-2)">• Evaluated prior to public commit</text>
        </g>

        <!-- STAGE 4B -->
        <g class="sd-shadow">
          <rect x="808" y="218" width="246" height="76" rx="10" :fill="`url(#${id('card-blue')})`" stroke="var(--sd-blue)" stroke-width="1.5" />
          <rect x="808" y="218" width="4.5" height="76" rx="2" fill="var(--sd-blue)" />
          <rect x="824" y="229" width="84" height="17" rx="8.5" fill="var(--sd-blue-soft)" stroke="var(--sd-blue)" stroke-opacity="0.6" stroke-width="0.9" />
          <text x="866" y="240.8" text-anchor="middle" font-size="9.2" font-weight="700" letter-spacing="0.5" fill="var(--sd-blue-text)">4B · UPSTREAM</text>
          <text x="916" y="241.5" font-size="13.5" font-weight="700" fill="var(--sd-text-1)">Product &amp; Learn PR</text>
          <text x="824" y="263" font-size="11.1" fill="var(--sd-text-2)">• Upstream doc &amp; PG engineering brief</text>
          <text x="824" y="281" font-size="11.1" fill="var(--sd-text-2)">• Microsoft Learn &amp; Arch Center PRs</text>
        </g>

        <!-- STAGE 4C -->
        <g class="sd-shadow">
          <rect x="808" y="306" width="246" height="76" rx="10" :fill="`url(#${id('card-emerald')})`" stroke="var(--sd-emerald)" stroke-width="1.6" />
          <rect x="808" y="306" width="4.5" height="76" rx="2" fill="var(--sd-emerald)" />
          <rect x="824" y="317" width="76" height="17" rx="8.5" fill="var(--sd-emerald-soft)" stroke="var(--sd-emerald)" stroke-opacity="0.6" stroke-width="0.9" />
          <text x="862" y="328.8" text-anchor="middle" font-size="9.2" font-weight="700" letter-spacing="0.5" fill="var(--sd-emerald-text)">4C · PUBLISH</text>
          <text x="908" y="329.5" font-size="13.5" font-weight="700" fill="var(--sd-text-1)">Field Playbook</text>
          <text x="824" y="351" font-size="11.1" fill="var(--sd-text-2)">• 5 Playbooks + 6-Tool Studio</text>
          <text x="824" y="369" font-size="11.1" fill="var(--sd-text-2)">• White papers &amp; 7 MIT CI/KQL kits</text>
        </g>

        <!-- Convergence Bus -->
        <path d="M 1054 256 H 1082" stroke="var(--sd-blue)" stroke-width="2" fill="none" />
        <path d="M 1054 344 H 1074 Q 1082 344 1082 336 V 256" stroke="var(--sd-emerald)" stroke-width="2" fill="none" />
        <circle cx="1082" cy="256" r="3.6" fill="var(--sd-emerald)" />
        <path d="M 1082 256 H 1110" stroke="var(--sd-emerald)" stroke-width="2.1" fill="none" :marker-end="`url(#${id('arr-emerald')})`" />

        <!-- STAGE 5 -->
        <g class="sd-shadow">
          <rect x="1114" y="170" width="194" height="172" rx="11" :fill="`url(#${id('card-emerald')})`" stroke="var(--sd-emerald)" stroke-width="1.75" />
          <rect x="1114" y="170" width="194" height="4.5" rx="2" fill="var(--sd-emerald)" />
          <rect x="1128" y="185" width="66" height="19" rx="9.5" fill="var(--sd-emerald-soft)" stroke="var(--sd-emerald)" stroke-opacity="0.6" stroke-width="1" />
          <text x="1161" y="198" text-anchor="middle" font-size="9.8" font-weight="700" letter-spacing="0.75" fill="var(--sd-emerald-text)">STAGE 05</text>

          <text x="1128" y="224" font-size="14.5" font-weight="700" fill="var(--sd-text-1)">1:N Field Reuse</text>
          <text x="1128" y="242" font-size="11.4" font-weight="600" fill="var(--sd-emerald-text)">ADS, 3-Wk Scope &amp; CI</text>

          <text x="1128" y="266" font-size="11.4" fill="var(--sd-text-2)">• 30-min intake triage</text>
          <text x="1128" y="284" font-size="11.4" fill="var(--sd-text-2)">• 3-week delivery sprint</text>
          <text x="1128" y="302" font-size="11.4" fill="var(--sd-text-2)">• 64 CI &amp; KQL gates</text>

          <rect x="1128" y="314" width="118" height="19" rx="5" fill="var(--sd-emerald-soft)" stroke="var(--sd-emerald)" stroke-opacity="0.55" stroke-width="0.9" />
          <text x="1187" y="327" text-anchor="middle" font-size="10.2" font-weight="700" fill="var(--sd-emerald-text)">Portfolio Scale</text>
        </g>
      </g>

      <!-- Footer: 4-Tier Evidence Discipline -->
      <g class="sd-sans">
        <rect x="34" y="410" width="311" height="46" rx="9" fill="var(--sd-legend-bg)" stroke="var(--sd-legend-border)" stroke-width="1.1" />
        <rect x="46" y="422" width="36" height="21" rx="5" fill="var(--sd-cyan-soft)" stroke="var(--sd-cyan)" stroke-opacity="0.6" stroke-width="0.9" />
        <text x="64" y="436" text-anchor="middle" class="sd-mono" font-size="10.2" font-weight="700" fill="var(--sd-cyan-text)">[M]</text>
        <text x="92" y="430" font-size="10.8" font-weight="700" fill="var(--sd-text-1)">Microsoft Learn Spec</text>
        <text x="92" y="445" font-size="10.6" fill="var(--sd-text-3)">Authoritative API &amp; quota baseline</text>

        <rect x="361" y="410" width="311" height="46" rx="9" fill="var(--sd-legend-bg)" stroke="var(--sd-legend-border)" stroke-width="1.1" />
        <rect x="373" y="422" width="48" height="21" rx="5" fill="var(--sd-teal-soft)" stroke="var(--sd-teal)" stroke-opacity="0.6" stroke-width="0.9" />
        <text x="397" y="436" text-anchor="middle" class="sd-mono" font-size="10.2" font-weight="700" fill="var(--sd-teal-text)">[Arch]</text>
        <text x="431" y="430" font-size="10.8" font-weight="700" fill="var(--sd-text-1)">Reference Pattern</text>
        <text x="431" y="445" font-size="10.6" fill="var(--sd-text-3)">Customer-Zero cross-service seam</text>

        <rect x="688" y="410" width="311" height="46" rx="9" fill="var(--sd-legend-bg)" stroke="var(--sd-legend-border)" stroke-width="1.1" />
        <rect x="700" y="422" width="54" height="21" rx="5" fill="var(--sd-violet-soft)" stroke="var(--sd-violet)" stroke-opacity="0.6" stroke-width="0.9" />
        <text x="727" y="436" text-anchor="middle" class="sd-mono" font-size="10.2" font-weight="700" fill="var(--sd-violet-text)">[Agree]</text>
        <text x="764" y="430" font-size="10.8" font-weight="700" fill="var(--sd-text-1)">Proposed Gate SLO</text>
        <text x="764" y="445" font-size="10.6" fill="var(--sd-text-3)">Team-owned release thresholds</text>

        <rect x="1015" y="410" width="311" height="46" rx="9" fill="var(--sd-legend-bg)" stroke="var(--sd-legend-border)" stroke-width="1.1" />
        <rect x="1027" y="422" width="68" height="21" rx="5" fill="var(--sd-amber-soft)" stroke="var(--sd-amber)" stroke-opacity="0.6" stroke-width="0.9" />
        <text x="1061" y="436" text-anchor="middle" class="sd-mono" font-size="10.2" font-weight="700" fill="var(--sd-amber-text)">[Validate]</text>
        <text x="1105" y="430" font-size="10.8" font-weight="700" fill="var(--sd-text-1)">Empirical Probe</text>
        <text x="1105" y="445" font-size="10.6" fill="var(--sd-text-3)">Verify on target SKU before cutover</text>
      </g>
    </svg>
  </div>
</template>
