#!/usr/bin/env python3
"""
Studio Audio, Timeline & WebVTT Generator for Enterprise AI Frontier Studio — Flagship Foundry Hub Intro Video.

Synthesizes neural voiceover stems via edge-tts, captures exact word-boundary
timestamps, mixes a custom 48 kHz stereo ambient keynote score with lookahead
sidechain ducking and scene transition chimes, and writes:
  - cache/video-build/master_audio.wav
  - cache/video-build/timeline.json
  - docs/public/video/enterprise-azure-ai-hub-csa-forum-intro.vtt
"""

from __future__ import annotations

import asyncio
import json
import math
import os
import re
import shutil
import subprocess
import sys
import wave
from pathlib import Path

import edge_tts
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
BUILD_DIR = ROOT / "cache" / "video-build"
PUBLIC_VIDEO_DIR = ROOT / "docs" / "public" / "video"

SAMPLE_RATE = 48_000
VOICE_NAME = os.environ.get("INTRO_VIDEO_VOICE", "en-US-BrianMultilingualNeural")
VOICE_RATE = "+0%"
VOICE_PITCH = "+0Hz"

# Clean broadcast studio vocal chain (warmth + mud cut + presence + gentle optical-style compression; zero comb-filtering echo)
STUDIO_VOCAL_CHAIN = (
    "highpass=f=80,"
    "equalizer=f=135:t=q:w=1.15:g=2.8,"
    "equalizer=f=310:t=q:w=1.50:g=-2.6,"
    "equalizer=f=3350:t=q:w=1.20:g=2.6,"
    "equalizer=f=8200:t=q:w=0.95:g=2.0,"
    "acompressor=threshold=-20dB:ratio=2.8:attack=10:release=160:makeup=3.4dB"
)

