<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

interface ModelSpec {
  id: string
  label: string
  regime: 'pre6' | 'gpt6'
  inputTpmPerPtu: number
  minGlobalDz: number
  minRegional: number
  incGlobalDz: number
  outputWeight: number
  readWeight: number
  writeWeight: number
  ptuBreakpoints: boolean
}

const MODELS: ModelSpec[] = [
  {
    id: 'gpt-5.6-terra',
    label: 'gpt-5.6-terra (2026-07-09)',
    regime: 'pre6',
    inputTpmPerPtu: 3000,
    minGlobalDz: 15,
    minRegional: 15,
    incGlobalDz: 5,
    outputWeight: 6,
    readWeight: 0,
    writeWeight: 0,
    ptuBreakpoints: false,
  },
  {
    id: 'gpt-5.6-sol',
    label: 'gpt-5.6-sol (2026-07-09)',
    regime: 'pre6',
    inputTpmPerPtu: 1200,
    minGlobalDz: 15,
    minRegional: 15,
    incGlobalDz: 5,
    outputWeight: 6,
    readWeight: 0,
    writeWeight: 0,
    ptuBreakpoints: false,
  },
  {
    id: 'gpt-5.6-luna',
    label: 'gpt-5.6-luna (2026-07-09)',
    regime: 'pre6',
    inputTpmPerPtu: 30000,
    minGlobalDz: 15,
    minRegional: 15,
    incGlobalDz: 5,
    outputWeight: 6,
    readWeight: 0,
    writeWeight: 0,
    ptuBreakpoints: false,
  },
  {
    id: 'gpt-6-astra',
    label: 'gpt-6-astra (2026-09-03)',
    regime: 'gpt6',
    inputTpmPerPtu: 600,
    minGlobalDz: 15,
    minRegional: 25,
    incGlobalDz: 5,
    outputWeight: 5.0,
    readWeight: 0.1,
    writeWeight: 1.25,
    ptuBreakpoints: true,
  },
  {
    id: 'gpt-6-sol',
    label: 'gpt-6-sol (2026-09-22)',
    regime: 'gpt6',
    inputTpmPerPtu: 3000,
    minGlobalDz: 15,
    minRegional: 15,
    incGlobalDz: 5,
    outputWeight: 5.0,
    readWeight: 0.1,
    writeWeight: 1.25,
    ptuBreakpoints: true,
  },
  {
    id: 'gpt-6-luna',
    label: 'gpt-6-luna (2026-09-22)',
    regime: 'gpt6',
    inputTpmPerPtu: 59400,
    minGlobalDz: 15,
    minRegional: 15,
    incGlobalDz: 5,
    outputWeight: 5.0,
    readWeight: 0.1,
    writeWeight: 1.25,
    ptuBreakpoints: true,
  },
  {
    id: 'gpt-6.1-sol',
    label: 'gpt-6.1-sol (2026-09-29)',
    regime: 'gpt6',
    inputTpmPerPtu: 3000,
    minGlobalDz: 15,
    minRegional: 25,
    incGlobalDz: 5,
    outputWeight: 5.0,
    readWeight: 0.05,
    writeWeight: 1.25,
    ptuBreakpoints: true,
  },
]

const selectedId = ref('gpt-5.6-terra')
const peakRpm = ref<number | string>(100)
const avgInput = ref<number | string>(10000)
const avgOutput = ref<number | string>(500)
const cacheHitPct = ref<number | string>(80)
const rwRatio = ref<number | string>(10)
const showSeasonal = ref(true)
const surgeMultiplier = ref<number | string>(4)
const surgeMonths = ref<number | string>(2)
const activePreset = ref('doc-review')
const copiedSizing = ref(false)
const copiedLink = ref(false)

interface Preset {
  id: string
  label: string
  model: string
  rpm: number
  input: number
  output: number
  hitPct: number
  rw: number
  surgeMult: number
  surgeMo: number
}

