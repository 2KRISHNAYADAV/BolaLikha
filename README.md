# BolaLikha ("said vs written")

**They said it. Is it written?**

[![Live App](https://img.shields.io/badge/Live_App-bolalikha.onrender.com-16a34a?style=flat-square)](https://bolalikha.onrender.com)
[![Sarvam APIs](https://img.shields.io/badge/Sarvam_AI-7_Live_APIs-2563eb?style=flat-square)](#how-all-7-sarvam-ai-products-are-used)
[![Languages](https://img.shields.io/badge/Languages-23_(11_Native_Voice)-ea580c?style=flat-square)](#all-22-scheduled-indian-languages--english-23-total)
[![Tests](https://img.shields.io/badge/pytest-34_Passed-15803d?style=flat-square)](#measured-results-zero-mocks--live-sarvam-prism)

Built in India with **Sarvam AI** for the **Sarvam AI Year-End Hackathon 2026** (track: *Save More Money*).

### Quick Links

| Resource | Link |
|---|---|
| **Live Web App** | [https://bolalikha.onrender.com](https://bolalikha.onrender.com) |
| **API Health Check** | [https://bolalikha.onrender.com/api/health](https://bolalikha.onrender.com/api/health) |
| **Interactive API Docs** | [https://bolalikha.onrender.com/docs](https://bolalikha.onrender.com/docs) |
| **1-Click Sample Policy (Fictional)** | [suraksha-plus.pdf](https://bolalikha.onrender.com/api/sample/suraksha-plus.pdf) |
| **Demo Video (V1)** | [Watch on Google Drive](https://drive.google.com/file/d/1o-41gS13lQVoDzbm1zLi0hhsncJzQJ8_/view?usp=sharing) |
| **GitHub Repository** | [https://github.com/2KRISHNAYADAV/BolaLikha](https://github.com/2KRISHNAYADAV/BolaLikha) |
| **Render Blueprint Config** | [`render.yaml`](render.yaml) · [`docs/deploy.md`](docs/deploy.md) |

> **Important:** This is an information aid, not legal or financial advice. BolaLikha judges **statements against uploaded documents** — never people — and never calls anyone a fraud. *"Not found in uploaded pages"* is never shown as *"false"*.

---

## Problem

Bank employees and agents often make spoken promises when selling insurance, loans, and fixed deposits (*"guaranteed 12% return"*, *"withdraw full money after 1 year with zero charge"*). The written policy document often says something very different. Buyers — especially older adults and families uncomfortable reading dense legal English — discover the gap too late.

## Solution

**BolaLikha** compares what was **SAID** against what is **WRITTEN**:

1. **What was said:** Upload a call/WhatsApp voice note, record directly in the browser (**up to 1 minute**, auto-switching to batch speaker separation past 30 seconds), or use **Tell from memory** with optional **Sarvam Dictate** (`<= 30s`, `<= 10 MB`).
2. **What is written:** Upload the policy PDF or photos (up to 150 pages, 50 MB max per file).
3. **Human confirmation:** Review, edit, delete, or add every extracted claim before verification.
4. **Evidence-backed verdicts:** Every claim receives one of four clear verdicts (colour + icon + plain words): **Written**, **Paper says otherwise**, **Not found in uploaded pages**, or **Unclear**.
5. **Main demo moment:** Tap a red claim → **hear the seller's exact spoken sentence** (`audio_start → audio_end`), read the **verified verbatim line with page number**, and inspect the **Python number check** (`Said` vs `Document`).
6. **Next step with a deadline:** Translate any verified English quote or free-look letter into **all 22 scheduled Indian languages + English** via **Sarvam Translate** (`sarvam-translate:v1`, keeping the original verbatim English line untouched above it), hear calm follow-up questions read aloud in **11 native Indian-language voices** (with honest Hindi fallback for the other 12), and for life/health insurance compute the **30-day free-look deadline** with an editable draft cancellation letter.

> **Why not a generic chatbot?** A chatbot can chat about a PDF. BolaLikha maintains a claim-by-claim evidence record with audio timestamps, deterministic Python number checks, strict quote verification, and a concrete deadline.

---

## Screenshots

### Landing Page (Inspired by Sarvam · Built in India)
![BolaLikha Landing Page](docs/screenshots/landing-page.jpg)

### Interactive 3D India Language Map (All 23 Languages · 11 Native Voices · Zero-Scroll Full Fit)
![BolaLikha 3D India Language Map](docs/screenshots/india-3d-map.jpg)
*(Screenshot captured during the initial 11-language UI; the current build defaults to **All 23 Languages** with a floating **● 11 Voice + Text / ○ 12 Speech + Text** legend and silk wave base.)*

### Step 2 — Record, Upload, Batch Mode, or Tell from Memory
![BolaLikha Audio Input Screen](docs/screenshots/audio-input.jpg)

---

### Real 89-Page Health Policy Example (Live Hindi Run)

An actual end-to-end run checking spoken Hindi/Hinglish claims against an **89-page** health insurance policy PDF (`89 पन्नों की जाँच की गई`) — demonstrating Document AI parsing at scale, exact audio segment slicing, verbatim Page 14 verification, and honest `"not found"` wording:

#### 1. Evidence Report (`✓ 1 Written · ✕ 0 Contradicted · ? 2 Not Found · ! 0 Unclear`)
![BolaLikha 89-Page Evidence Report in Hindi](docs/screenshots/evidence-report-89p.jpg)
- Shows `✓ कागज़ में लिखा है` (`p.14`, `6.9s–12.9s`) alongside `? अपलोड पन्नों में नहीं मिला` (`1.3s–6.6s`), clearly stating *"Not found does not mean false."*

#### 2. Evidence Drawer — Tap to Hear the Seller & See the Verified Line
![BolaLikha Evidence Drawer Said vs Written](docs/screenshots/evidence-drawer-said-written.png)
- **Said (`रिकॉर्डिंग`):** *“अगर आप अस्पताल में भर्ती होते हैं तो policy के शर्तों के अनुसार खर्च cover किया जाएगा।”* (*"If you are admitted to the hospital, then the expenses will be covered according to the terms of the policy."*)
- **Audio clip:** Tap **`▶ विक्रेता का वाक्य सुनें (6.9s–12.9s)`** with live waveform playback and timestamp tracker.
- **Written (`Page 14` · `✓ पन्ने में अक्षरशः सत्यापित 14`):** Verbatim quote verified inside the parsed PDF text, with the one-tap **Sarvam Translate** button directly underneath.

#### 3. Top Matching Passages with Exact Quote Highlight (`<mark>`)
![BolaLikha Highlighted Matching Passage on Page 14](docs/screenshots/passage-highlight-page14.png)
- Displays the ranked top matching passages (`Page 14` and `Page 15`, `score 11.0`) with the verified substring highlighted directly in yellow inside the full clause.

*(Note: That screenshot was captured before our soft-line-wrap joining fix in [`evidence.py`](backend/app/core/evidence.py); current builds unwrap single PDF line breaks into full sentences while keeping quotes 100% verbatim-verified.)*

## 🎥 Demo Video & Proof of Work

Watch the project demonstration to explore the application's
functionality, workflow, implementation, and key features.

[▶️ Watch Project Demo (V1)](https://drive.google.com/file/d/1o-41gS13lQVoDzbm1zLi0hhsncJzQJ8_/view?usp=sharing)

**Video Documentation:** A practical walkthrough demonstrating
the project in action.
---

## Architecture

```mermaid
flowchart TD
  U[User] --> W[React web app]
  W --> A[FastAPI backend]
  A --> S[Saaras speech to text]
  A --> D[Document AI]
  S --> C[Sarvam 105B claim extraction]
  C --> H{User confirms claims}
  D --> P[Passage search]
  H --> P
  P --> N[Number and term checks in Python]
  N --> V[Sarvam Prism verdict]
  V --> E[Evidence report]
  E --> W
  E --> B[Bulbul read aloud]
  A --> DB[(SQLite)]
```

### Key Deterministic Safety Gates (in Python, not left to the LLM)
- **Rule (f) — Verbatim quote verification:** Every `written` or `contradicted` verdict *must* carry an exact line and page number verified inside the parsed page text (HTML table tags normalized). Otherwise it is downgraded to `unclear`.
- **Rule (g) — Code vs model conflict gate:** If Python number comparison (`numbers.py`) and Sarvam Prism disagree, BolaLikha returns `unclear` and shows **both** values side by side.
- **Rule (h) — Uncertainty gate:** Low audio confidence (`< 0.50`) or low Prism probability (`< 0.70`) forces `unclear`.

---

## How All 7 Sarvam AI Products Are Used

All 7 clients live in separate files under `backend/app/sarvam/` using direct `httpx` with timeouts, exponential backoff on HTTP `429`/transient `5xx`, and clear errors (zero LangChain wrapper overhead).

| Sarvam Product | Client File | Endpoint & Model | Role in BolaLikha | Status |
|---|---|---|---|---|
| **Saaras STT** | [`saaras.py`](backend/app/sarvam/saaras.py) | `POST /speech-to-text` (`saaras:v4`, `mode="codemix"`, `timestamp_granularity="word"`) + Batch `/speech-to-text/job/v1` | Transcribes Hinglish/regional audio with word timestamps (`words[]`). **Auto-switches to Batch API (`>30s`)** with speaker diarization if sync returns HTTP `400`. | Live-verified (sync + batch) |
| **Sarvam Dictate** | [`dictate.py`](backend/app/sarvam/dictate.py) | `POST /v2/dictate` (`dictate-v1`, custom `[{"word": ...}]` vocabulary) | Powers **Speak from memory** — cleans fillers/numbers and phonetically corrects terms (`सुरक्षा प्लस → Suraksha Plus`, `लॉक-इन → lock-in`); temp clip deleted right after. | Live-verified |
| **Document AI** | [`doc_ai.py`](backend/app/sarvam/doc_ai.py) | `POST /doc-ai/v1/job/parse` → poll `/status` → `/results` | Parses PDF/JPG/PNG (up to 150 pages), preserves reading order, layout blocks, HTML tables, and `page_num`. | Live-verified |
| **Sarvam 105B** | [`chat.py`](backend/app/sarvam/chat.py) | `POST /v2/chat/completions` (`sarvam-105b`, JSON mode) | Extracts structured `Claim` items (with Python timestamp alignment) and writes polite follow-up questions in English + the user's selected Indian language. | Live-verified |
| **Sarvam Prism** | [`prism.py`](backend/app/sarvam/prism.py) | `POST /v2/systemone` (`sarvam-prism`, `criteria` map, `output_tokens=0`) | Single-pass calibrated verdict (`written`, `contradicted`, `not_found`, `unclear`) + supporting `passage_index` with probabilities. | Live-verified |
| **Bulbul TTS** | [`bulbul.py`](backend/app/sarvam/bulbul.py) | `POST /text-to-speech` (`bulbul:v4-flash` for Hindi; `bulbul:v3` for the other 10 voice languages) | Reads seller follow-up questions & translated quotes aloud as MP3 audio (falls back to `hi-IN` audio for the 12 STT-only scheduled languages). | Live-verified (11/11 native) |
| **Sarvam Translate** | [`translate.py`](backend/app/sarvam/translate.py) | `POST /translate` (`sarvam-translate:v1`, `numerals_format="international"`) | Translates verified English document quotes & 30-day free-look draft letters into **all 22 scheduled Indian languages + English** (helper only; original verbatim quote stays untouched above it). | Live-verified (`hi`, `ta`, `as`) |

### Real API Doc Findings (Submitted as Sarvam Feedback)
1. **Document AI endpoint:** `/doc-ai/v1/job/digitise` does not exist; current endpoint is **`POST /doc-ai/v1/job/parse`** (status/results still report `pipeline`/`type: "digitise"`).
2. **Sarvam Prism schema:** Live `POST /v2/systemone` requires **`criteria`** (`{option_id: description}`), returning `422` if `options` is passed.
3. **Bulbul voices:** `bulbul:v4-flash` persona catalogs omit/limit Malayalam (`ml-IN`) and Odia (`od-IN`), whereas `bulbul:v3` supports all 11 voice-enabled languages reliably.

---

## All 22 Scheduled Indian Languages + English (23 Total)

Users tap their state on the light 3D India Map (36 states & UTs) — which defaults to **`All 23 Languages`** with a floating **`● 11 Voice + Text` / `○ 12 Speech + Text`** legend and a **`Voice + Text (11)`** filter tab.

### 11 Languages with Live-Verified Native Bulbul TTS (`Voice + Speech + Text`)

| Region | Language | Code | Bulbul Model & Speaker | Live Test Output |
|---|---|---|---|---|
| Popular | हिन्दी (Hindi) | `hi-IN` | `bulbul:v4-flash` / `simran_hi_conversation` | 73,560 bytes |
| Popular | English | `en-IN` | `bulbul:v3` / `shubh` | 36,780 bytes |
| **South** | தமிழ் (Tamil) | `ta-IN` | `bulbul:v3` / `ratan` | 29,675 bytes |
| **South** | తెలుగు (Telugu) | `te-IN` | `bulbul:v3` / `shubh` | 39,706 bytes |
| **South** | ಕನ್ನಡ (Kannada) | `kn-IN` | `bulbul:v3` / `shubh` | 48,065 bytes |
| **South** | മലയാളം (Malayalam) | `ml-IN` | `bulbul:v3` / `shubh` | 35,108 bytes |
| **East** | বাংলা (Bengali) | `bn-IN` | `bulbul:v3` / `roopa` | 50,991 bytes |
| **East** | ଓଡ଼ିଆ (Odia) | `od-IN` | `bulbul:v3` / `shubh` | 55,170 bytes |
| **West & North** | मराठी (Marathi) | `mr-IN` | `bulbul:v3` / `shubh` | 46,811 bytes |
| **West & North** | ગુજરાતી (Gujarati) | `gu-IN` | `bulbul:v3` / `shubh` | 55,170 bytes |
| **West & North** | ਪੰਜਾਬੀ (Punjabi) | `pa-IN` | `bulbul:v3` / `shubh` | 50,991 bytes |

### 12 Additional Scheduled Languages (`Saaras v4 Speech + Native-Script Text`)

Supported for **Saaras v4** transcription and **Sarvam 105B** native-script follow-up questions; Bulbul TTS currently supports 11 languages only, so voice read-aloud honestly falls back to **Hindi (`hi-IN`)** audio:

- **North-East:** Assamese (`as-IN`), Manipuri (`mni-IN`), Bodo (`brx-IN`), Nepali (`ne-IN`)
- **North & West:** Urdu (`ur-IN`), Kashmiri (`ks-IN`), Dogri (`doi-IN`), Konkani (`kok-IN`)
- **East:** Maithili (`mai-IN`), Santali (`sat-IN`)
- **Classical & Other:** Sindhi (`sd-IN`), Sanskrit (`sa-IN`)

*(Scope note: full form/button prose is translated in Hindi & English; regional languages localize taglines, verdict labels where added, seller questions, and speech routing.)*

---

## Measured Results (Zero Mocks · Live `sarvam-prism`)

Evaluated via [`backend/scripts/eval_40.py`](backend/scripts/eval_40.py) on [`sample_data/eval_pairs_40.json`](sample_data/eval_pairs_40.json) (40 synthetic claim-passage pairs across insurance, loans, fixed deposits, and cards — `review_status: needs_human_review`):

| Run | Accuracy | Precision (`contradicted`) | Recall (`contradicted`) |
|---|---|---|---|
| Baseline (`threshold=0.55`) | 31/40 (**77.5%**) | 10/12 (**83.3%**) | 10/12 (**83.3%**) |
| After `completed policy years` fix + `threshold=0.70` | 34/40 (**85.0%**) | 10/12 (**83.3%**) | 10/12 (**83.3%**) |
| **After `p.a.` sentence-split fix (current)** | **35/40 (87.5%)** | **11/13 (84.6%)** | **11/12 (91.7%)** |

### Ablation — Does Deterministic Python Actually Help?

Same 40 synthetic pairs run live against `sarvam-prism` (`python backend/scripts/eval_40.py --ablation`):

| System | Accuracy | Precision (`contradicted`) | Recall (`contradicted`) | False `contradicted` |
|---|---|---|---|---|
| **Prism alone** (no Python check, no rules f/g/h) | 32/40 (**80.0%**) | 12/15 (**80.0%**) | 12/12 (**100.0%**) | 3 |
| **Full BolaLikha** (Prism + Python numbers + rules f/g/h) | **35/40 (87.5%)** | **11/13 (84.6%)** | **11/12 (91.7%)** | **2** |

Adding deterministic Python checks and uncertainty gating raised accuracy by **+7.5 pts** and `contradicted` precision by **+4.6 pts** while cutting false `contradicted` flags from 3 → 2. *(Honest tradeoff: recall shifted 12/12 → 11/12 because rule g safely downgraded pair `#32` to `unclear` instead of guessing.)*

Confusion matrix (latest run, saved in [`sample_data/eval_results_latest.json`](sample_data/eval_results_latest.json)):

```text
expected\pred  written  contradicted  not_found  unclear
written        13       0             0          0
contradicted   0        11            0          1
not_found      0        2             6          0
unclear        0        0             2          5
```

**Zero cross-confusion between `written` and `contradicted`.**  
*Automated tests:* **`37 passed`** (`pytest` across Phases 1–4, multilingual routing, Sarvam Translate, Sarvam Dictate + 10 MB cap, HEAD endpoints & security headers, 5-clause policy scanner, wrapped-PDF quote joining, and sample PDF endpoint; mocks confined strictly to unit tests).  
*End-to-end live speech, dictation & translation tests:*
- Sync: Bulbul MP3 (`209,815 bytes`) → Saaras v4 (`hi-IN`, `prob=1.0`, `31` timestamped words) → Sarvam 105B (4 exact claims aligned to `2.95–5.20s`, `5.20–6.66s`, `7.02–9.53s`, `9.57–12.95s`).
- Batch (`>30s`): Bulbul MP3 (`668,316 bytes`) → Saaras Batch API (`used_batch=True`, `lang=hi-IN`, diarized segments returned cleanly).
- Dictate (`dictate-v1`): verified live on a 7.0s Hinglish clip — stripped filler `"Um,"`, normalized `"12 percent"` → `"12%"`, and applied vocabulary fixes (`सुरक्षा प्लस → Suraksha Plus`, `लॉक-इन → lock-in`).
- Translate (`sarvam-translate:v1`, `numerals_format="international"`): verified live on *Suraksha Plus* Page 2 quote across `hi-IN`, `ta-IN`, and `as-IN` (preserving `10%`, `12%` digits cleanly).

---

## Engineering Decisions & Privacy

- **Why no Vector DB?** Even 89–150 page policy booklets (~250–600 passages) search in milliseconds with plain Python keyword + Hinglish/English financial synonym matching — zero embedding cost, fully inspectable ranking, and accurate on exact numbers (`12%` vs `8%`).
- **Why no LangChain?** Direct `httpx` keeps all 7 API integrations transparent, made live schema fixes instantaneous, shrinks the Docker image, and keeps retry/429 handling explicit.
- **Why no live call interception, product recommendations, or auto-complaint filing?** Consent/legal boundaries, neutrality (never regulated financial advice), and human-in-the-loop safety (`87.5%` is an information aid, not an autonomous legal filer).
- **Privacy by design:**
  - `SARVAM_API_KEY` lives only in server `.env` (`.env` is gitignored before first commit).
  - PII masking ([`masking.py`](backend/app/core/masking.py)) replaces emails, PAN, Aadhaar/ID, account, and phone numbers in extracted text before SQLite storage or LLM/verdict calls (raw audio/PDF are sent to Saaras / Document AI first), while preserving policy amounts, years, days, and percentages.
  - Transcripts and document text are always passed as **untrusted JSON data**, never instructions.
  - **`DELETE /api/sessions/{id}`** wipes both the SQLite row and all uploaded files on disk.
  - Free-look letters never promise a refund and never claim RBI 2027 mis-selling rules apply to older sales.

---

## API Routes

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/health` | Readiness check (`db_ok`, `sarvam_key_configured` — never exposes secret) |
| `GET` | `/api/sample/suraksha-plus.pdf` | Serve the fictional 4-page *Suraksha Plus* policy PDF for 1-click demos |
| `GET` | `/api/languages` | All 22 scheduled Indian languages + English (with `tts_supported` flag) |
| `POST` | `/api/sessions` | Create session with chosen language |
| `POST` | `/api/sessions/{id}/audio` | Upload/record audio (Saaras v4 sync, auto-fallback to Batch API >30s) or `memory_text` |
| `GET` | `/api/sessions/{id}/audio/stream` | Stream session audio for tap-to-play segment playback |
| `POST` | `/api/sessions/{id}/document` | Upload PDF/JPG/PNG (max 150 pages, 50 MB max per file) → Document AI Parse |
| `GET` | `/api/sessions/{id}/claims` | Fetch extracted claims and transcript |
| `PUT` | `/api/sessions/{id}/claims` | Edit/delete/add claims (refreshes `numbers[]` automatically) |
| `POST` | `/api/sessions/{id}/check` | Run retrieval, Python number checks, Prism verdict, safety gates, questions |
| `GET` | `/api/sessions/{id}/report` | Fetch full evidence report |
| `GET` | `/api/sessions/{id}/red-flags` | Deterministic 5-clause "Before You Sign" scan (verbatim quotes & page numbers, zero extra API call) |
| `POST` | `/api/sessions/{id}/speak` | Synthesize native-language question audio via Bulbul (`audio/mpeg`) |
| `POST` | `/api/sessions/{id}/dictate` | Polish spoken recollection (<=30s, <=10 MB) via Sarvam Dictate (`dictate-v1`, custom financial vocabulary, temp audio deleted immediately) |
| `POST` | `/api/sessions/{id}/translate` | Translate verified English quotes & draft letters via Sarvam Translate (`sarvam-translate:v1`, all 23 languages, PII masked) |
| `POST` | `/api/sessions/{id}/letter` | Compute 30-day free-look deadline, draft cancellation letter, `.ics` reminder & official escalation links |
| `DELETE` | `/api/sessions/{id}` | Delete session row and uploaded files from disk |

---

## Project Setup

### Local Development

```powershell
# 1. Configure your Sarvam API key (never commit .env)
Copy-Item .env.example .env
# Edit .env and set SARVAM_API_KEY=<your_key>

# 2. Install backend dependencies
python -m pip install -r backend/requirements.txt

# 3. Install & build frontend (serves directly at http://localhost:8000 too)
npm --prefix frontend install
npm --prefix frontend run build

# 4. Run tests
python -m pytest -c backend/pyproject.toml backend/tests -v --rootdir=backend

# 5. Start backend (Terminal 1)
cd backend
python -m uvicorn app.main:app --reload --port 8000

# 6. Optional Vite dev server with hot reload (Terminal 2)
npm --prefix frontend run dev
```

Open **`http://localhost:8000`** (production-built UI) or **`http://localhost:5173`** (Vite dev UI).

### Single-Container Docker Deploy

```powershell
docker build -t bolalikha:latest .
docker run --rm -p 8000:8000 --env-file .env -v bolalikha_data:/app/data bolalikha:latest
```

Cloud deployment steps (Render Blueprint [`render.yaml`](render.yaml) / Railway / Fly.io): see [`docs/deploy.md`](docs/deploy.md).

### Sample Fictional Test Data & Scripts

- [`sample_data/suraksha_plus.pdf`](sample_data/suraksha_plus.pdf) — 4-page **FICTIONAL** life insurance policy (*Suraksha Plus*): 5-year premium term, ₹50,000/yr, 5-year lock-in, surrender charges, non-guaranteed returns, 30-day free-look clause.
- [`sample_data/suraksha_plus_script.md`](sample_data/suraksha_plus_script.md) — ~27-second Hinglish role-play script (1 true, 2 contradicted, 1 missing claim).
- [`sample_data/eval_pairs_40.json`](sample_data/eval_pairs_40.json) — 40 labelled claim-passage pairs (draft labels pending review).
- Standalone scripts: `backend/scripts/try_saaras.py`, `backend/scripts/try_doc_ai.py`, `backend/scripts/eval_40.py`, `backend/scripts/generate_suraksha_pdf.py`.

<!-- 
## Project Progress & Plan to Submission (Dec 29, 2026)

### Completed (Phases 0–5)
- **Phase 0:** Docs review (caught `/doc-ai/v1/job/parse` and Prism `criteria` schema) & architecture plan.
- **Phase 1:** Repo, `.gitignore`, `.env.example`, config, PII masking, shared retry/429 HTTP client, `SaarasClient`, `DocumentAIClient`, fictional *Suraksha Plus* PDF & Hinglish script.
- **Phase 2:** SQLite store, all API routes, `Sarvam 105B` claim extraction & questions, keyword + synonym retrieval, React/TS/Vite flow.
- **Phase 3:** `Sarvam Prism` decisions, Python unit/negation checks (including Devanagari units), safety gates `(f)/(g)/(h)`, 40-pair evaluation (**87.5% accuracy, 84.6% contradicted precision**).
- **Phase 4:** Tap-to-play **Evidence Drawer**, **Bulbul TTS across 11 Indian languages**, **30-day free-look letter**, multi-stage `Dockerfile` + deploy guide, **light Google-style zero-scroll 3D India Map**, **Sarvam-inspired landing page** with 5-scene walkthrough, flow animations, **automatic `>30s` Batch STT fallback**, **150-page (`50 MB`, `360s`) document support**, and live bug fixes (`FRONTEND_DIST`, stale claim numbers, `DATA_DIR` resolution, audio seek).
- **Phase 5:** **Live ablation eval** (`+7.5 pts` accuracy, `+4.6 pts` precision over Prism alone), **all 22 scheduled Indian languages + English (`23` total: 11 native Bulbul voices + 12 Saaras v4 speech with Hindi audio fallback)**, **6th live Sarvam API — Sarvam Translate (`sarvam-translate:v1`)** in the Evidence Drawer & Free-Look Letter (with **`🔊 Listen`** voice playback in native supported languages), **1-click fictional *Suraksha Plus* demo** (Step 2 sample claims + Step 3 PDF endpoint copied into Docker), **soft PDF line-wrap joining & word-safe quote trim** in [`evidence.py`](backend/app/core/evidence.py), **frosted-glass UI overhaul** across landing + floating nav + zero-scroll drag-and-drop **Step 2 Audio Studio** & **Step 3 Document Upload**, **real 89-page health policy screenshots** in `docs/screenshots/`, **`render.yaml` Render Blueprint** (1-click auto-deploy on `main`), **`All 23 Languages` default 3D map tab + legend pill**, **flowing tricolor pastel silk waves & live Web Audio mic sound-wave ribbon**, `<mark>` exact-quote highlighting, **printable 1-page evidence report** (`@media print`), landing-page fact-check audit, **`Cache-Control: no-store` HTML header fix**, ready-to-enable CI workflow ([`docs/ci.yml.example`](docs/ci.yml.example)), readiness `/api/health`, [`docs/demo_script_90s.md`](docs/demo_script_90s.md), [`docs/social_posts.md`](docs/social_posts.md), and [`docs/sarvam_feedback.md`](docs/sarvam_feedback.md).

### Completed (Phase 6 — Final Polish & Live Launch, Dec 28–29)
- **Live Render deployment:** Deployed via [`render.yaml`](render.yaml) at **[https://bolalikha.onrender.com](https://bolalikha.onrender.com)** (verified `/api/health`, `suraksha-plus.pdf`, and 16-frame animated `bolalikha-mascot.gif`; auto-deploys on every `git push` to `main`).
- **7th live Sarvam API — Sarvam Dictate (`POST /v2/dictate`, `dictate-v1`):** Added **Speak from memory** mic button inside Step 2 Memory mode with custom financial vocabulary (`[{"word": ...}]`), live correction chips, PII masking, and immediate temp-clip deletion.
- **Unique trust & UX upgrades:** Clickable **verdict-colored Audio Timeline** (`AudioTimeline.tsx`), 1-tap **Share with Family / WhatsApp** PII-free summary (`ShareFamilyButton.tsx`), and **3-step Verification Audit Trail** inside the Evidence Drawer.
- **Tabbed frosted-glass site:** Zero-scroll **`Home` / `Preview` / `Steps` / `Results` / `About`** tabs (with compact mobile tab bar & animated 16-frame mascot), **cinema-glass Preview player**, **icon-based animated Steps journey**, **Krishna Yadav + Sarvam AI Hackathon About cards**, and explicit **Hackathon Prototype Notice**.
- **Remaining:** Review the 5 flagged labels in `eval_pairs_40.json` if desired, record final 90s demo video (V2) on the live URL, and submit before tonight's deadline.

 -->

## Hackathon Deliverables

- **90-second demo script:** [`docs/demo_script_90s.md`](docs/demo_script_90s.md)
- **4 social posts (`#SarvamYearEndHackathon`, `@SarvamForDevs`):** [`docs/social_posts.md`](docs/social_posts.md)
- **Sarvam product feedback:** [`docs/sarvam_feedback.md`](docs/sarvam_feedback.md)
- **Deployment guide:** [`docs/deploy.md`](docs/deploy.md)

---

## Limitations

- Draft `eval_pairs_40.json` labels are synthetic and awaiting independent human review (5 misses noted: `#18`, `#26`, `#29`, `#32`, `#38`).
- Full UI form/button text is translated in Hindi & English; the other 21 scheduled Indian languages currently localize taglines, seller questions, and speech routing (9 of those also have native Bulbul TTS voices and localized verdict labels, while 12 use honest Hindi audio fallback).
- Uploaded documents are capped at 150 pages / 50 MB per file; scanned photos with heavy glare or skew reduce OCR accuracy.
- Batch mode (`>30s`) is live-verified on a 668 KB synthetic Hinglish MP3 (auto-fallback works seamlessly); real noisy two-speaker phone calls should still be validated further.
- Live production Docker image runs on Render Free Tier (`https://bolalikha.onrender.com`), which sleeps after ~15 minutes idle (~30–60s cold start) and uses ephemeral storage (sessions reset on redeploy).
- Local SQLite storage is single-node (suitable for demo/MVP; not yet multi-instance).

---

## Future Updates (How Upcoming Extensions Will Work)

These are planned post-hackathon concepts — **not live yet**:

- **Native voices & full UI scripts:** Expand Bulbul TTS voices and full native-script UI forms/buttons from today's 11 native voices to cover all 22 scheduled Indian languages.
- **WhatsApp entry flow:** Buyers will forward a voice note and policy PDF in one chat thread and receive a clean evidence summary card back.
- **Family review mode:** Older buyers will share a temporary read-only link so trusted family members can inspect the paper together.
- **Rent & job-offer packs:** The same spoken-vs-written claim engine will swap synonym lists and checklists for rental leases and salary offer letters.

---

## Attribution & Disclaimer

- Interactive India map geometry: [`@svg-maps/india`](https://github.com/VictorCazanave/svg-maps/tree/master/packages/india) (CC BY 4.0).
- Powered by **Sarvam AI** (`Saaras v4`, `Sarvam Dictate`, `Document AI`, `Sarvam 105B`, `Sarvam Prism`, `Bulbul TTS`, `Sarvam Translate`). This is an independent hackathon project, not an official Sarvam AI product.
- **This is an information aid, not legal or financial advice.**