SCENES = [
    {
        "id": "01-production-cliff",
        "chapter": "01 · The Production Cliff",
        "shortLabel": "01 · Production Cliff",
        "kicker": "CSA FORUM BRIEFING · THE FULL-STACK BOTTLENECK",
        "title": "Prototypes Are Easy. Production Cutover Is Where Enterprise AI Stalls.",
        "narration": (
            "In enterprise AI, building a prototype is easy—surviving production cutover is where architectures stall. "
            "Migrating stateless workloads from GPT-4.x and o3-mini onto GPT-5.6, GPT-6, and GPT-6.1 "
            "exposes four coupled failure modes: "
            "silent prefix misses triggering a two-point-five-six-times PTU spike, "
            "HTTP 429 gateway storms and buffered SSE stalls, "
            "cold-cache regional failover surges, "
            "and shared-process agent tools with flaky CI evals."
        ),
    },
    {
        "id": "02-hub-overview",
        "chapter": "02 · Enterprise AI Frontier Studio v2.0",
        "shortLabel": "02 · Flagship Foundry Hub",
        "kicker": "MICROSOFT FOUNDRY & AZURE AI · FLAGSHIP FOUNDRY HUB",
        "title": "Enterprise AI Frontier Studio — Flagship Foundry Hub",
        "narration": (
            "Welcome to the Enterprise AI Frontier Studio — Flagship Foundry Hub, version two-point-zero. "
            "Across the Home Overview, Architecture Catalog, and fifty-two verified subpages, "
            "this governed workbench unites five live Customer-Zero playbooks spanning thirty-nine chapters, "
            "a Regulated Multi-Engagement Profile, a six-tool Decision Studio, "
            "two printable white papers, seven MIT kits, and sixty-four cutover controls."
        ),
    },
    {
        "id": "03-playbook-01-caching-ptu",
        "chapter": "03 · Playbook 01 & Regulated Profile",
        "shortLabel": "03 · PB01 Caching & PTU",
        "kicker": "PLAYBOOK 01 · 15 CHAPTERS + REGULATED ETHICAL-WALL PROFILE",
        "title": "Prompt Caching, Prefix Taxonomy & Two-Regime PTU Economics",
        "narration": (
            "Playbook Zero-One spans fifteen chapters—covering Model Two hydration tax, exact one-thousand-twenty-four-token wire matching, "
            "node archetypes, one-to-one break-even math, the six-position Scope-by-Volatility stack, "
            "six anti-patterns, and key sharding above fifteen RPM. "
            "Two-regime sizing contrasts GPT-5.6 zero-weight cached PTU reads against GPT-6 and 6.1 normalized weights, "
            "backed by seven-layer DeepEval and KQL gates. "
            "Paired with Posture A ethical walls and workpaper lineage, "
            "teams save seventy-one percent on seasonal filing cliffs."
        ),
    },
    {
        "id": "04-playbook-02-apim-gateway",
        "chapter": "04 · Playbook 02: APIM AI Gateway",
        "shortLabel": "04 · PB02 APIM Gateway",
        "kicker": "PLAYBOOK 02 · 6 CHAPTERS · MULTI-BACKEND GATEWAY & FINOPS",
        "title": "Multi-Backend Microsoft Foundry APIM AI Gateway & Token Governance",
        "narration": (
            "Playbook Zero-Two's six subpages centralize traffic behind a Multi-Backend Foundry APIM AI Gateway. "
            "They map gateway topologies, size APIM v2 scale units for four-hundred-thousand-token payloads and unbuffered SSE, "
            "and wire Managed Identity RBAC with Retry-After circuit breakers "
            "plus body-safe routing that snapshots and restores JSON around GPT-5.6 breakpoint stripping. "
            "Out-of-band cost-center FinOps metrics, TPM ceilings, and four-step 429 chaos drills enforce G1-to-G12."
        ),
    },
    {
        "id": "05-playbook-03-multi-region-bcp",
        "chapter": "05 · Playbook 03: Multi-Region BCP",
        "shortLabel": "05 · PB03 Regional BCP",
        "kicker": "PLAYBOOK 03 · 6 CHAPTERS · RESIDENCY & STAMP CONTINUITY",
        "title": "Multi-Region Foundry BCP, Data Residency & Cold-Cache Failover",
        "narration": (
            "Playbook Zero-Three's six subpages engineer continuity at the full AI Stamp level. "
            "They enforce Residency Symmetry across Global, Data Zone, and Regional SKUs, "
            "and size secondary pay-as-you-go buffers to absorb the two-point-five-six-times fifteen-minute cold-cache surge "
            "without doubling idle PTUs. "
            "RA-GZRS ADLS storage feeds dual Azure AI Search stamps alongside multi-region Cosmos DB threads, "
            "verified by quarterly Game-Day drills, sub-fifteen-second RTO, and B1-to-B12 gates."
        ),
    },
    {
        "id": "06-playbook-04-agentic-rag-evals",
        "chapter": "06 · Playbook 04: Sandboxed Agentic RAG",
        "shortLabel": "06 · PB04 Agentic RAG",
        "kicker": "PLAYBOOK 04 · 6 CHAPTERS · MICROVM SANDBOXES & 7-LAYER EVALS",
        "title": "3-Tier Sandboxed Agentic Harness, Foundry IQ & Deterministic Evals",
        "narration": (
            "Playbook Zero-Four's six subpages industrialize agents across a three-tier sandboxed runtime. "
            "A stateless SDK-free orchestrator proxies typed AG-UI streams from one Git-SHA microVM per session "
            "in ACA Dynamic Sessions, while Content Understanding converts binary PDFs into faithful Markdown. "
            "Foundry IQ MCP enforces Entra ACL trimming at Position Six, "
            "while deterministic ARG contracts block PR regressions and W3C traceparent spans verify A1-to-A12."
        ),
    },
    {
        "id": "07-playbook-05-data-strategy",
        "chapter": "07 · Playbook 05: AI Data Strategy & Fabric IQ",
        "shortLabel": "07 · PB05 Data Strategy",
        "kicker": "PLAYBOOK 05 · 6 CHAPTERS · FABRIC IQ, PURVIEW DSPM & COSMOS HYBRID",
        "title": "AI Data Strategy: Fabric OneLake, Purview DSPM & Cosmos DiskANN",
        "narration": (
            "Playbook Zero-Five's six subpages unify the enterprise AI data plane across three governed Azure stores. "
            "Microsoft Fabric, OneLake zero-copy shortcuts, and Fabric IQ serve certified structured analytics on dedicated interactive F-SKU capacities, "
            "while Azure AI Search indexes unstructured corpora and Cosmos DB pairs DiskANN vectors with BM25 RRF hybrid search inside tenant-scoped partitions. "
            "Microsoft Purview DSPM for AI enforces sensitivity-label inheritance, sub-five-minute regulated ACL tombstoning, "
            "anti-poisoning scans, and D1-to-D12 release gates."
        ),
    },
    {
        "id": "08-decision-studio",
        "chapter": "08 · 6-Tool Architecture Decision Studio",
        "shortLabel": "08 · Decision Studio",
        "kicker": "BROWSER-NATIVE WORKBENCH · 6 LIVE CALCULATORS · ZERO TELEMETRY",
        "title": "Interactive PTU, APIM, BCP, Sandbox, Data Strategy & Triage Studio",
        "narration": (
            "At slash-studio, the Architecture Decision Studio hosts six deep-linked, client-side calculators "
            "with zero external telemetry and automated keyboard and range tests: "
            "the two-regime PTU and spillover TCO simulator; "
            "the SKU-aware APIM XML policy builder; "
            "the multi-region cold-cache surge advisor; "
            "the ACA microVM and contract builder; "
            "the AI Data Strategy advisor for Fabric IQ, Purview DSPM, and Cosmos hybrid sizing; "
            "and the thirty-minute nine-boundary intake triage."
        ),
    },
    {
        "id": "09-papers-kits-checklists",
        "chapter": "09 · White Papers, 7 MIT Kits & 64 Checklists",
        "shortLabel": "09 · Papers & MIT Kits",
        "kicker": "PRINTABLE BLUEPRINTS, ZERO-DEP MIT CODE & COMPANION REPOS",
        "title": "Executive White Papers, 7 MIT Engineering Kits & 64 PR Gates",
        "narration": (
            "Across the five Papers and Kits subpages, every track ships runnable deliverables: "
            "two print-ready PDF white papers—the Full-Stack Blueprint and the GPT-5.6 Caching Paper—plus "
            "seven zero-dependency MIT kits: the PCR Python AST linter, agent trace, BCP snapshot, and data-readiness-gate CLIs, "
            "APIM spillover XML, and three Application Insights KQL workbooks, "
            "paired with sixty-four PR checklists and four companion harnesses including microsoft-slash-waza."
        ),
    },
    {
        "id": "10-factory-delivery-autonomy",
        "chapter": "10 · 5-Stage Factory, 3-Wk Scope & Autonomous Loop",
        "shortLabel": "10 · Factory & Auto-Loop",
        "kicker": "GOVERNED OPERATING MODEL, 3-WEEK SPRINT & 24/7 DUAL-AGENT LOOP",
        "title": "5-Stage Factory, 3-Week Delivery & Continuous Self-Recursive Loop",
        "narration": (
            "The three Operating Model subpages govern how field wins scale: a five-stage Customer-Zero factory "
            "with automated sanitization, four-tier Microsoft Learn evidence tags, tri-path IP routing, "
            "and a bounded three-week delivery sprint across four workstreams. "
            "Meanwhile, a built-in twenty-four-seven dual-agent loop pairs an isolated worktree improver agent "
            "with an independent ARB reviewer agent to continuously harden tests, kits, and GitHub Pages."
        ),
    },
    {
        "id": "11-call-to-action",
        "chapter": "11 · CSA Forum Call to Action",
        "shortLabel": "11 · Call to Action",
        "kicker": "SCALE FULL-STACK INDUSTRIALIZED LEVERAGE",
        "title": "Solve Once. Govern Cleanly. Scale Everywhere.",
        "narration": (
            "Put all fifty-two subpages to work on your next Foundry architecture review: "
            "simulate sizing, gateway policies, and data strategy in the Decision Studio, "
            "wire the seven MIT kits and sixty-four checklists into CI, "
            "and bring your toughest Customer-Zero breakthrough into the factory—"
            "so every team can solve once, govern cleanly, and scale everywhere."
        ),
    },
]

