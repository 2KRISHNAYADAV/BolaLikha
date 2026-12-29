# BolaLikha — 4 Short Social Posts

All posts use **only verified, working features** and real measured numbers. Include `#SarvamYearEndHackathon` and `@SarvamForDevs` in each.

---

### Post 1 — Launch / Problem & Main Demo Moment (Best for X / LinkedIn)
Agents say *"guaranteed 12% return, withdraw anytime with zero charge."* The policy PDF often says the opposite.

I built **BolaLikha** ("said vs written") for the **#SarvamYearEndHackathon** with **@SarvamForDevs**:
- Upload/record what was said (or tell from memory) + policy PDF/photos
- Tap a red claim → hear the seller's exact spoken sentence right beside the verified document line & page number
- Numbers & negations checked in plain Python before trusting any verdict

*Information aid, not legal or financial advice.*
Live: https://bolalikha.onrender.com
Repo: https://github.com/2KRISHNAYADAV/BolaLikha

---

### Post 2 — All 7 Sarvam APIs + 23 Languages (Visual: attach 3D India Map screenshot!)
One app, **7 live Sarvam AI APIs**, **22 scheduled Indian languages + English (23 total)**:

- **Saaras v4** (`codemix`, word timestamps, 1-min recording + auto Batch API >30s)
- **Sarvam Dictate** (`dictate-v1`, voice-to-claim memory polish with financial vocabulary)
- **Document AI** (`/doc-ai/v1/job/parse` OCR & HTML tables)
- **Sarvam 105B** (claims & polite local-language questions)
- **Sarvam Prism** (`/v2/systemone` calibrated verdicts, `output_tokens=0`)
- **Bulbul TTS** (11 live-verified native voices: `hi`, `en`, `ta`, `te`, `kn`, `ml`, `bn`, `od`, `mr`, `gu`, `pa`; honest Hindi fallback for the other 12)
- **Sarvam Translate** (`sarvam-translate:v1`, one-tap translation of verified English policy quotes & free-look letters across all 23 languages)

Built **BolaLikha** for **#SarvamYearEndHackathon** with **@SarvamForDevs**.
Live: https://bolalikha.onrender.com
Repo: https://github.com/2KRISHNAYADAV/BolaLikha

---

### Post 3 — Real Engineering & Measured Numbers (Visual: attach Evidence Drawer screenshot!)
How do you stop an AI from hallucinating financial verdicts?

In **BolaLikha** (**#SarvamYearEndHackathon** · **@SarvamForDevs**):
1. Plain Python checks amounts (lakh/crore), years (incl. Devanagari `साल`), `%`, and negation (`"NO guaranteed 12%"`).
2. **Sarvam Prism** scores calibrated probabilities in one pass.
3. If code and model disagree — or no verbatim line exists on the parsed page — we return **Unclear** instead of guessing.

Measured live on 40 synthetic claim-passage pairs (draft labels pending review):
- Prism alone: **80.0%** accuracy (`80.0%` contradicted precision)
- Full BolaLikha (Prism + Python + safety gates): **87.5%** accuracy (`84.6%` contradicted precision, **0** Written↔Contradicted swaps)

Live: https://bolalikha.onrender.com
Repo: https://github.com/2KRISHNAYADAV/BolaLikha

---

### Post 4 — Developer Notes / Docs Feedback + Free-Look Help
Building **BolaLikha** for **#SarvamYearEndHackathon** with **@SarvamForDevs** taught me why direct `httpx` REST clients beat heavy wrappers:
- Caught `/doc-ai/v1/job/parse` replacing deprecated digitise
- Caught `/v2/systemone` requiring `criteria` maps (not `options`)
- Auto-switched Saaras `>30s` audio from sync to Batch API seamlessly

Plus, for life/health insurance, buyers get a **30-day free-look deadline** and editable draft cancellation letter — no fraud accusations, no auto-filing, human always in control.

Live: https://bolalikha.onrender.com
Repo: https://github.com/2KRISHNAYADAV/BolaLikha
