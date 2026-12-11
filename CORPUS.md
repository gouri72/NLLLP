# शब्ददर्पण · ShabdDarpan

**ShabdDarpan (`शब्ददर्पण`)** is a reproducible Phase 1 empirical analysis pipeline and interactive editorial visualization dashboard for the **Hindi Wikipedia** corpus (`wikimedia/wikipedia`, snapshot `20231101.hi`, pinned revision `c295f8620cf6f3f220912b7d6de0f98f4dc4696d`).

It pairs a deterministic Python preprocessing & statistical profiling script (`phase1.py`) with a **React + Vite + Tailwind CSS + React Bits** web dashboard (`ui/`) designed to explore vocabulary growth, lexical coverage, Zipfian rank-frequency behavior, sentence length distributions, and Devanagari morphological metrics.

---

## Table of Contents

1. [Project Architecture](#1-project-architecture)
2. [Methodology & Processing Pipeline](#2-methodology--processing-pipeline)
3. [Full-Corpus Empirical Findings](#3-full-corpus-empirical-findings)
4. [Prerequisites & Setup](#4-prerequisites--setup)
5. [Running the Python Corpus Pipeline](#5-running-the-python-corpus-pipeline)
6. [Syncing Artifacts into the UI](#6-syncing-artifacts-into-the-ui)
7. [Running the Interactive Web Dashboard](#7-running-the-interactive-web-dashboard)
8. [UI Design & React Bits Animations](#8-ui-design--react-bits-animations)
9. [Generated Output Artifacts](#9-generated-output-artifacts)
10. [Limitations & Phase 2 Guidance](#10-limitations--phase-2-guidance)
11. [License & Attribution](#11-license--attribution)

---

## 1. Project Architecture

```text
NLP/
├── phase1.py                        # Reproducible corpus extraction, cleaning, stats & Matplotlib figures
├── README.md                        # Project documentation (this file)
├── .gitignore                       # Excludes venv, node_modules, dist, and large corpus text/frequency dumps
├── venv/                            # Local Python virtual environment (ignored by git)
├── artifacts/                       # Phase 1 outputs (summary.json, report.md, CSVs, PNGs, corpus files)
│   ├── summary.json                 # Machine-readable corpus statistics & top 30 clean types
│   ├── report.md                    # Auto-generated Markdown Phase 1 empirical report
│   ├── clean_coverage.csv           # Vocabulary types required per coverage threshold (clean Devanagari)
│   ├── raw_coverage.csv             # Vocabulary types required per coverage threshold (raw whitespace)
│   ├── vocabulary_growth.csv        # Heaps' law checkpoints (tokens vs. unique types every 10k tokens)
│   ├── sentence_length.csv          # Histogram of clean Hindi words per sentence
│   ├── word_codepoint_length.csv    # Histogram of word lengths in Unicode code points
│   ├── word_grapheme_length.csv     # Histogram of word lengths in extended grapheme clusters (\X)
│   └── *.png                        # Matplotlib figures (coverage, zipf, growth, sentence & word lengths)
└── ui/                              # Interactive Frontend Dashboard (React 19 + Vite 6 + Tailwind v4)
    ├── index.html                   # Google Fonts (Playfair Display, Inter, Noto Sans/Serif Devanagari)
    ├── package.json                 # Dependencies: react, framer-motion, gsap, lucide-react, tailwindcss
    ├── vite.config.js               # Vite + React + Tailwind v4 configuration
    ├── scripts/
    │   └── sync_artifacts.py        # Exports artifacts/ CSVs, JSON, and PNGs into ui/src/data & ui/public
    ├── public/figures/              # Copied Matplotlib figures served statically in Section 06
    └── src/
        ├── App.jsx                  # Main layout, scroll-spy section tracking, and report modal state
        ├── index.css                # Alabaster/lavender palette, glassmorphic utilities, editorial fonts
        ├── data/corpusData.json     # Pre-processed JSON bundle consumed by all UI charts & tables
        └── components/
            ├── Navbar.jsx           # Top navigation bar (Overview, Corpus, Vocabulary, Coverage, Research, View Report)
            ├── VerticalStepper.jsx  # Fixed 01–06 left-margin progress rail with active glow & scroll-spy
            ├── SilkWaveBackdrop.jsx # Animated SVG lavender silk-ribbon wave background
            ├── LayeredGlyphStack.jsx# Interactive 3D perspective frosted glass 'अ' card stack
            ├── HeroSection.jsx      # 01 / THE LANGUAGE hero card & live KPI metrics
            ├── CorpusSection.jsx    # 02 / THE CORPUS raw vs. clean comparison & noise character audit
            ├── VocabularySection.jsx# 03 / VOCABULARY log-log Zipf curve, hapax stats & lexicon search
            ├── CoverageSection.jsx  # 04 / COVERAGE interactive threshold comparison & Heaps' law growth
            ├── StructureSection.jsx # 05 / STRUCTURE sentence length & codepoint vs. grapheme distributions
            ├── InsightsSection.jsx  # 06 / INSIGHTS findings, limitations & generated Matplotlib gallery
            ├── ReportModal.jsx      # Modal dialog showing Phase 1 metrics & coverage comparison table
            └── reactbits/           # React Bits animation primitives
                ├── AnimatedContent.jsx
                ├── BlurText.jsx
                ├── CountUp.jsx
                ├── FadeContent.jsx
                ├── Magnet.jsx
                └── SpotlightCard.jsx
```

---

## 2. Methodology & Processing Pipeline

`phase1.py` streams articles directly from Hugging Face (`wikimedia/wikipedia`, `20231101.hi`) and runs a deterministic 4-stage pipeline:

1. **Deduplication & Raw Export**:
   - Normalizes `\r\n` / `\r` line endings to `\n`.
   - Computes SHA-256 digests per article to exclude exact duplicates (`4,577` duplicates excluded on the full corpus) and writes article metadata (`id`, `url`, `title`, `raw_sha256`) to `provenance.jsonl`.
   - Captures a deliberately noisy whitespace baseline (`\S+`) for comparison.
2. **Unicode & Markup Cleaning (`clean()`)**:
   - Decodes HTML entities (`html.unescape`) and applies canonical Unicode **NFC** normalization (e.g., `क + \u093c` normalizes consistently with `क़`).
   - Strips HTML-like tags, `http(s)://` / `www.` URLs, bracketed numeric citations (`[1]`), and non-whitespace control/format characters while preserving `ZWJ` (`\u200d`) and `ZWNJ` (`\u200c`).
   - Audits non-Devanagari letters, punctuation, numeric digits, and symbol counts.
3. **Paragraph-Aware Sentence Segmentation (`sentences()`)**:
   - Splits on paragraph breaks (`\n\s*\n`), protects known Hindi abbreviations (`डॉ.`, `श्री.`, `प्रो.`, `सुश्री.`, `श्रीमती.`, `सं.`, `उदा.`, `क्र.`, `ई.`, `वि.`, `डि.`) and decimal numbers (`3.14`), and splits on `।`, `॥`, `!`, `?`, and non-decimal `.`.
   - Preserves contextual punctuation and mixed-script text in `sentences.txt` for downstream NER.
4. **Devanagari Lexical Extraction (`tokens()`)**:
   - Extracts Devanagari letter/mark word forms (`[\p{Script=Devanagari}&&\p{L}](?:[\p{Script=Devanagari}&&[\p{L}\p{M}]]|[\u200c\u200d])*`) without stemming or stopword removal.
   - Measures both **Unicode code point** length and **extended grapheme cluster** (`\X`) length.

---

## 3. Full-Corpus Empirical Findings

Summary of the full `20231101.hi` run (`--limit 0`, recorded in `artifacts/summary.json` and `artifacts/report.md`):

| Metric | Raw Whitespace Baseline | Clean Devanagari Corpus |
|---|---:|---:|
| **Unique Articles** | 158,516 *(4,577 duplicates removed)* | 158,516 |
| **Total Running Tokens** | 45,477,383 | 43,143,833 |
| **Unique Types (Vocabulary)** | 1,832,362 | 816,258 |
| **Type-Token Ratio (TTR)** | 0.040292 | 0.018919 |
| **Hapax Legomena (freq = 1)** | 1,225,728 | 474,445 *(58.12% of types)* |
| **95% Token Coverage Types** | 210,234 | 41,933 *(-80.1% types)* |

Additional corpus measurements:
- **Sentences extracted**: `2,677,917` (mean **16.11** clean Hindi words per sentence)
- **Word length**: mean **4.33** Unicode code points vs. **2.38** extended grapheme clusters
- **Top 5 clean types**: `के` (2,127,392), `में` (1,553,204), `है` (1,274,688), `की` (945,058), `और` (862,127)
- **Filtered noise characters**: `7,011,445` non-Devanagari letters, `6,440,904` punctuation characters, `3,832,822` numeric digits, `147,337` symbols

---

## 4. Prerequisites & Setup

- **Python**: 3.11+ (tested with Python 3.13 in `venv/`)
- **Node.js**: 20+ (tested with Node `v22.18.0` and npm `10.9.3`)

### Python Environment Setup (if creating from scratch)
```powershell
cd c:\Users\Gouri\nlp\NLP
python -m venv venv
.\venv\Scripts\pip.exe install datasets==3.6.0 regex==2024.11.6 matplotlib==3.10.3
```

### Frontend Dependencies Setup
```powershell
cd c:\Users\Gouri\nlp\NLP\ui
npm install
```

---

## 5. Running the Python Corpus Pipeline

All commands below assume PowerShell from `c:\Users\Gouri\nlp\NLP`:

### 1. Run Unit Self-Tests
Verifies tokenization, NFC normalization, abbreviation/decimal sentence protection, coverage thresholds, and HTML/citation cleaning:
```powershell
.\venv\Scripts\python.exe phase1.py --self-test
```

### 2. Run on a 10,000-Article Sample (Quick Verification)
```powershell
.\venv\Scripts\python.exe phase1.py --limit 10000 --output artifacts
```

### 3. Run on the Entire Hindi Wikipedia Dataset (`--limit 0`)
Streams all articles from `wikimedia/wikipedia` (`20231101.hi`), writes corpus files, computes metrics, and plots all 6 figures:
```powershell
.\venv\Scripts\python.exe phase1.py --limit 0 --output artifacts
```
*(Requires internet access to Hugging Face Hub. Optional: set `HF_TOKEN` for higher download rate limits.)*

---

## 6. Syncing Artifacts into the UI

Whenever you re-run `phase1.py`, run `sync_artifacts.py` to regenerate `ui/src/data/corpusData.json` (sampling Zipf/coverage/growth curves and exporting top vocabulary tables) and copy the updated `.png` charts into `ui/public/figures/`:

```powershell
cd c:\Users\Gouri\nlp\NLP
.\venv\Scripts\python.exe ui\scripts\sync_artifacts.py
```

---

## 7. Running the Interactive Web Dashboard

### Development Mode (Hot Reload)
```powershell
cd c:\Users\Gouri\nlp\NLP\ui
npm run dev
```
Open **http://localhost:5173/** (or **http://127.0.0.1:5173/**) in your browser.

### Production Build & Preview
```powershell
cd c:\Users\Gouri\nlp\NLP\ui
npm run build
npm run preview
```

---

## 8. UI Design & React Bits Animations

The dashboard uses an editorial alabaster & violet glassmorphic aesthetic paired with **React Bits** components in `ui/src/components/reactbits/`:

- **`BlurText`** (`framer-motion`) — Word-by-word blur-to-crisp typography reveals on section headings.
- **`CountUp`** (`framer-motion`) — Spring-driven numeric count-ups for corpus KPIs (`43.14M` tokens, `816.3K` types, `94.87%` clean yield).
- **`SpotlightCard`** — Mouse-tracking radial violet spotlight across frosted glass cards.
- **`AnimatedContent` & `FadeContent`** (`gsap` + `ScrollTrigger`) — Scroll-triggered section entrances and smooth opacity/blur transitions.
- **`Magnet`** — Subtle magnetic cursor pull on the `View Report ↗` pill and circular `→` exploration CTA.

---

## 9. Generated Output Artifacts

| File | Description | Tracked in Git |
|---|---|---|
| `artifacts/summary.json` | Complete JSON summary of metrics, noise counts & top 30 types | Yes |
| `artifacts/report.md` | Markdown empirical report with coverage table & methodology | Yes |
| `artifacts/*_coverage.csv` | Types required for `10%–100%` token coverage (raw & clean) | Yes |
| `artifacts/vocabulary_growth.csv` | Token vs. unique type checkpoints | Yes |
| `artifacts/sentence_length.csv` | Sentence word-count frequency distribution | Yes |
| `artifacts/word_*_length.csv` | Code-point and grapheme-cluster word length distributions | Yes |
| `artifacts/*.png` | 6 Matplotlib plots (`coverage`, `zipf`, `vocabulary_growth`, lengths) | Yes |
| `artifacts/raw.txt`, `clean.txt`, `sentences.txt` | Full raw, cleaned token-only, and contextual sentence corpora (~600 MB each) | Ignored |
| `artifacts/provenance.jsonl` | Per-article ID, URL, title, and SHA-256 hash (~54 MB) | Ignored |
| `artifacts/*_frequency.csv` | Full ranked raw & clean type frequency tables (21–43 MB) | Ignored |

---

## 10. Limitations & Phase 2 Guidance

- **Domain bias**: Hindi Wikipedia is encyclopedic and does not represent conversational or spoken Hindi.
- **Sample-size sensitivity**: Type-Token Ratio (TTR) decreases naturally as corpus size grows (`0.0384` at 10k articles vs. `0.0189` on the full corpus).
- **Script vs. language**: Devanagari script matching is not a Hindi language identifier (Sanskrit/Marathi loanwords or transliterations share the script), while mixed-script tokens and numbers are excluded from the lexical vocabulary (retained in `sentences.txt` for NER).
- **Graphemes vs. aksharas**: Unicode extended grapheme clusters (`\X`) approximate visual units but do not always match linguistic aksharas.
- **Phase 2 splits**: Always split train/validation/test sets at the **document level** using `provenance.jsonl` rather than by sentence to prevent data leakage.

---

## 11. License & Attribution

- Source corpus: [wikimedia/wikipedia](https://huggingface.co/datasets/wikimedia/wikipedia) (`20231101.hi`), licensed under **CC BY-SA 3.0 / GFDL**. Do not redistribute raw/cleaned text dumps without attribution and compliance with source licenses.