CAPTION_REPLACEMENTS = [
    (r"\bfifty-two verified subpages\b", "52 verified subpages"),
    (r"\bfifty-two subpages\b", "52 subpages"),
    (r"\bthirty-nine chapters\b", "39 chapters"),
    (r"\bsixty-four\b", "64"),
    (r"\bsix-tool\b", "6-tool"),
    (r"\bnine-boundary\b", "9-boundary"),
    (r"\bseven MIT kits\b", "7 MIT kits"),
    (r"\bseven zero-dependency MIT kits\b", "7 zero-dependency MIT kits"),
    (r"\bsub-five-minute\b", "<5-minute"),
    (r"\bdata-readiness-gate\b", "data_readiness_gate.py"),
    (r"\bPlaybook Zero-Five\b", "Playbook 05"),
    (r"\bforty-five-page\b", "45-page"),
    (r"\bforty-five pages\b", "45 pages"),
    (r"\btwo-point-five-six-times\b", "2.56×"),
    (r"\btwo-point-zero\b", "2.0"),
    (r"\bslash-playbooks\b", "/playbooks/"),
    (r"\bslash-studio\b", "/studio/"),
    (r"\bhash-ptu\b", "#ptu"),
    (r"\bhash-apim\b", "#apim"),
    (r"\bhash-bcp\b", "#bcp"),
    (r"\bhash-agent-eval\b", "#agent-eval"),
    (r"\bhash-triage\b", "#triage"),
    (r"\bmicrosoft-slash-waza\b", "microsoft/waza"),
    (r"\bpcr-lint\b", "pcr_lint.py"),
    (r"\bagent-release-gate\b", "agent_release_gate.py"),
    (r"\bbcp-snapshot-gate\b", "bcp_snapshot_gate.py"),
    (r"\bDeploy-Peak-Norm-TPM\b", "DeployPeakNormTPM"),
    (r"\bprompt-cache-key\b", "prompt_cache_key"),
    (r"\bresponse-format\b", "response_format"),
    (r"\bPCR Zero-Zero-One through Zero-Zero-Six\b", "PCR001–PCR006"),
    (r"\bSubpage Zero-One\b", "Subpage 01"),
    (r"\bSubpage Zero-Two\b", "Subpage 02"),
    (r"\bSubpage Zero-Three\b", "Subpage 03"),
    (r"\bPlaybook Zero-One\b", "Playbook 01"),
    (r"\bPlaybook Zero-Two\b", "Playbook 02"),
    (r"\bPlaybook Zero-Three\b", "Playbook 03"),
    (r"\bPlaybook Zero-Four\b", "Playbook 04"),
    (r"\bModel Two\b", "Model 2"),
    (r"\bone-thousand-twenty-four-token\b", "1,024-token"),
    (r"\bfour-hundred-thousand-token\b", "400K-token"),
    (r"\bone-hundred-ten-PTU\b", "110-PTU"),
    (r"\btwelve thousand\b", "12,000"),
    (r"\bseventy-one percent\b", "71%"),
    (r"\beighty-five percent\b", "85%"),
    (r"\beighty-four percent\b", "84%"),
    (r"\bthirty-five percent\b", "35%"),
    (r"\bone-to-one\b", "1:1"),
    (r"\bten-to-one\b", "10:1"),
    (r"\bfour-times\b", "4×"),
    (r"\bfifteen RPM\b", "15 RPM"),
    (r"\bfifteen-minute\b", "15-minute"),
    (r"\bsub-fifteen-second\b", "<15s"),
    (r"\bfifty-two\b", "52"),
    (r"\bthirty-minute\b", "30-minute"),
    (r"\beight-boundary\b", "8-boundary"),
    (r"\bsix-dimension\b", "6-dimension"),
    (r"\bthree-week\b", "3-week"),
    (r"\bthree-minute\b", "3-minute"),
    (r"\bthree-tier\b", "3-tier"),
    (r"\bfour-tier\b", "4-tier"),
    (r"\bfour-layer\b", "4-layer"),
    (r"\bfour-step\b", "4-step"),
    (r"\bfive-tool\b", "5-tool"),
    (r"\bfive-stage\b", "5-stage"),
    (r"\bseven-layer\b", "7-layer"),
    (r"\bseven-step\b", "7-step"),
    (r"\bsix-position\b", "6-position"),
    (r"\bfifteen-point\b", "15-point"),
    (r"\btwo-pass\b", "2-pass"),
    (r"\btwenty-four-seven\b", "24/7"),
    (r"\bpay-as-you-go\b", "PAYG"),
    (r"\bPosition-Six\b", "Position 6"),
    (r"\bgen-AI\b", "gen_ai.*"),
]


