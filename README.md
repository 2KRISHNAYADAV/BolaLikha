# BolaLikha ("said vs written")

**They said it. Is it written?**

Built for the **Sarvam AI Year-End Hackathon 2026** (track: *Save More Money*).

Bank employees and agents often make spoken promises when selling insurance, loans, and deposits. The written document often says something different. **BolaLikha** takes (a) what was **said** (audio recording, WhatsApp voice note, or spoken/typed recollection) and (b) the **paper** (PDF or photo, up to 10 pages), extracts each claim, checks numbers in plain Python, and returns evidence-backed verdicts.

> This is an information aid, not legal or financial advice.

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

## Status (Daily Build Log)

- [x] **Phase 0 (25 Dec 2026):** Reviewed Sarvam docs (caught `/doc-ai/v1/job/parse` replacing deprecated digitise route, `saaras:v4` `timestamp_granularity="word"`, Prism `/v2/systemone` rules, `bulbul:v4-flash` persona IDs).
- [x] **Phase 1 (25 Dec 2026):** Repo setup, `.gitignore`, `.env.example`, config, PII masking, shared retry/backoff HTTP client, `SaarasClient`, `DocumentAIClient`, standalone verification scripts, fictional 4-page *Suraksha Plus* PDF, 30-second Hinglish role-play script, and Phase 1 unit tests.
- [x] **Phase 2 (25 Dec 2026):** Live-verified Document AI Parse schema (`page_num`, `blocks`, HTML tables), SQLite session store, all 10 `/api/sessions` routes, Sarvam 105B claim extraction & questions, passage splitting + financial synonym top-3 retrieval, plain mobile-first React/TS/Vite UI.
- [x] **Phase 3 (25 Dec 2026):** Live-verified Sarvam Prism (`POST /v2/systemone` with `criteria`), deterministic Python number/unit/negation checks (`numbers.py`), strict rules (f)/(g)/(h) safety gates (`evidence.py`), 40 labelled claim-passage pairs + `eval_40.py` real evaluation.
- [ ] **Phase 4 (28 Dec 2026):** Tap-to-play evidence view, mobile design, Bulbul Hindi read-aloud, 30-day free-look letter, Docker.
- [ ] **Phase 5 (29 Dec 2026):** Final polish, screenshots, measured evaluation numbers, 90s demo script, social posts.

## Measured Evaluation (Phase 3 — Live Sarvam Prism + Python Gates)

Measured on `sample_data/eval_pairs_40.json` (40 synthetic claim-passage pairs, `review_status: needs_human_review`) using live `sarvam-prism` (`/v2/systemone`) + `numbers.py` + `evidence.py` gates (zero mocks):

| Run | Accuracy | Precision (`contradicted`) | Recall (`contradicted`) |
|---|---|---|---|
| Baseline (`threshold=0.55`) | 31/40 (**77.5%**) | 10/12 (**83.3%**) | 10/12 (**83.3%**) |
| After `completed policy years` fix + `threshold=0.70` | 34/40 (**85.0%**) | 10/12 (**83.3%**) | 10/12 (**83.3%**) |
| After `p.a.` sentence-split fix | 35/40 (**87.5%**) | 11/13 (**84.6%**) | 11/12 (**91.7%**) |

Full per-pair results are saved in `sample_data/eval_results_latest.json`. Labels are synthetic draft labels and should be reviewed independently before final submission.

## Quick Setup (Phase 1)

```powershell
# 1. Configure your Sarvam API key (never commit .env)
Copy-Item .env.example .env

# 2. Install backend dependencies (or use your existing Python env)
python -m pip install -r backend/requirements.txt

# 3. Generate fictional sample policy (already checked into sample_data/)
python backend/scripts/generate_suraksha_pdf.py

# 4. Run Phase 1 unit tests
python -m pytest -c backend/pyproject.toml backend/tests -v --rootdir=backend

# 5. Live smoke checks (requires SARVAM_API_KEY in .env)
python backend/scripts/try_doc_ai.py sample_data/suraksha_plus.pdf --raw-keys
python backend/scripts/try_saaras.py path\to\your_recording.wav
```

## Fictional Sample Data

- `sample_data/suraksha_plus.pdf` — 4-page **FICTIONAL** life insurance policy (*Suraksha Plus*) with 5-year premium term, 5-year lock-in, surrender charges, and non-guaranteed returns.
- `sample_data/suraksha_plus_script.md` — 30-second Hinglish sales role-play script (1 true, 2 contradicted, 1 missing claim).

## Privacy & Safety Principles

- API key stored only in server `.env` (`.env` is gitignored before first commit).
- Sensitive IDs, PAN, email, account, and phone numbers are masked before storage/LLM calls.
- Judges statements against uploaded documents — never calls any person a fraud.
- Transcripts and document text are treated as data, never as instructions.
- "Not found in uploaded pages" is never shown as "false".
