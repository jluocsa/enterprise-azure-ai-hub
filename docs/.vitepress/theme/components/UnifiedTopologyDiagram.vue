<script setup lang="ts">
import { useId } from 'vue'

const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const id = (suffix: string) => `utd-${uid}-${suffix}`
</script>

<template>
  <div class="studio-diagram">
    <svg
      viewBox="0 0 1360 638"
      role="img"
      :aria-labelledby="`${id('title')} ${id('desc')}`"
    >
      <title :id="id('title')">Unified Five-Playbook Enterprise Azure AI Production Topology</title>
      <desc :id="id('desc')">
        Shows Playbook 05 AI Data Plane and Governance (Microsoft Fabric / OneLake, Fabric IQ, Purview DSPM for AI with labels and 5-minute ACL tombstoning, Cosmos DB DiskANN plus RRF, and OTel Eval Flywheel) grounding Playbook 04 Agent Runtime (Stateless Orchestrator + AG-UI, ACA Dynamic Session MicroVM, Foundry IQ and Fabric IQ Tools), calling Playbook 02 Azure API Management AI Gateway (Managed Identity RBAC, FinOps OTel header stripping, 5.6 PTU-M breakpoint stripping, Retry-After 429/503 circuit breaker, unbuffered SSE, and Token Governance), routing primary traffic to Playbook 01 Primary PTU-M (Pos 1-6 deterministic prefix, sharded keys, Posture A/B ethical walls) and overflow to Standard PAYG Spillover, backed by Playbook 03 Paired DR Stamp and 7 MIT CI and OTel Gates (64 readiness checks).
      </desc>

      <defs>
        <linearGradient :id="id('bg')" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color: var(--sd-bg-1)" />
          <stop offset="52%" style="stop-color: var(--sd-bg-2)" />
          <stop offset="100%" style="stop-color: var(--sd-bg-3)" />
        </linearGradient>

        <radialGradient :id="id('glow-blue')" cx="88%" cy="10%" r="50%">
          <stop offset="0%" style="stop-color: var(--sd-glow-blue); stop-opacity: var(--sd-glow-blue-op)" />
          <stop offset="100%" style="stop-color: var(--sd-glow-blue); stop-opacity: 0" />
        </radialGradient>

        <radialGradient :id="id('glow-teal')" cx="12%" cy="88%" r="44%">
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
          <rect x="0" y="0" width="1360" height="638" rx="16" />
        </clipPath>

        <marker :id="id('arr-cyan')" viewBox="0 0 10 10" markerWidth="8.5" markerHeight="8.5" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M1 1.5 L9 5 L1 8.5 L3 5 Z" fill="var(--sd-cyan)" />
        </marker>
        <marker :id="id('arr-teal')" viewBox="0 0 10 10" markerWidth="8.5" markerHeight="8.5" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M1 1.5 L9 5 L1 8.5 L3 5 Z" fill="var(--sd-teal)" />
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
        <rect x="0" y="0" width="1360" height="638" :fill="`url(#${id('bg')})`" />
        <rect x="0" y="0" width="1360" height="638" :fill="`url(#${id('glow-blue')})`" />
        <rect x="0" y="0" width="1360" height="638" :fill="`url(#${id('glow-teal')})`" />
        <rect x="0" y="0" width="1360" height="638" :fill="`url(#${id('grid')})`" />
        <rect x="0" y="0" width="1360" height="4" :fill="`url(#${id('ribbon')})`" />
      </g>
      <rect x="0.75" y="0.75" width="1358.5" height="636.5" rx="15.5" fill="none" stroke="var(--sd-outer-border)" stroke-width="1.5" />

      <!-- Header -->
      <g class="sd-sans">
        <rect x="34" y="22" width="424" height="24" rx="12" fill="var(--sd-header-pill-bg)" stroke="var(--sd-header-pill-border)" stroke-opacity="0.7" stroke-width="1" />
        <circle cx="49" cy="34" r="3.5" fill="var(--sd-header-pill-dot)" />
        <text x="60" y="38" font-size="10.4" font-weight="700" letter-spacing="0.85" fill="var(--sd-header-pill-text)">
          UNIFIED PRODUCTION TOPOLOGY · FIVE INTERLOCKED PLAYBOOKS
        </text>

        <text x="34" y="75" font-size="26" font-weight="700" letter-spacing="-0.4">
          <tspan fill="var(--sd-title-1)">End-to-End </tspan>
          <tspan fill="var(--sd-title-accent)">Enterprise Request Path</tspan>
        </text>
        <text x="34" y="97" font-size="12.6" fill="var(--sd-subtitle)">
          Unified Microsoft Foundry blueprint aligning Data Plane (PB05), Agent Harness (PB04), AI Gateway (PB02), PTU Economics (PB01) &amp; BCP (PB03)
        </text>

        <!-- Legend -->
        <rect x="854" y="22" width="472" height="72" rx="11" fill="var(--sd-legend-bg)" style="fill-opacity: var(--sd-legend-op)" stroke="var(--sd-legend-border)" stroke-width="1.2" />
        <text x="872" y="39" font-size="9.6" font-weight="700" letter-spacing="0.9" fill="var(--sd-legend-kicker)">PLAYBOOK LAYER LEGEND</text>

        <circle cx="878" cy="57" r="4.5" fill="var(--sd-violet)" />
        <text x="890" y="61" font-size="11.2" fill="var(--sd-text-2)">PB04 Agent Runtime</text>
        <circle cx="1076" cy="57" r="4.5" fill="var(--sd-cyan)" />
        <text x="1088" y="61" font-size="11.2" fill="var(--sd-text-2)">PB02 APIM AI Gateway</text>

        <circle cx="878" cy="79" r="4.5" fill="var(--sd-teal)" />
        <text x="890" y="83" font-size="11.2" fill="var(--sd-text-2)">PB01 PTU-M &amp; PB05 Data</text>
        <circle cx="1076" cy="79" r="4.5" fill="var(--sd-amber)" />
        <text x="1088" y="83" font-size="11.2" fill="var(--sd-text-2)">Spillover &amp; PB03 DR Stamp</text>
      </g>

      <!-- Main Topology Panel -->
      <g class="sd-sans">
        <rect x="34" y="114" width="1292" height="456" rx="14" fill="var(--sd-panel-bg)" style="fill-opacity: var(--sd-panel-op)" stroke="var(--sd-panel-border)" stroke-width="1.2" />

        <!-- COL 1: PLAYBOOK 04 · AGENT RUNTIME -->
        <g class="sd-shadow">
          <rect x="52" y="132" width="290" height="314" rx="12" :fill="`url(#${id('card-violet')})`" stroke="var(--sd-violet)" stroke-width="1.65" />
          <rect x="52" y="132" width="290" height="4.5" rx="2" fill="var(--sd-violet)" />
          <rect x="68" y="147" width="88" height="19" rx="9.5" fill="var(--sd-violet-soft)" stroke="var(--sd-violet)" stroke-opacity="0.6" stroke-width="1" />
          <text x="112" y="160" text-anchor="middle" font-size="9.5" font-weight="700" letter-spacing="0.65" fill="var(--sd-violet-text)">PLAYBOOK 04</text>
          <text x="166" y="161" font-size="14" font-weight="700" fill="var(--sd-text-1)">Agent Runtime</text>

          <!-- Sub-card 1A -->
          <rect x="68" y="179" width="258" height="76" rx="8" fill="var(--sd-subcard-bg)" stroke="var(--sd-violet)" stroke-opacity="0.6" stroke-width="1.2" />
          <text x="80" y="200" font-size="12.5" font-weight="700" fill="var(--sd-text-1)">Stateless Orchestrator + AG-UI</text>
          <text x="80" y="219" font-size="11.1" fill="var(--sd-text-2)">• Line-by-line SSE proxy · Zero SDK</text>
          <text x="80" y="236" font-size="11.1" fill="var(--sd-text-3)">• Model 2 stateless prompt hydration</text>

          <!-- Sub-card 1B -->
          <rect x="68" y="267" width="258" height="76" rx="8" :fill="`url(#${id('card-teal')})`" stroke="var(--sd-teal)" stroke-opacity="0.7" stroke-width="1.2" />
          <text x="80" y="288" font-size="12.5" font-weight="700" fill="var(--sd-teal-text)">ACA Dynamic Session MicroVM</text>
          <text x="80" y="307" font-size="11.1" fill="var(--sd-text-2)">• Isolated tool &amp; code sandboxes</text>
          <text x="80" y="324" font-size="11.1" fill="var(--sd-text-3)">• Content Understanding ingestion</text>

          <!-- Sub-card 1C -->
          <rect x="68" y="355" width="258" height="76" rx="8" :fill="`url(#${id('card-blue')})`" stroke="var(--sd-blue)" stroke-opacity="0.65" stroke-width="1.2" />
          <text x="80" y="376" font-size="12.5" font-weight="700" fill="var(--sd-blue-text)">Foundry IQ &amp; Fabric IQ Tools</text>
          <text x="80" y="395" font-size="11.1" fill="var(--sd-text-2)">• MCP grounded retrieval tools</text>
          <text x="80" y="412" font-size="11.1" fill="var(--sd-text-3)">• Query-time Purview ACL trimming</text>
        </g>

        <!-- Arrow Col 1 -> Col 2 -->
        <path d="M 342 289 H 382" stroke="var(--sd-cyan)" stroke-width="2.1" fill="none" :marker-end="`url(#${id('arr-cyan')})`" />
        <text x="362" y="279" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--sd-cyan-text)">SSE</text>

        <!-- COL 2: PLAYBOOK 02 · APIM AI GATEWAY -->
        <g class="sd-shadow">
          <rect x="386" y="132" width="292" height="314" rx="12" :fill="`url(#${id('card-default')})`" stroke="var(--sd-cyan)" stroke-width="1.65" />
          <rect x="386" y="132" width="292" height="4.5" rx="2" fill="var(--sd-cyan)" />
          <rect x="402" y="147" width="88" height="19" rx="9.5" fill="var(--sd-cyan-soft)" stroke="var(--sd-cyan)" stroke-opacity="0.6" stroke-width="1" />
          <text x="446" y="160" text-anchor="middle" font-size="9.5" font-weight="700" letter-spacing="0.65" fill="var(--sd-cyan-text)">PLAYBOOK 02</text>
          <text x="500" y="161" font-size="14" font-weight="700" fill="var(--sd-text-1)">APIM AI Gateway</text>

          <!-- 5 Policy Pipeline Steps -->
          <circle cx="412" cy="194" r="9.5" fill="var(--sd-cyan-soft)" stroke="var(--sd-cyan)" stroke-width="1" />
          <text x="412" y="197.5" text-anchor="middle" font-size="10" font-weight="700" fill="var(--sd-cyan-text)">1</text>
          <text x="430" y="198" font-size="11.8" fill="var(--sd-text-2)">Managed Identity RBAC auth</text>

          <circle cx="412" cy="224" r="9.5" fill="var(--sd-cyan-soft)" stroke="var(--sd-cyan)" stroke-width="1" />
          <text x="412" y="227.5" text-anchor="middle" font-size="10" font-weight="700" fill="var(--sd-cyan-text)">2</text>
          <text x="430" y="228" font-size="11.8" fill="var(--sd-text-2)">Strips x-cost-center → OTel</text>

          <circle cx="412" cy="254" r="9.5" fill="var(--sd-cyan-soft)" stroke="var(--sd-cyan)" stroke-width="1" />
          <text x="412" y="257.5" text-anchor="middle" font-size="10" font-weight="700" fill="var(--sd-cyan-text)">3</text>
          <text x="430" y="258" font-size="11.8" fill="var(--sd-text-2)">Strips 5.6 PTU-M breakpoints</text>

          <circle cx="412" cy="284" r="9.5" fill="var(--sd-cyan)" />
          <text x="412" y="287.5" text-anchor="middle" font-size="10" font-weight="700" fill="#ffffff">4</text>
          <text x="430" y="288" font-size="11.8" font-weight="700" fill="var(--sd-text-1)">Retry-After 429/503 breaker</text>

          <circle cx="412" cy="314" r="9.5" fill="var(--sd-cyan-soft)" stroke="var(--sd-cyan)" stroke-width="1" />
          <text x="412" y="317.5" text-anchor="middle" font-size="10" font-weight="700" fill="var(--sd-cyan-text)">5</text>
          <text x="430" y="318" class="sd-mono" font-size="11" fill="var(--sd-text-2)">buffer-response="false" SSE</text>

          <!-- Sub-card 2A: Token Governance & FinOps -->
          <rect x="402" y="346" width="260" height="85" rx="8" fill="var(--sd-subcard-bg)" stroke="var(--sd-cyan)" stroke-opacity="0.6" stroke-width="1.2" />
          <text x="414" y="368" font-size="12.5" font-weight="700" fill="var(--sd-text-1)">Token Governance &amp; FinOps</text>
          <text x="414" y="388" font-size="11.1" fill="var(--sd-text-2)">• Per-practice TPM caps &amp; chargeback</text>
          <text x="414" y="407" font-size="11.1" fill="var(--sd-text-3)">• Emits gen_ai.* OpenTelemetry spans</text>
        </g>

        <!-- Dual Routing Arrows Col 2 -> Col 3 -->
        <path d="M 678 214 H 726" stroke="var(--sd-teal)" stroke-width="2.2" fill="none" :marker-end="`url(#${id('arr-teal')})`" />
        <text x="702" y="204" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--sd-teal-text)">Primary</text>

        <path d="M 678 378 H 726" stroke="var(--sd-amber)" stroke-width="2" stroke-dasharray="5 3" fill="none" :marker-end="`url(#${id('arr-amber')})`" />
        <text x="702" y="368" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--sd-amber-text)">429 Spill</text>

        <!-- COL 3A: PLAYBOOK 01 · PRIMARY PTU-M -->
        <g class="sd-shadow">
          <rect x="730" y="132" width="284" height="162" rx="12" :fill="`url(#${id('card-teal')})`" stroke="var(--sd-teal)" stroke-width="1.65" />
          <rect x="730" y="132" width="284" height="4.5" rx="2" fill="var(--sd-teal)" />
          <rect x="746" y="147" width="88" height="19" rx="9.5" fill="var(--sd-teal-soft)" stroke="var(--sd-teal)" stroke-opacity="0.6" stroke-width="1" />
          <text x="790" y="160" text-anchor="middle" font-size="9.5" font-weight="700" letter-spacing="0.65" fill="var(--sd-teal-text)">PLAYBOOK 01</text>
          <text x="844" y="161" font-size="14" font-weight="700" fill="var(--sd-text-1)">Primary PTU-M</text>

          <text x="746" y="191" font-size="11.6" fill="var(--sd-text-2)">• Pos 1–6 deterministic prefix order</text>
          <text x="746" y="213" font-size="11.6" fill="var(--sd-text-2)">• Sharded key (N = ⌈RPM / 12⌉)</text>
          <text x="746" y="235" font-size="11.6" fill="var(--sd-text-2)">• Posture A / B ethical-wall isolation</text>

          <rect x="746" y="254" width="214" height="24" rx="6" fill="var(--sd-teal-soft)" stroke="var(--sd-teal)" stroke-opacity="0.6" stroke-width="1" />
          <text x="853" y="270" text-anchor="middle" font-size="10.8" font-weight="700" fill="var(--sd-teal-text)">80%+ Hit · 2.56× Spike Saved</text>
        </g>

        <!-- COL 3B: STANDARD PAYG SPILLOVER -->
        <g class="sd-shadow">
          <rect x="730" y="310" width="284" height="136" rx="12" :fill="`url(#${id('card-amber')})`" stroke="var(--sd-amber)" stroke-width="1.55" />
          <rect x="730" y="310" width="284" height="4.5" rx="2" fill="var(--sd-amber)" />
          <rect x="746" y="325" width="76" height="19" rx="9.5" fill="var(--sd-amber-soft)" stroke="var(--sd-amber)" stroke-opacity="0.6" stroke-width="1" />
          <text x="784" y="338" text-anchor="middle" font-size="9.5" font-weight="700" letter-spacing="0.65" fill="var(--sd-amber-text)">SPILLOVER</text>
          <text x="832" y="339" font-size="14" font-weight="700" fill="var(--sd-text-1)">Standard PAYG</text>

          <text x="746" y="368" font-size="11.6" fill="var(--sd-text-2)">• Absorbs 4× filing-cliff traffic bursts</text>
          <text x="746" y="390" font-size="11.6" fill="var(--sd-text-2)">• Pinned model snapshot parity</text>

          <rect x="746" y="408" width="174" height="24" rx="6" fill="var(--sd-amber-soft)" stroke="var(--sd-amber)" stroke-opacity="0.6" stroke-width="1" />
          <text x="833" y="424" text-anchor="middle" font-size="10.8" font-weight="700" fill="var(--sd-amber-text)">71% Annual TCO Saved</text>
        </g>

        <!-- Routing Arrows Col 3 -> Col 4 -->
        <path d="M 1014 214 H 1054" stroke="var(--sd-blue)" stroke-width="2" fill="none" :marker-end="`url(#${id('arr-blue')})`" />
        <text x="1034" y="204" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--sd-blue-text)">BCP</text>

        <path d="M 1014 378 H 1054" stroke="var(--sd-emerald)" stroke-width="2" fill="none" :marker-end="`url(#${id('arr-emerald')})`" />
        <text x="1034" y="368" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--sd-emerald-text)">OTel</text>

        <!-- COL 4A: PLAYBOOK 03 · DR STAMP -->
        <g class="sd-shadow">
          <rect x="1058" y="132" width="250" height="162" rx="12" :fill="`url(#${id('card-blue')})`" stroke="var(--sd-blue)" stroke-width="1.6" />
          <rect x="1058" y="132" width="250" height="4.5" rx="2" fill="var(--sd-blue)" />
          <rect x="1074" y="147" width="88" height="19" rx="9.5" fill="var(--sd-blue-soft)" stroke="var(--sd-blue)" stroke-opacity="0.6" stroke-width="1" />
          <text x="1118" y="160" text-anchor="middle" font-size="9.5" font-weight="700" letter-spacing="0.65" fill="var(--sd-blue-text)">PLAYBOOK 03</text>
          <text x="1172" y="161" font-size="14" font-weight="700" fill="var(--sd-text-1)">DR Stamp</text>

          <text x="1074" y="191" font-size="11.6" fill="var(--sd-text-2)">• Data Zone / Regional SLA</text>
          <text x="1074" y="213" font-size="11.6" fill="var(--sd-text-2)">• Cold-cache surge buffer</text>
          <text x="1074" y="235" font-size="11.6" fill="var(--sd-text-2)">• Cosmos + AI Search replica</text>

          <rect x="1074" y="254" width="154" height="24" rx="6" fill="var(--sd-blue-soft)" stroke="var(--sd-blue)" stroke-opacity="0.6" stroke-width="1" />
          <text x="1151" y="270" text-anchor="middle" font-size="10.8" font-weight="700" fill="var(--sd-blue-text)">&lt;15s Game-Day RTO</text>
        </g>

        <!-- COL 4B: 7 MIT CI & OTel GATES -->
        <g class="sd-shadow">
          <rect x="1058" y="310" width="250" height="136" rx="12" :fill="`url(#${id('card-emerald')})`" stroke="var(--sd-emerald)" stroke-width="1.65" />
          <rect x="1058" y="310" width="250" height="4.5" rx="2" fill="var(--sd-emerald)" />
          <rect x="1074" y="325" width="90" height="19" rx="9.5" fill="var(--sd-emerald-soft)" stroke="var(--sd-emerald)" stroke-opacity="0.6" stroke-width="1" />
          <text x="1119" y="338" text-anchor="middle" font-size="9.5" font-weight="700" letter-spacing="0.65" fill="var(--sd-emerald-text)">MIT CI GATES</text>
          <text x="1174" y="339" font-size="14" font-weight="700" fill="var(--sd-text-1)">7 CI &amp; KQL</text>

          <text x="1074" y="368" font-size="11.6" fill="var(--sd-text-2)">• pcr + agent + bcp + data CLIs</text>
          <text x="1074" y="390" font-size="11.6" fill="var(--sd-text-2)">• 3 App Insights KQL gates</text>

          <rect x="1074" y="408" width="154" height="24" rx="6" fill="var(--sd-emerald-soft)" stroke="var(--sd-emerald)" stroke-opacity="0.6" stroke-width="1" />
          <text x="1151" y="424" text-anchor="middle" font-size="10.8" font-weight="700" fill="var(--sd-emerald-text)">64 Readiness Checks</text>
        </g>

        <!-- Subtle Upward Foundation Connectors (PB05 -> Runtime, Gateway, Gates) -->
        <path d="M 197 472 V 450" stroke="var(--sd-emerald)" stroke-width="1.6" stroke-dasharray="3 3" fill="none" :marker-end="`url(#${id('arr-emerald')})`" />
        <path d="M 532 472 V 450" stroke="var(--sd-emerald)" stroke-width="1.6" stroke-dasharray="3 3" fill="none" :marker-end="`url(#${id('arr-emerald')})`" />
        <path d="M 1183 472 V 450" stroke="var(--sd-emerald)" stroke-width="1.6" stroke-dasharray="3 3" fill="none" :marker-end="`url(#${id('arr-emerald')})`" />

        <!-- FOUNDATION BAR: PLAYBOOK 05 · AI DATA PLANE & GOVERNANCE (D1–D12) -->
        <g class="sd-shadow">
          <rect x="52" y="472" width="1256" height="82" rx="12" :fill="`url(#${id('card-emerald')})`" stroke="var(--sd-emerald)" stroke-width="1.75" />
          <rect x="52" y="472" width="5" height="82" rx="2" fill="var(--sd-emerald)" />

          <rect x="70" y="484" width="88" height="19" rx="9.5" fill="var(--sd-emerald-soft)" stroke="var(--sd-emerald)" stroke-opacity="0.65" stroke-width="1" />
          <text x="114" y="497" text-anchor="middle" font-size="9.5" font-weight="700" letter-spacing="0.65" fill="var(--sd-emerald-text)">PLAYBOOK 05</text>
          <text x="168" y="498" font-size="14" font-weight="700" fill="var(--sd-text-1)">AI Data Plane &amp; Governance (D1–D12)</text>

          <rect x="1116" y="484" width="174" height="19" rx="9.5" fill="var(--sd-emerald-soft)" stroke="var(--sd-emerald)" stroke-opacity="0.55" stroke-width="0.9" />
          <text x="1203" y="497" text-anchor="middle" font-size="9.5" font-weight="700" letter-spacing="0.5" fill="var(--sd-emerald-text)">UNIFIED FOUNDATION LAYER</text>

          <!-- 4 Capability Chips -->
          <rect x="70" y="512" width="346" height="30" rx="7" fill="var(--sd-chip-bg)" stroke="var(--sd-chip-border)" stroke-width="1" />
          <text x="243" y="531" text-anchor="middle" font-size="11.2" font-weight="600" fill="var(--sd-text-1)">Fabric / OneLake &amp; Fabric IQ (Dedicated F-SKU)</text>

          <rect x="428" y="512" width="356" height="30" rx="7" fill="var(--sd-chip-bg)" stroke="var(--sd-chip-border)" stroke-width="1" />
          <text x="606" y="531" text-anchor="middle" font-size="11.2" font-weight="600" fill="var(--sd-text-1)">Purview DSPM for AI (Labels + ≤5m ACL Tombstoning)</text>

          <rect x="796" y="512" width="272" height="30" rx="7" fill="var(--sd-chip-bg)" stroke="var(--sd-chip-border)" stroke-width="1" />
          <text x="932" y="531" text-anchor="middle" font-size="11.2" font-weight="600" fill="var(--sd-text-1)">Cosmos DB DiskANN + RRF Hybrid</text>

          <rect x="1080" y="512" width="210" height="30" rx="7" fill="var(--sd-chip-bg)" stroke="var(--sd-chip-border)" stroke-width="1" />
          <text x="1185" y="531" text-anchor="middle" font-size="11.2" font-weight="600" fill="var(--sd-text-1)">OTel GenAI Eval Flywheel</text>
        </g>
      </g>

      <!-- Footer Lifecycle Strip -->
      <g class="sd-sans">
        <rect x="34" y="582" width="1292" height="40" rx="9" fill="var(--sd-legend-bg)" stroke="var(--sd-legend-border)" stroke-width="1.1" />
        <circle cx="54" cy="602" r="4" fill="var(--sd-emerald)" />
        <text x="68" y="606" font-size="11.4" fill="var(--sd-text-2)">
          End-to-end enterprise lifecycle governed across
          <tspan font-weight="700" fill="var(--sd-text-1)"> Data Plane (PB05)</tspan>,
          <tspan font-weight="700" fill="var(--sd-text-1)"> Agent Harness (PB04)</tspan>,
          <tspan font-weight="700" fill="var(--sd-text-1)"> AI Gateway (PB02)</tspan>,
          <tspan font-weight="700" fill="var(--sd-text-1)"> Prefix / PTU Economics (PB01)</tspan>, and
          <tspan font-weight="700" fill="var(--sd-text-1)"> Multi-Region BCP (PB03)</tspan>.
        </text>
      </g>
    </svg>
  </div>
</template>