const PRESETS: Preset[] = [
  {
    id: 'doc-review',
    label: 'Document Review Agent (Default)',
    model: 'gpt-5.6-terra',
    rpm: 100,
    input: 10000,
    output: 500,
    hitPct: 80,
    rw: 12,
    surgeMult: 4,
    surgeMo: 2,
  },
  {
    id: 'router',
    label: 'High-RPM Guardrail Router',
    model: 'gpt-5.6-luna',
    rpm: 240,
    input: 2400,
    output: 120,
    hitPct: 85,
    rw: 25,
    surgeMult: 2.5,
    surgeMo: 2,
  },
  {
    id: 'copilot',
    label: 'Multi-Turn Enterprise Copilot',
    model: 'gpt-6-sol',
    rpm: 60,
    input: 8000,
    output: 650,
    hitPct: 75,
    rw: 10,
    surgeMult: 3,
    surgeMo: 2,
  },
  {
    id: 'compliance',
    label: 'GPT-6.1 Regulated Scorer',
    model: 'gpt-6.1-sol',
    rpm: 120,
    input: 12000,
    output: 450,
    hitPct: 82,
    rw: 15,
    surgeMult: 4,
    surgeMo: 2,
  },
]

function applyPreset(p: Preset) {
  activePreset.value = p.id
  selectedId.value = p.model
  peakRpm.value = p.rpm
  avgInput.value = p.input
  avgOutput.value = p.output
  cacheHitPct.value = p.hitPct
  rwRatio.value = p.rw
  surgeMultiplier.value = p.surgeMult
  surgeMonths.value = p.surgeMo
}

const spec = computed(() => MODELS.find(m => m.id === selectedId.value))

const validatedInputs = computed(() => {
  const errors: Record<string, string> = {}
  const model = spec.value
  if (!model) {
    errors.selectedId = 'Target Foundry Model: select a supported model before estimating PTU capacity.'
    return { errors, values: null }
  }
  function check(key: string, label: string, value: number | string, min: number, max = Infinity) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
      errors[key] = `${label}: enter a finite number ${max === Infinity ? `at least ${min}` : `from ${min} to ${max}`}.`
      return null
    }
    return value
  }
  const rpm = check('peakRpm', 'Steady Peak RPM', peakRpm.value, 1)
  const input = check('avgInput', 'Avg Input Tokens / Call (short-context estimator)', avgInput.value, 100, 272000)
  const output = check('avgOutput', 'Avg Output Tokens / Call', avgOutput.value, 10)
  const hitPct = check('cacheHitPct', 'Cached Input Share (%)', cacheHitPct.value, 0, 98)
  const rw = model.regime === 'gpt6'
    ? check('rwRatio', 'Steady-State Read/Write Ratio', rwRatio.value, 1, 100)
    : 1
  const mult = showSeasonal.value
    ? check('surgeMultiplier', 'Seasonal Cliff Surge', surgeMultiplier.value, 1, 10)
    : 1
  const months = showSeasonal.value
    ? check('surgeMonths', 'Peak Surge Window (Months / Yr)', surgeMonths.value, 1, 6)
    : 1
  if (rpm === null || input === null || output === null || hitPct === null ||
      rw === null || mult === null || months === null) {
    return { errors, values: null }
  }
  if (input < 1024 && hitPct > 0) {
    errors.cacheHitPct = 'Cached Input Share: use 0% below 1,024 modeled input tokens; prompt caching requires at least 1,024 tokens with an identical prefix.'
    errors.avgInput = 'Avg Input Tokens: model at least 1,024 tokens before assuming positive cache savings. Size mixed-length traffic as separate eligible and ineligible cohorts.'
    return { errors, values: null }
  }
  const arithmeticBudget = rpm * (input * 1.25 + output * 6) * mult * 12
  if (!Number.isFinite(arithmeticBudget) || arithmeticBudget > Number.MAX_SAFE_INTEGER) {
    errors.peakRpm = 'Traffic and token volumes exceed safe integer precision for workload and annual surge arithmetic; reduce RPM, output tokens, or surge.'
    errors.avgOutput = errors.peakRpm
    return { errors, values: null }
  }
  return { errors, values: { rpm, input, output, hitPct, rw, mult, months } }
})
const inputErrors = computed(() => validatedInputs.value.errors)

function roundToDeployable(raw: number, minPtu: number, inc: number): number {
  if (raw <= minPtu) return minPtu
  return Math.ceil(raw / inc) * inc
}

