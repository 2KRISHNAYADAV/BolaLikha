# Sarvam AI Product Feedback (BolaLikha — Year-End Hackathon 2026)

*Ready to paste into the hackathon product feedback form (10 leaderboard points). Every item below was encountered live while building BolaLikha across all 7 APIs.*

---

## What Worked Great
1. **Saaras v4 (`mode="codemix"`, `timestamp_granularity="word"`):** Accurately transcribed Hinglish mixing Devanagari and English financial terms (`"guaranteed 12% return"`, `"₹50,000"`) with crisp word timestamps — enabled our tap-to-play evidence clip feature on the first try.
2. **Sarvam Prism (`POST /v2/systemone`):** Fast, calibrated, single-pass classification (`output_tokens: 0`) — running all 40 evaluation pairs live took only **11 seconds** total, with multi-question support (`verdict` + `passage_index`) in one request!
3. **Document AI (`POST /doc-ai/v1/job/parse`):** Clean reading order and accurate HTML `<table>` extraction on our 4-page multi-table policy PDF.
4. **Bulbul TTS:** Reliable voice synthesis across **all 11 voice-enabled languages** (`hi`, `en`, `ta`, `te`, `kn`, `ml`, `bn`, `od`, `mr`, `gu`, `pa`) on the first run.
5. **Sarvam Translate (`POST /translate`, `sarvam-translate:v1`):** Fast, clean formal translations across Hindi (`hi-IN`), Tamil (`ta-IN`), and Assamese (`as-IN`) with `numerals_format="international"` preserving `10%` and `12%` cleanly for financial quotes.
6. **Sarvam Dictate (`POST /v2/dictate`, `dictate-v1`):** Removed filler `"Um,"`, normalized `"12 percent" → "12%"`, and accurately applied custom phonetic vocabulary (`सुरक्षा प्लस → Suraksha Plus`, `लॉक-इन → lock-in`), returning explicit `corrections[]`.

## Specific Issues / Docs Suggestions Found
1. **Document AI endpoint naming & JSON key consistency:**
   - References/prompts still circulate `/doc-ai/v1/job/digitise`, which does not exist (current route is `POST /doc-ai/v1/job/parse`, though status/results still return `pipeline: "digitise"` / `type: "digitise"`). Adding a short migration callout at the top of the Quickstart and unifying `page_num` vs `page_number` and `filename` vs `document_ref` across all doc examples would save builders time.
2. **Sarvam Prism `criteria` vs `options`:**
   - Some search snippets/examples mention `options` on `type: "choice"`, but live `POST /v2/systemone` returns HTTP `422` requiring **`criteria`** (`{option_id: description}`). Highlighting `criteria` prominently (and showing a complete raw REST `curl` JSON example alongside the Python SDK) would prevent that 422.
3. **Saaras Batch API word-level timestamps:**
   - Sync `/speech-to-text` supports `timestamp_granularity="word"` cleanly (returned 31 word timestamps on our sample). Batch `/speech-to-text/job/v1` with `with_timestamps=True` returned coarse chunks (2 entries) on a 668 KB MP3. Clear docs on exact `timestamp_granularity="word"` support in Batch JSON `job_parameters` would help long-call audio apps align individual sentences accurately.
4. **Bulbul v4-flash regional voice coverage:**
   - `bulbul:v4-flash` gives great Hindi personas (`simran_hi_conversation`), but Malayalam (`ml-IN`) and Odia (`od-IN`) required falling back to `bulbul:v3`. Adding a clear model×language compatibility matrix table on the TTS Voices page (plus listing recommended default speakers per language) would make pan-India apps effortless.
5. **Dictate API `model` & `vocabulary` schema mismatch:**
   - Docs snippets show `model=dictate` and string arrays (`["term"]`), whereas live `POST /v2/dictate` rejects both with HTTP `400`, requiring `model="dictate-v1"` (or dated snapshots) and `vocabulary` as JSON objects (`[{"word": "term"}]`). Aligning the Quickstart cURL example with the live schema saves immediate trial-and-error.

## Overall Experience
Building with all 7 Sarvam APIs in one cohesive Indian-language app felt cohesive, fast, and genuinely built for real India (especially code-mixed speech, domain-specific dictation, regional voices, and 23-language translation).