def find_ffmpeg() -> str:
    env_bin = os.environ.get("FFMPEG_PATH")
    if env_bin and Path(env_bin).exists():
        return env_bin
    which_bin = shutil.which("ffmpeg")
    if which_bin:
        return which_bin
    local_app_data = os.environ.get("LOCALAPPDATA", "")
    if local_app_data:
        base = Path(local_app_data)
        candidates = list(base.glob("uv/cache/**/imageio_ffmpeg/binaries/ffmpeg*.exe")) + list(
            base.glob("ms-playwright/ffmpeg-*/ffmpeg*.exe")
        )
        # Prefer full v7+ build from imageio_ffmpeg over minimal browser build
        candidates.sort(key=lambda p: ("imageio_ffmpeg" not in str(p), str(p)))
        if candidates:
            return str(candidates[0])
    raise RuntimeError("FFmpeg executable not found. Set FFMPEG_PATH or install ffmpeg.")


def polish_caption_text(text: str) -> str:
    out = text
    for pat, repl in CAPTION_REPLACEMENTS:
        out = re.sub(pat, repl, out, flags=re.IGNORECASE)
    return out


async def synthesize_stem(scene: dict, mp3_path: Path) -> list[dict]:
    meta_path = mp3_path.with_suffix(".words.json")
    if mp3_path.exists() and mp3_path.stat().st_size > 1024 and meta_path.exists():
        cached = json.loads(meta_path.read_text(encoding="utf-8"))
        if (
            cached.get("narration") == scene["narration"]
            and cached.get("voice") == VOICE_NAME
            and cached.get("rate") == VOICE_RATE
            and cached.get("pitch") == VOICE_PITCH
        ):
            return cached["words"]

    last_err: Exception | None = None
    for attempt in range(4):
        try:
            comm = edge_tts.Communicate(
                scene["narration"],
                VOICE_NAME,
                rate=VOICE_RATE,
                pitch=VOICE_PITCH,
                boundary="WordBoundary",
            )
            words: list[dict] = []
            with open(mp3_path, "wb") as f:
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        f.write(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        words.append(
                            {
                                "text": chunk["text"],
                                "offset": chunk["offset"] / 10_000_000.0,
                                "duration": chunk["duration"] / 10_000_000.0,
                            }
                        )
            meta_path.write_text(
                json.dumps(
                    {
                        "narration": scene["narration"],
                        "voice": VOICE_NAME,
                        "rate": VOICE_RATE,
                        "pitch": VOICE_PITCH,
                        "words": words,
                    }
                ),
                encoding="utf-8",
            )
            await asyncio.sleep(0.35)
            return words
        except Exception as err:
            last_err = err
            await asyncio.sleep(1.2 * (attempt + 1))
    raise RuntimeError(f"Failed to synthesize {scene['id']}: {last_err}")


def decode_and_master_vocal_stem(ffmpeg_bin: str, mp3_path: Path, wav_path: Path) -> np.ndarray:
    subprocess.run(
        [
            ffmpeg_bin,
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(mp3_path),
            "-af",
            STUDIO_VOCAL_CHAIN,
            "-ac",
            "2",
            "-ar",
            str(SAMPLE_RATE),
            "-sample_fmt",
            "s16",
            str(wav_path),
        ],
        check=True,
    )
    with wave.open(str(wav_path), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
    stereo = np.frombuffer(raw, dtype=np.int16).astype(np.float32).reshape(-1, 2) / 32768.0
    return stereo


def trim_silence_stereo(stereo: np.ndarray, threshold: float = 0.004) -> tuple[np.ndarray, float]:
    mono_abs = np.max(np.abs(stereo), axis=1)
    idx = np.where(mono_abs > threshold)[0]
    if len(idx) == 0:
        return stereo, 0.0
    pad_head = int(0.03 * SAMPLE_RATE)
    pad_tail = int(0.08 * SAMPLE_RATE)
    start = max(0, int(idx[0]) - pad_head)
    end = min(len(stereo), int(idx[-1]) + pad_tail)
    return stereo[start:end], start / SAMPLE_RATE


def format_vtt_ts(seconds: float) -> str:
    ms_total = max(0, int(round(seconds * 1000)))
    hh = ms_total // 3_600_000
    rem = ms_total % 3_600_000
    mm = rem // 60_000
    rem = rem % 60_000
    ss = rem // 1000
    ms = rem % 1000
    return f"{hh:02d}:{mm:02d}:{ss:02d}.{ms:03d}"


def build_caption_cues(narration: str, words: list[dict], voice_start: float, voice_end: float) -> list[dict]:
    """Align clean punctuated broadcast phrases (~7-13 words) to exact word-boundary timestamps."""
    polished = polish_caption_text(narration)
    raw_clauses = re.split(r"(?<=[.!?;:])\s+|(?<=—)\s*|(?<=,)\s+", polished)
    clauses: list[str] = []
    buf = ""
    for part in raw_clauses:
        part = part.strip()
        if not part:
            continue
        candidate = f"{buf} {part}".strip() if buf else part
        if buf and len(candidate.split()) > 13:
            clauses.append(buf)
            buf = part
        else:
            buf = candidate
        if buf.endswith((".", "!", "?", ";", ":")) and len(buf.split()) >= 6:
            clauses.append(buf)
            buf = ""
    if buf:
        if clauses and len(buf.split()) < 4:
            clauses[-1] = f"{clauses[-1]} {buf}"
        else:
            clauses.append(buf)

    final_clauses: list[str] = []
    for cl in clauses:
        tokens = cl.split()
        if len(tokens) > 15:
            mid = len(tokens) // 2
            final_clauses.append(" ".join(tokens[:mid]))
            final_clauses.append(" ".join(tokens[mid:]))
        else:
            final_clauses.append(cl)
    clauses = final_clauses

    if not words:
        dur = max(0.5, voice_end - voice_start)
        step = dur / max(1, len(clauses))
        return [
            {"start": voice_start + i * step, "end": voice_start + (i + 1) * step, "text": cl}
            for i, cl in enumerate(clauses)
        ]

    total_chars = sum(max(1, len(c)) for c in clauses)
    cues: list[dict] = []
    w_idx = 0
    n_words = len(words)
    acc_chars = 0
    for i, cl in enumerate(clauses):
        start_w = min(w_idx, n_words - 1)
        acc_chars += max(1, len(cl))
        target_w = round((acc_chars / total_chars) * n_words) - 1
        end_w = min(n_words - 1, max(start_w, target_w))
        if i == len(clauses) - 1:
            end_w = n_words - 1
        c_start = words[start_w]["start"]
        c_end = words[end_w]["end"] + 0.08
        cues.append(
            {
                "start": round(max(voice_start, c_start), 3),
                "end": round(min(voice_end + 0.18, c_end), 3),
                "text": cl,
            }
        )
        w_idx = end_w + 1

    # Ensure strictly non-overlapping monotonic cues
    for i in range(len(cues) - 1):
        if cues[i]["end"] > cues[i + 1]["start"]:
            cues[i]["end"] = cues[i + 1]["start"]
    return cues


def synthesize_studio_score(
    total_samples: int,
    voice_stereo: np.ndarray,
    scene_records: list[dict],
) -> np.ndarray:
    """
    Frequency-carved modern electronic keynote score + cinematic SFX:
      - Sub-bass foundation (49 Hz - 110 Hz) + high crystalline shimmer (587 Hz - 880 Hz),
        leaving 180 Hz - 4.2 kHz wide open so the studio baritone voice owns the midrange.
      - Normalized to peak=1.0 BEFORE gain staging so music sits 19-20 dB below speech.
      - Sub-drops on Scene 01/02/07 + stereo air whooshes & fifth chimes on transitions.
    """
    rng = np.random.default_rng(42)
    t = np.arange(total_samples, dtype=np.float32) / SAMPLE_RATE
    left = np.zeros(total_samples, dtype=np.float32)
    right = np.zeros(total_samples, dtype=np.float32)

    bass_roots = [73.42, 61.74, 49.00, 55.00]
    air_notes = [
        (587.33, 880.00),
        (587.33, 739.99),
        (587.33, 783.99),
        (554.37, 880.00),
    ]
    bar_sec = 7.68
    xfade = 1.6
    n_bars = int(math.ceil((total_samples / SAMPLE_RATE) / bar_sec)) + 1

    for b in range(n_bars):
        c_start = b * bar_sec - (xfade if b > 0 else 0.0)
        c_end = (b + 1) * bar_sec
        s_i = max(0, int(c_start * SAMPLE_RATE))
        e_i = min(total_samples, int(c_end * SAMPLE_RATE))
        if e_i <= s_i:
            continue
        seg_len = e_i - s_i
        st = t[s_i:e_i]
        env = np.ones(seg_len, dtype=np.float32)
        fn = min(seg_len // 2, int(xfade * SAMPLE_RATE))
        if b > 0 and fn > 0:
            env[:fn] = 0.5 * (1.0 - np.cos(np.linspace(0.0, math.pi, fn, dtype=np.float32)))
        if fn > 0:
            env[-fn:] *= 0.5 * (1.0 + np.cos(np.linspace(0.0, math.pi, fn, dtype=np.float32)))

        f_sub = bass_roots[b % len(bass_roots)]
        f_air1, f_air2 = air_notes[b % len(air_notes)]

        sub = 0.42 * np.sin(2.0 * math.pi * f_sub * st) + 0.14 * np.sin(2.0 * math.pi * (f_sub * 2.0) * st)
        air_l = 0.07 * np.sin(2.0 * math.pi * (f_air1 * 0.9985) * st) + 0.045 * np.sin(
            2.0 * math.pi * (f_air2 * 1.0015) * st
        )
        air_r = 0.07 * np.sin(2.0 * math.pi * (f_air1 * 1.0015) * st) + 0.045 * np.sin(
            2.0 * math.pi * (f_air2 * 0.9985) * st
        )

        left[s_i:e_i] += (sub + air_l) * env
        right[s_i:e_i] += (sub + air_r) * env

    beat_sec = 0.48
    n_beats = int((total_samples / SAMPLE_RATE) / beat_sec)
    # Stop percussive kicks well before the closing mantra so the final line sits over a pure ambient pad
    for bi in range(2, max(2, n_beats - 12)):
        bp = int(bi * beat_sec * SAMPLE_RATE)
        blen = min(int(0.22 * SAMPLE_RATE), total_samples - bp)
        if blen <= 0:
            continue
        bt = np.arange(blen, dtype=np.float32) / SAMPLE_RATE
        f_glide = 46.0 + 49.0 * np.exp(-bt * 38.0)
        phase = 2.0 * math.pi * np.cumsum(f_glide) / SAMPLE_RATE
        kick = 0.24 * np.sin(phase) * np.exp(-bt * 16.0)
        left[bp : bp + blen] += kick
        right[bp : bp + blen] += kick

        if bi % 2 == 1:
            hlen = min(int(0.035 * SAMPLE_RATE), total_samples - bp)
            ht = np.arange(hlen, dtype=np.float32) / SAMPLE_RATE
            tick = 0.035 * np.sin(2.0 * math.pi * 6400.0 * ht) * np.exp(-ht * 130.0)
            left[bp : bp + hlen] += tick * 0.8
            right[bp : bp + hlen] += tick * 1.2

    music_peak = float(max(np.max(np.abs(left)), np.max(np.abs(right)), 1e-6))
    left /= music_peak
    right /= music_peak

    def fast_moving_avg(arr: np.ndarray, win: int) -> np.ndarray:
        if win <= 1:
            return arr
        csum = np.cumsum(np.insert(arr.astype(np.float64), 0, 0.0))
        pad_l = win // 2
        pad_r = win - 1 - pad_l
        idx_hi = np.minimum(len(arr), np.arange(len(arr)) + pad_r + 1)
        idx_lo = np.maximum(0, np.arange(len(arr)) - pad_l)
        return ((csum[idx_hi] - csum[idx_lo]) / np.maximum(1, idx_hi - idx_lo)).astype(np.float32)

    voice_mono_env = np.max(np.abs(voice_stereo), axis=1)
    smooth1 = fast_moving_avg(voice_mono_env, int(0.12 * SAMPLE_RATE))
    speaking = np.clip(smooth1 / 0.025, 0.0, 1.0)
    speaking = fast_moving_avg(speaking, int(0.28 * SAMPLE_RATE))

    bed_gain = 0.095 - 0.070 * speaking
    in_n = min(total_samples, int(0.65 * SAMPLE_RATE))
    out_n = min(total_samples, int(2.1 * SAMPLE_RATE))
    bed_gain[:in_n] *= np.linspace(0.0, 1.0, in_n, dtype=np.float32)
    bed_gain[-out_n:] *= np.linspace(1.0, 0.0, out_n, dtype=np.float32) ** 1.5

    sfx_l = np.zeros(total_samples, dtype=np.float32)
    sfx_r = np.zeros(total_samples, dtype=np.float32)

    for idx, sc in enumerate(scene_records):
        b_time = sc["start"]
        if idx in (0, 1, len(scene_records) - 1):
            dp = int(max(0.0, b_time + 0.02) * SAMPLE_RATE)
            dlen = min(int(1.25 * SAMPLE_RATE), total_samples - dp)
            if dlen > 0:
                dt = np.arange(dlen, dtype=np.float32) / SAMPLE_RATE
                df = 36.0 + 58.0 * np.exp(-dt * 5.5)
                dphase = 2.0 * math.pi * np.cumsum(df) / SAMPLE_RATE
                drop = 0.14 * np.sin(dphase) * np.exp(-dt * 2.8) * (1.0 - np.exp(-dt * 80.0))
                sfx_l[dp : dp + dlen] += drop
                sfx_r[dp : dp + dlen] += drop

        if idx > 0:
            wp = int(max(0.0, b_time - 0.24) * SAMPLE_RATE)
            wlen = min(int(0.58 * SAMPLE_RATE), total_samples - wp)
            if wlen > 0:
                wt = np.arange(wlen, dtype=np.float32) / SAMPLE_RATE
                bell_env = np.sin(math.pi * (wt / (wlen / SAMPLE_RATE))) ** 2.0
                noise = rng.standard_normal(wlen).astype(np.float32)
                noise = np.convolve(noise, np.ones(14, dtype=np.float32) / 14.0, mode="same")
                pan = np.linspace(0.2, 0.8, wlen, dtype=np.float32)
                sfx_l[wp : wp + wlen] += noise * bell_env * (1.0 - pan) * 0.05
                sfx_r[wp : wp + wlen] += noise * bell_env * pan * 0.05

            cp = int(max(0.0, b_time) * SAMPLE_RATE)
            clen = min(int(1.1 * SAMPLE_RATE), total_samples - cp)
            if clen > 0:
                ct = np.arange(clen, dtype=np.float32) / SAMPLE_RATE
                c_env = np.exp(-ct * 4.2) * (1.0 - np.exp(-ct * 140.0))
                chime = 0.04 * np.sin(2.0 * math.pi * 587.33 * ct) + 0.028 * np.sin(2.0 * math.pi * 880.0 * ct)
                sfx_l[cp : cp + clen] += chime * c_env * 1.05
                sfx_r[cp : cp + clen] += chime * c_env * 0.85

    return np.stack([left * bed_gain + sfx_l, right * bed_gain + sfx_r], axis=1)


async def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_VIDEO_DIR.mkdir(parents=True, exist_ok=True)
    ffmpeg_bin = find_ffmpeg()

    target_duration = float(os.environ.get("TARGET_VIDEO_DURATION", "345.0"))
    intro_lead = 0.85

    print(
        f"🎙️  Synthesizing & studio-mastering {len(SCENES)} voiceover stems "
        f"({VOICE_NAME}, pitch={VOICE_PITCH}, rate={VOICE_RATE}, target={target_duration:.2f}s)..."
    )
    prepared_stems: list[tuple[dict, list[dict], np.ndarray, float]] = []
    for scene in SCENES:
        mp3_path = BUILD_DIR / f"{scene['id']}.mp3"
        wav_path = BUILD_DIR / f"{scene['id']}_studio.wav"
        words = await synthesize_stem(scene, mp3_path)
        mastered_stereo = decode_and_master_vocal_stem(ffmpeg_bin, mp3_path, wav_path)
        trimmed, trim_offset = trim_silence_stereo(mastered_stereo)

        rms = float(np.sqrt(np.mean(trimmed**2)) + 1e-8)
        trimmed = trimmed * (0.215 / rms)
        peak_s = float(np.max(np.abs(trimmed)) + 1e-8)
        if peak_s > 0.88:
            trimmed = np.tanh(trimmed * 1.15) * 0.84
        prepared_stems.append((scene, words, trimmed, trim_offset))

    total_voice_sec = sum(len(seg) / SAMPLE_RATE for _, _, seg, _ in prepared_stems)
    n_gaps = max(1, len(SCENES) - 1)
    min_needed = intro_lead + total_voice_sec + n_gaps * 0.62 + 1.80
    if target_duration < min_needed:
        target_duration = math.ceil(min_needed)
    remaining_sec = target_duration - intro_lead - total_voice_sec
    if remaining_sec >= n_gaps * 0.45 + 1.50:
        outro_hold = min(3.40, max(2.00, remaining_sec * 0.24))
        inter_scene_gap = (remaining_sec - outro_hold) / n_gaps
    else:
        inter_scene_gap = 0.62
        outro_hold = max(1.60, remaining_sec - n_gaps * inter_scene_gap)
    print(
        f"   ⏱️  Voice sum={total_voice_sec:.2f}s | gap={inter_scene_gap:.3f}s | outro={outro_hold:.3f}s -> exact={intro_lead + total_voice_sec + n_gaps * inter_scene_gap + outro_hold:.2f}s"
    )

    cursor = intro_lead
    scene_records = []
    voice_segments: list[tuple[int, np.ndarray]] = []
    all_cues: list[dict] = []

    for idx, (scene, words, trimmed, trim_offset) in enumerate(prepared_stems):
        scene_start = 0.0 if idx == 0 else cursor - (inter_scene_gap * 0.45)
        voice_start = cursor
        voice_dur = len(trimmed) / SAMPLE_RATE
        voice_end = voice_start + voice_dur
        scene_end = target_duration if idx == len(SCENES) - 1 else voice_end + inter_scene_gap * 0.55

        adjusted_words = []
        for w in words:
            w_start = max(voice_start, voice_start + (w["offset"] - trim_offset))
            adjusted_words.append(
                {
                    "text": w["text"],
                    "start": round(w_start, 3),
                    "end": round(w_start + w["duration"], 3),
                }
            )

        cues = build_caption_cues(scene["narration"], adjusted_words, voice_start, voice_end)
        all_cues.extend(cues)

        start_sample = int(round(voice_start * SAMPLE_RATE))
        voice_segments.append((start_sample, trimmed))

        scene_records.append(
            {
                "index": idx,
                "id": scene["id"],
                "chapter": scene["chapter"],
                "shortLabel": scene["shortLabel"],
                "kicker": scene["kicker"],
                "title": scene["title"],
                "start": round(scene_start, 3),
                "end": round(scene_end, 3),
                "duration": round(scene_end - scene_start, 3),
                "voiceStart": round(voice_start, 3),
                "voiceEnd": round(voice_end, 3),
                "narration": polish_caption_text(scene["narration"]),
                "cues": cues,
                "words": adjusted_words,
            }
        )
        print(
            f"   ✓ {scene['id']}: {scene_start:5.2f}s → {scene_end:5.2f}s "
            f"(voice {voice_dur:4.1f}s, {len(adjusted_words)} words)"
        )
        cursor = voice_end + inter_scene_gap

    total_duration = round(target_duration, 2)
    total_samples = int(round(total_duration * SAMPLE_RATE))

    voice_stereo = np.zeros((total_samples, 2), dtype=np.float32)
    for start_sample, seg in voice_segments:
        end_sample = min(total_samples, start_sample + len(seg))
        voice_stereo[start_sample:end_sample] += seg[: end_sample - start_sample]

    score_stereo = synthesize_studio_score(total_samples, voice_stereo, scene_records)

    raw_mix = voice_stereo + score_stereo
    peak = float(np.max(np.abs(raw_mix)) + 1e-8)
    if peak > 0.94:
        raw_mix = np.tanh(raw_mix * 1.08) * 0.91

    pre_wav = BUILD_DIR / "pre_master.wav"
    pcm16 = np.clip(raw_mix * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(pre_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm16.tobytes())

    master_wav = BUILD_DIR / "master_audio.wav"
    # Two-pass linear EBU R128 loudness normalization: constant gain across the entire film (zero dynamic AGC pumping)
    pass1 = subprocess.run(
        [
            ffmpeg_bin,
            "-hide_banner",
            "-i",
            str(pre_wav),
            "-af",
            "loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    json_match = re.search(r"\{\s*\"input_i\"[\s\S]*?\}", pass1.stderr)
    if json_match:
        ln = json.loads(json_match.group(0))
        af_master = (
            f"loudnorm=I=-14:TP=-1.0:LRA=11:linear=true:"
            f"measured_I={ln['input_i']}:measured_TP={ln['input_tp']}:"
            f"measured_LRA={ln['input_lra']}:measured_thresh={ln['input_thresh']}:"
            f"offset={ln['target_offset']},alimiter=limit=0.89:attack=5:release=80:level=disabled"
        )
    else:
        af_master = "alimiter=limit=0.89:attack=5:release=80:level=disabled"

    subprocess.run(
        [
            ffmpeg_bin,
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(pre_wav),
            "-af",
            af_master,
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "2",
            "-sample_fmt",
            "s16",
            str(master_wav),
        ],
        check=True,
    )

    vtt_lines = ["WEBVTT", ""]
    for i, cue in enumerate(all_cues, start=1):
        vtt_lines.append(str(i))
        vtt_lines.append(f"{format_vtt_ts(cue['start'])} --> {format_vtt_ts(cue['end'])}")
        vtt_lines.append(cue["text"])
        vtt_lines.append("")

    vtt_path = PUBLIC_VIDEO_DIR / "enterprise-azure-ai-hub-csa-forum-intro.vtt"
    vtt_path.write_text("\n".join(vtt_lines), encoding="utf-8")

    timeline = {
        "title": "Enterprise AI Frontier Studio — Flagship Foundry Hub v2.0 (CSA Forum Introduction)",
        "voice": VOICE_NAME,
        "sampleRate": SAMPLE_RATE,
        "totalDuration": total_duration,
        "scenes": scene_records,
    }
    timeline_path = BUILD_DIR / "timeline.json"
    timeline_path.write_text(json.dumps(timeline, indent=2), encoding="utf-8")

    print(f"✅ Studio broadcast master ready: {master_wav} ({total_duration:.2f}s @ -14 LUFS)")
    print(f"✅ WebVTT captions written:       {vtt_path} ({len(all_cues)} cues)")
    print(f"✅ Frame timeline written:        {timeline_path}")


if __name__ == "__main__":
    asyncio.run(main())