const calc = computed(() => {
  const values = validatedInputs.value.values
  const m = spec.value
  if (!values || !m) return null
  const inputTpm = values.rpm * values.input
  const outputTpm = values.rpm * values.output
  const rawHitRate = values.hitPct / 100
  const k = values.rw
  const maxSteadyHitRate = m.regime === 'gpt6' ? k / (k + 1) : 1
  const effectiveHitRate = Math.min(rawHitRate, maxSteadyHitRate)
  const isCapped = m.regime === 'gpt6' && rawHitRate > maxSteadyHitRate + 1e-6

  let normCached = 0
  let normUncached = 0
  if (m.regime === 'pre6') {
    normCached = inputTpm * (1 - effectiveHitRate) + m.outputWeight * outputTpm
    normUncached = inputTpm + m.outputWeight * outputTpm
  } else {
    const cachedTok = inputTpm * effectiveHitRate
    const writeTok = cachedTok / k
    const ordinaryInput = Math.max(0, inputTpm - cachedTok - writeTok)
    normCached =
      ordinaryInput * 1.0 +
      cachedTok * m.readWeight +
      writeTok * m.writeWeight +
      outputTpm * m.outputWeight
    normUncached = inputTpm * 1.0 + outputTpm * m.outputWeight
  }

  const rawCached = normCached / m.inputTpmPerPtu
  const rawUncached = normUncached / m.inputTpmPerPtu
  const depCached = roundToDeployable(rawCached, m.minGlobalDz, m.incGlobalDz)
  const depUncached = roundToDeployable(rawUncached, m.minGlobalDz, m.incGlobalDz)
  const spike = depCached > 0 ? depUncached / depCached : 1
  const savedPtu = Math.max(0, depUncached - depCached)
  const cachedBarPct = depUncached > 0 ? Math.max(8, Math.round((depCached / depUncached) * 100)) : 100
  const shards = Math.max(1, Math.ceil(values.rpm / 12))

  // Seasonal surge / filing-cliff hybrid PTU-Months comparison
  const mult = values.mult
  const mo = values.months
  const peakAllYearPtu = roundToDeployable(rawCached * mult, m.minGlobalDz, m.incGlobalDz)
  const annualAllPeakPtuMonths = peakAllYearPtu * 12
  // Hybrid: steady PTU all 12 months + burst PAYG equivalent (~0.35x annualized PTU-month equivalent during active burst windows)
  const hybridEquivPtuMonths = Math.round(depCached * 12 + (peakAllYearPtu - depCached) * mo * 0.55)
  const seasonalSavingsPct =
    annualAllPeakPtuMonths > 0
      ? Math.max(0, Math.round(((annualAllPeakPtuMonths - hybridEquivPtuMonths) / annualAllPeakPtuMonths) * 100))
      : 0

  return {
    effectiveHitPct: Math.round(effectiveHitRate * 1000) / 10,
    isCapped,
    normCached: Math.round(normCached),
    normUncached: Math.round(normUncached),
    rawCached: rawCached.toFixed(1),
    rawUncached: rawUncached.toFixed(1),
    depCached,
    depUncached,
    savedPtu,
    cachedBarPct,
    spike: spike.toFixed(2),
    shards,
    peakAllYearPtu,
    annualAllPeakPtuMonths,
    hybridEquivPtuMonths,
    seasonalSavingsPct,
  }
})

async function copyEstimate() {
  const estimate = calc.value
  const values = validatedInputs.value.values
  const m = spec.value
  if (!estimate || !values || !m) return
  const text = [
    `### PTU, Cache-Shard & Spillover Estimate (${m.label})`,
    `- **Traffic Profile:** ${values.rpm} Peak RPM · ${values.input.toLocaleString()} Input Tok · ${values.output.toLocaleString()} Output Tok`,
    `- **Tuned PTU Allocation (${estimate.effectiveHitPct}% Cache Hit):** **${estimate.depCached} PTUs** (${estimate.normCached.toLocaleString()} Norm TPM)`,
    `- **Un-Tuned 0%-Hit Exposure:** ${estimate.depUncached} PTUs (${estimate.spike}× spike · saves ${estimate.savedPtu} PTUs)`,
    `- **Recommended Key Shards (>15 RPM Rule):** \`${estimate.shards}\` shard(s) (\`shard-0..${estimate.shards - 1}\`)`,
    `- **Seasonal Spillover Model (${values.mult}× surge for ${values.months} mo/yr):** Base ${estimate.depCached} PTUs + APIM PAYG overflow vs. ${estimate.peakAllYearPtu} PTUs year-round (~${estimate.seasonalSavingsPct}% annual capacity TCO saved)`,
  ].join('\n')
  try {
    await navigator.clipboard.writeText(text)
    copiedSizing.value = true
    setTimeout(() => {
      copiedSizing.value = false
    }, 2200)
  } catch {}
}

