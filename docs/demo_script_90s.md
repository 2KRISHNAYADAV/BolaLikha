# BolaLikha — 90-Second Hackathon Demo Script

**Track:** Save More Money · **Tagline:** *They said it. Is it written?*  
**Sample used:** Fictional 4-page *Suraksha Plus* PDF + ~27s Hinglish sales role-play recording (`sample_data/suraksha_plus_script.md`).  
*(Only features that are live and working today are included.)*

---

## Timing & Shot List

### `[0:00 – 0:12]` Hook & Landing Page
- **Show:** Live app (`https://bolalikha.onrender.com`).
- **Say:** *"Agents sell insurance and loans in Hindi or Tamil by making verbal promises — 'guaranteed 12% return, withdraw anytime with zero charge.' Buyers find out it isn't true only after the 30-day window closes. This is **BolaLikha**: they said it — is it written?"*
- **Action:** Click **Start Checking Now →**.

### `[0:12 – 0:22]` 3D India Language Map (23 Languages)
- **Show:** Zero-scroll light 3D India Map defaulting to **All 23 Languages**. Hover South/East/North-East states briefly, click **हिन्दी** (or **தமிழ்**).
- **Say:** *"Buyers tap their state across 22 scheduled Indian languages plus English — 11 with live Sarvam Bulbul voices, and all 23 supported for speech and translation."*

### `[0:22 – 0:36]` What Was Said + What Is Written
- **Show:** Step 2 (audio upload / up to 1-min mic recording + permission checkbox; note >30s auto-switches to Batch API; optional 30s **Dictate** button in memory mode) → Step 3 (1-click *Suraksha Plus* sample or upload `suraksha_plus.pdf`).
- **Say:** *"We upload the sales clip with permission — Saaras v4 transcribes codemix Hinglish with word timestamps, and auto-switches to the Batch API if it crosses 30 seconds. Document AI parses the policy PDF with tables and exact page numbers."*
- **Action:** Step 4 — briefly point to the 4 editable claims extracted by **Sarvam 105B**, then click **Confirm & Check Against Paper**.

### `[0:36 – 1:02]` ★ Main Demo Moment — Tap a Red Claim
- **Show:** Step 5 Verdict Report (green / red / amber / grey badges with icons + words). **Tap the red `12% guaranteed` claim** to open the **Evidence Drawer**.
- **Action:** Click **Play seller's sentence (`7.0s–9.5s`)**. Let the real spoken audio play and auto-pause! Then tap **Translate to हिन्दी** right under the English quote.
- **Say:** *"This is the moment that matters. Tap a red claim, and you hear the seller's exact sentence — right beside the verified verbatim line on **Page 2** saying there is **NO guaranteed 12% return**, with one-tap **Sarvam Translate** right underneath while keeping the original proof untouched. Plain Python checked the numbers and negation — not just an LLM. Sarvam Prism gave the calibrated verdict, and if code and model ever disagree, we return Unclear and show both values."*

### `[1:02 – 1:18]` Regional Voice Questions + 30-Day Free-Look Letter
- **Show:** Tap **🔊** on one seller question (real **Bulbul TTS** audio plays!). Open **30-Day Free-Look Letter**, enter `2026-12-15` → show deadline `2027-01-14` + draft letter + **Print / Save PDF** button.
- **Say:** *"Families hear calm follow-up questions read aloud in their own language, calculate the 30-day free-look deadline, and print or download an editable draft letter — never accusing anyone of fraud, never promising a refund."*

### `[1:18 – 1:30]` Real Engineering & Privacy Close
- **Show:** Switch back to repo `README.md` or bottom of report (**Delete & Reset** button + disclaimer).
- **Say:** *"7 live Sarvam APIs, 87.5% accuracy and 84.6% contradicted precision measured live on 40 pairs with zero cross-confusion between Written and Paper Says Otherwise, PII masked, and Delete & Reset wipes files instantly. BolaLikha — they said it, is it written?"*

---

## Pre-Recording Checklist
- Close unrelated browser tabs & silence notifications.
- Test mic volume and speakers so the **tap-to-play audio clip** and **Bulbul voice** record clearly.
- Keep `suraksha_plus.pdf` and your ~27s recording on your Desktop for fast picking.
- State clearly that *Suraksha Plus* is a **fictional** sample policy.