function buildShareUrl(): string {
  if (typeof window === 'undefined' || !window.location) return ''
  const values = validatedInputs.value.values
  const m = spec.value
  if (!values || !m) return ''
  const params = new URLSearchParams()
  params.set('model', m.id)
  params.set('rpm', String(values.rpm))
  params.set('in', String(values.input))
  params.set('out', String(values.output))
  params.set('hit', String(values.hitPct))
  if (m.regime === 'gpt6') {
    params.set('rw', String(values.rw))
  }
  if (showSeasonal.value) {
    params.set('surge', String(values.mult))
    params.set('months', String(values.months))
  }
  const hash = window.location.hash || (window.location.pathname.includes('/studio') ? '#ptu' : '')
  return `${window.location.origin}${window.location.pathname}?${params.toString()}${hash}`
}

async function copyShareLink() {
  if (!calc.value) return
  const url = buildShareUrl()
  if (!url) return
  try {
    window.history?.replaceState?.(null, '', url)
  } catch {}
  try {
    await navigator.clipboard.writeText(url)
    copiedLink.value = true
    setTimeout(() => {
      copiedLink.value = false
    }, 2200)
  } catch {}
}

onMounted(() => {
  if (typeof window === 'undefined' || !window.location?.search) return
  const params = new URLSearchParams(window.location.search)
  let hydrated = false
  const model = params.get('model')
  if (model && MODELS.some(m => m.id === model)) {
    selectedId.value = model
    hydrated = true
  }
  const parseNum = (key: string, min: number, max: number): number | null => {
    const raw = params.get(key)
    if (raw === null || raw.trim() === '') return null
    const val = Number(raw)
    return Number.isFinite(val) && val >= min && val <= max ? val : null
  }
  const rpm = parseNum('rpm', 1, 100000)
  if (rpm !== null) { peakRpm.value = rpm; hydrated = true }
  const inputTok = parseNum('in', 100, 272000)
  if (inputTok !== null) { avgInput.value = inputTok; hydrated = true }
  const outputTok = parseNum('out', 10, 100000)
  if (outputTok !== null) { avgOutput.value = outputTok; hydrated = true }
  const hit = parseNum('hit', 0, 98)
  if (hit !== null) { cacheHitPct.value = hit; hydrated = true }
  const rw = parseNum('rw', 1, 100)
  if (rw !== null) { rwRatio.value = rw; hydrated = true }
  const surge = parseNum('surge', 1, 10)
  if (surge !== null) { surgeMultiplier.value = surge; hydrated = true }
  const months = parseNum('months', 1, 6)
  if (months !== null) { surgeMonths.value = months; hydrated = true }
  if (hydrated) activePreset.value = 'custom'
})
</script>

<template>
  <div class="ptu-calc">
    <div class="ptu-header">
      <div>
        <span class="ptu-kicker">INTERACTIVE SIZING WORKBENCH &middot; TWO-REGIME PTU &amp; SPILLOVER</span>
        <strong class="ptu-title">Two-Regime PTU, Cache-Shard &amp; Seasonal Spillover Simulator</strong>
      </div>
      <div class="ptu-header-right">
        <span class="ev-badge ev-m">[M] Learn Formulas</span>
        <button type="button" class="ptu-share-btn no-print" :disabled="!calc" @click="copyShareLink">
          {{ copiedLink ? '✓ Copied Link' : 'Share Scenario URL' }}
        </button>
        <button type="button" class="ptu-copy-btn no-print" :disabled="!calc" @click="copyEstimate">
          {{ copiedSizing ? '✓ Copied Estimate' : 'Copy Markdown Estimate' }}
        </button>
      </div>
    </div>

    <div class="ptu-presets no-print" role="group" aria-label="Workload scenario presets">
      <span class="ptu-preset-lbl">Presets:</span>
      <button
        v-for="p in PRESETS"
        :key="p.id"
        type="button"
        :class="['ptu-preset-chip', { 'is-active': activePreset === p.id }]"
        @click="applyPreset(p)"
      >
        {{ p.label }}
      </button>
    </div>

    <div class="ptu-inputs" @input="activePreset = 'custom'">
      <label>
        <span>Target Foundry Model</span>
        <select v-model="selectedId" :aria-invalid="Boolean(inputErrors.selectedId)" :aria-describedby="inputErrors.selectedId ? 'ptu-input-errors' : undefined">
          <option v-for="m in MODELS" :key="m.id" :value="m.id">{{ m.label }}</option>
        </select>
      </label>
      <label>
        <span>Steady Peak RPM (per family)</span>
        <input v-model.number="peakRpm" type="number" min="1" step="10" :aria-invalid="Boolean(inputErrors.peakRpm)" :aria-describedby="inputErrors.peakRpm ? 'ptu-input-errors' : undefined" />
      </label>
      <label>
        <span>Avg Input Tokens / Call (&le;272K)</span>
        <input v-model.number="avgInput" type="number" min="100" max="272000" step="500" :aria-invalid="Boolean(inputErrors.avgInput)" :aria-describedby="inputErrors.avgInput ? 'ptu-input-errors' : undefined" />
      </label>
      <label>
        <span>Avg Output Tokens / Call</span>
        <input v-model.number="avgOutput" type="number" min="10" step="50" :aria-invalid="Boolean(inputErrors.avgOutput)" :aria-describedby="inputErrors.avgOutput ? 'ptu-input-errors' : undefined" />
      </label>
      <label>
        <span>Cached Input Share (%)</span>
        <input v-model.number="cacheHitPct" type="number" min="0" max="98" step="5" :aria-invalid="Boolean(inputErrors.cacheHitPct)" :aria-describedby="inputErrors.cacheHitPct ? 'ptu-input-errors' : undefined" />
      </label>
      <label v-if="spec?.regime === 'gpt6'">
        <span>Steady-State Read/Write Ratio (k:1)</span>
        <input v-model.number="rwRatio" type="number" min="1" max="100" step="1" :aria-invalid="Boolean(inputErrors.rwRatio)" :aria-describedby="inputErrors.rwRatio ? 'ptu-input-errors' : undefined" />
      </label>
      <label v-if="showSeasonal">
        <span>Seasonal Cliff Surge (&times; Steady)</span>
        <input v-model.number="surgeMultiplier" type="number" min="1" max="10" step="0.5" :aria-invalid="Boolean(inputErrors.surgeMultiplier)" :aria-describedby="inputErrors.surgeMultiplier ? 'ptu-input-errors' : undefined" />
      </label>
      <label v-if="showSeasonal">
        <span>Peak Surge Window (Months / Yr)</span>
        <input v-model.number="surgeMonths" type="number" min="1" max="6" step="1" :aria-invalid="Boolean(inputErrors.surgeMonths)" :aria-describedby="inputErrors.surgeMonths ? 'ptu-input-errors' : undefined" />
      </label>
    </div>

    <div v-if="!calc" id="ptu-input-errors" class="ptu-input-errors" role="alert">
      <strong>Estimate unavailable. Correct the input values before calculating or exporting.</strong>
      <ul>
        <li v-for="(message, key) in inputErrors" :key="key">{{ message }}</li>
      </ul>
    </div>

    <div v-if="calc && spec" class="ptu-results">
      <div class="ptu-card highlight">
        <span class="k">Tuned Baseline ({{ calc.effectiveHitPct }}% Hit<template v-if="calc.isCapped"> · R/W Capped</template>)</span>
        <div class="v">{{ calc.depCached }} PTUs</div>
        <span class="sub">{{ calc.rawCached }} raw &rarr; {{ spec.incGlobalDz }}-PTU step ({{ calc.normCached.toLocaleString() }} Norm TPM)</span>
      </div>
      <div class="ptu-card warn">
        <span class="k">Un-Tuned 0%-Hit Exposure</span>
        <div class="v">{{ calc.depUncached }} PTUs ({{ calc.spike }}&times;)</div>
        <span class="sub">Saves {{ calc.savedPtu }} PTUs ({{ calc.normUncached.toLocaleString() }} Norm TPM)</span>
      </div>
      <div class="ptu-card">
        <span class="k">Key Shards (&gt;15 RPM Rule)</span>
        <div class="v">{{ calc.shards }} shard(s)</div>
        <span class="sub"><code>shard-0..{{ calc.shards - 1 }}</code> (&lceil;RPM &divide; 12&rceil;)</span>
      </div>
      <div v-if="showSeasonal" class="ptu-card teal">
        <span class="k">Hybrid PTU + APIM Spillover Savings</span>
        <div class="v">~{{ calc.seasonalSavingsPct }}% TCO</div>
        <span class="sub">{{ calc.depCached }} base PTUs + PAYG burst vs. {{ calc.peakAllYearPtu }} PTUs all year</span>
      </div>
    </div>

    <div v-if="calc" class="ptu-bars">
      <div class="ptu-bar-row">
        <div class="ptu-bar-meta">
          <span><strong>Tuned Prefix Architecture</strong> ({{ calc.effectiveHitPct }}% cached share)</span>
          <strong class="ptu-bar-ok">{{ calc.depCached }} PTUs</strong>
        </div>
        <div class="ptu-bar-track">
          <div class="ptu-bar-fill fill-ok" :style="{ width: `${calc.cachedBarPct}%` }"></div>
        </div>
      </div>
      <div class="ptu-bar-row">
        <div class="ptu-bar-meta">
          <span><strong>Un-Tuned Migration</strong> (0% cache hits — {{ calc.spike }}&times; capacity spike)</span>
          <strong class="ptu-bar-warn">{{ calc.depUncached }} PTUs</strong>
        </div>
        <div class="ptu-bar-track">
          <div class="ptu-bar-fill fill-warn" style="width: 100%"></div>
        </div>
      </div>
    </div>

    <p v-if="spec" class="ptu-note">
      <strong>SKU Breakpoint Rule:</strong>
      <span v-if="spec.ptuBreakpoints">
        <code>{{ spec.id }}</code> supports <strong>explicit breakpoints on PTU-M</strong>; cached reads weigh <code>{{ spec.readWeight }}x</code> and writes <code>{{ spec.writeWeight }}x</code>.
      </span>
      <span v-else>
        <code>{{ spec.id }}</code> on <strong>PTU-M does NOT support explicit breakpoints</strong> (strip <code>prompt_cache_breakpoint</code> in APIM on the PTU leg; preserve Pos 1–6 ordering + sharded <code>prompt_cache_key</code>). Cached tokens deduct <strong>100%</strong> from PTU draw.
      </span>
    </p>

    <div class="ptu-star-bar no-print">
      <span>Saved you sizing time or prevented a PTU surprise? Bookmark updates &amp; share with your team:</span>
      <a
        class="ptu-star-link"
        href="https://github.com/jluocsa/enterprise-azure-ai-hub"
        target="_blank"
        rel="noopener"
      >
        ★ Star on GitHub &nearr;
      </a>
    </div>
  </div>
</template>

<style scoped>
.ptu-calc {
  margin: 20px 0;
  padding: 20px 22px;
  border: 1px solid var(--ms-border-subtle);
  border-top: 3px solid var(--vp-c-brand-1);
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
  box-shadow: var(--ms-shadow-sm);
}
.ptu-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--ms-border-subtle);
}
.ptu-kicker {
  display: block;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.075em;
  color: var(--vp-c-brand-1);
  margin-bottom: 2px;
}
.ptu-title {
  display: block;
  font-size: 0.98rem;
  color: var(--vp-c-text-1);
}
.ptu-header-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.ptu-share-btn,
.ptu-copy-btn {
  padding: 5px 12px;
  border-radius: 6px;
  border: 1px solid var(--vp-c-brand-1);
  background: var(--ms-surface-card);
  color: var(--vp-c-brand-1);
  font-size: 0.77rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}
.ptu-share-btn:hover:not(:disabled),
.ptu-copy-btn:hover:not(:disabled) {
  background: var(--vp-c-brand-1);
  color: #fff;
}
.ptu-share-btn:disabled,
.ptu-copy-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.ptu-star-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed var(--ms-border-subtle);
  font-size: 0.78rem;
  color: var(--vp-c-text-2);
}
.ptu-star-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid rgba(217, 119, 6, 0.45);
  background: rgba(217, 119, 6, 0.08);
  color: #b45309 !important;
  font-size: 0.76rem;
  font-weight: 700;
  text-decoration: none !important;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.ptu-star-link:hover {
  background: rgba(217, 119, 6, 0.16);
  border-color: #d97706;
}
:global(.dark) .ptu-star-link {
  border-color: rgba(251, 191, 36, 0.42);
  background: rgba(251, 191, 36, 0.12);
  color: #fcd34d !important;
}
.ptu-input-errors {
  margin-bottom: 16px;
  color: var(--vp-c-text-1);
  border-left: 3px solid #d97706;
  padding: 10px 14px;
  background: var(--ms-surface-card);
  font-size: 0.8rem;
}
.ptu-presets {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 16px;
}
.ptu-preset-lbl {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--vp-c-text-2);
  margin-right: 4px;
}
.ptu-preset-chip {
  padding: 4px 11px;
  border-radius: 999px;
  border: 1px solid var(--ms-border-subtle);
  background: var(--ms-surface-card);
  color: var(--vp-c-text-2);
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.14s ease;
}
.ptu-preset-chip:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}
.ptu-preset-chip.is-active {
  background: #0078d4;
  border-color: #0078d4;
  color: #fff;
}
.ptu-inputs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
  gap: 12px 14px;
  margin-bottom: 16px;
}
.ptu-inputs label {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 0.77rem;
  font-weight: 600;
  color: var(--vp-c-text-2);
}
.ptu-inputs input,
.ptu-inputs select {
  padding: 7.5px 10px;
  border: 1px solid var(--ms-border-subtle);
  border-radius: 6px;
  background: var(--ms-surface-card);
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-base);
  font-size: 0.85rem;
}
.ptu-inputs input:focus,
.ptu-inputs select:focus {
  outline: none;
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 2px var(--vp-c-brand-soft);
}
.ptu-results {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
}
.ptu-card {
  padding: 13px 15px;
  border-radius: 8px;
  border: 1px solid var(--ms-border-subtle);
  border-top: 3px solid #64748b;
  background: var(--ms-surface-card);
}
.ptu-card.highlight {
  border-top-color: var(--vp-c-brand-1);
}
.ptu-card.warn {
  border-top-color: #d97706;
}
.ptu-card.teal {
  border-top-color: var(--ms-accent-teal);
}
.ptu-card .k {
  display: block;
  font-size: 0.7rem;
  font-weight: 650;
  text-transform: uppercase;
  letter-spacing: 0.035em;
  color: var(--vp-c-text-2);
}
.ptu-card .v {
  font-size: 1.35rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin: 4px 0 3px;
  color: var(--vp-c-text-1);
}
.ptu-card .sub {
  font-size: 0.74rem;
  color: var(--vp-c-text-2);
}
.ptu-bars {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 14px;
  padding: 13px 15px;
  border-radius: 8px;
  border: 1px solid var(--ms-border-subtle);
  background: var(--ms-surface-card);
}
.ptu-bar-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.78rem;
  color: var(--vp-c-text-2);
  margin-bottom: 5px;
}
.ptu-bar-ok {
  color: #0f766e;
}
.dark .ptu-bar-ok {
  color: #5eead4;
}
.ptu-bar-warn {
  color: #b45309;
}
.dark .ptu-bar-warn {
  color: #fbbf24;
}
.ptu-bar-track {
  width: 100%;
  height: 9px;
  border-radius: 999px;
  background: var(--vp-c-bg-soft);
  overflow: hidden;
}
.ptu-bar-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.25s ease;
}
.ptu-bar-fill.fill-ok {
  background: linear-gradient(90deg, #0078d4 0%, #0f766e 100%);
}
.ptu-bar-fill.fill-warn {
  background: linear-gradient(90deg, #d97706 0%, #dc2626 100%);
}
.ptu-note {
  margin: 12px 0 0;
  font-size: 0.8rem;
  color: var(--vp-c-text-2);
}
</style>
