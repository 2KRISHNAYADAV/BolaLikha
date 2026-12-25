import { useRef, useState } from "react";
import {
  Claim,
  ClaimType,
  LanguageCode,
  ReportResponse,
  VerdictLabel,
  createSession,
  deleteSession,
  runCheck,
  updateClaims,
  uploadAudio,
  uploadDocument,
} from "./api/client";

type Step = 1 | 2 | 3 | 4 | 5;

const CLAIM_TYPES: ClaimType[] = [
  "returns",
  "lock_in",
  "premium_term",
  "withdrawal",
  "charges",
  "compulsory",
  "other",
];

const VERDICT_META: Record<VerdictLabel, { icon: string; labelEn: string; labelHi: string; cls: string }> = {
  written: { icon: "✓", labelEn: "WRITTEN", labelHi: "कागज़ में लिखा है", cls: "verdict-green" },
  contradicted: { icon: "✕", labelEn: "PAPER SAYS OTHERWISE", labelHi: "कागज़ अलग बात कहता है", cls: "verdict-red" },
  not_found: { icon: "?", labelEn: "NOT FOUND IN UPLOADED PAGES", labelHi: "अपलोड पन्नों में नहीं मिला", cls: "verdict-amber" },
  unclear: { icon: "!", labelEn: "UNCLEAR", labelHi: "स्पष्ट नहीं है", cls: "verdict-grey" },
};

export default function App() {
  const [step, setStep] = useState<Step>(1);
  const [lang, setLang] = useState<LanguageCode>("hi");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [permissionOk, setPermissionOk] = useState(false);
  const [audioMode, setAudioMode] = useState<"upload" | "memory">("upload");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [memoryText, setMemoryText] = useState("");
  const [useBatch, setUseBatch] = useState(false);
  const [docFiles, setDocFiles] = useState<File[]>([]);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const hi = lang === "hi";

  async function handleStart(chosenLang: LanguageCode) {
    setError(null);
    setLang(chosenLang);
    setLoading(chosenLang === "hi" ? "शुरू हो रहा है..." : "Starting session...");
    try {
      const s = await createSession(chosenLang);
      setSessionId(s.id);
      setStep(2);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(null);
    }
  }

  async function toggleRecording() {
    setError(null);
    if (recording && mediaRef.current) {
      mediaRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioFile(new File([blob], "recording.webm", { type: "audio/webm" }));
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setError(hi ? "माइक्रोफ़ोन की अनुमति नहीं मिली। फ़ाइल अपलोड करें।" : "Could not access microphone. Upload a file instead.");
    }
  }

  async function handleAudioSubmit() {
    if (!sessionId) return;
    setError(null);
    if (audioMode === "upload") {
      if (!permissionOk) {
        setError(hi ? "कृपया रिकॉर्डिंग उपयोग की अनुमति की पुष्टि करें।" : "Please confirm you have permission to use this recording.");
        return;
      }
      if (!audioFile) {
        setError(hi ? "कृपया ऑडियो चुनें या रिकॉर्ड करें।" : "Please choose or record an audio file.");
        return;
      }
    } else if (!memoryText.trim()) {
      setError(hi ? "कृपया लिखें कि आपसे क्या कहा गया था।" : "Please enter what you remember being told.");
      return;
    }

    setLoading(hi ? "ऑडियो सुना और समझा जा रहा है..." : "Transcribing and extracting claims...");
    try {
      const res = await uploadAudio(sessionId, {
        file: audioMode === "upload" ? audioFile ?? undefined : undefined,
        memoryText: audioMode === "memory" ? memoryText : undefined,
        source: audioMode === "memory" ? "memory" : "recording",
        permissionConfirmed: permissionOk,
        useBatch,
      });
      setTranscript(res.transcript_text);
      setClaims(res.claims);
      setStep(3);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(null);
    }
  }

  async function handleDocSubmit() {
    if (!sessionId) return;
    setError(null);
    if (docFiles.length === 0) {
      setError(hi ? "कृपया PDF या फ़ोटो अपलोड करें।" : "Please upload a PDF or image (max 10 pages).");
      return;
    }
    setLoading(hi ? "दस्तावेज़ पढ़ा जा रहा है (Document AI)..." : "Reading document pages with Document AI...");
    try {
      await uploadDocument(sessionId, docFiles, "en-IN");
      setStep(4);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(null);
    }
  }

  function editClaim(id: string, patch: Partial<Claim>) {
    setClaims((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  function removeClaim(id: string) {
    setClaims((prev) => prev.filter((c) => c.id !== id));
  }

  function addBlankClaim() {
    setClaims((prev) => [
      ...prev,
      {
        id: `c_user_${Date.now()}`,
        text_original: "",
        text_english: "",
        type: "other",
        numbers: [],
        audio_start: null,
        audio_end: null,
        source: audioMode === "memory" ? "memory" : "recording",
      },
    ]);
  }

  async function handleConfirmAndCheck() {
    if (!sessionId) return;
    setError(null);
    const valid = claims.filter((c) => c.text_original.trim() || c.text_english.trim());
    if (valid.length === 0) {
      setError(hi ? "कम से कम एक दावा जोड़ें।" : "Please keep or add at least one claim.");
      return;
    }
    setLoading(hi ? "कागज़ से मिलान हो रहा है..." : "Checking each claim against the document...");
    try {
      await updateClaims(sessionId, valid);
      const rep = await runCheck(sessionId);
      setReport(rep);
      setStep(5);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(null);
    }
  }

  async function handleResetAndDelete() {
    setError(null);
    if (sessionId) {
      try {
        await deleteSession(sessionId);
      } catch {
        // Ignore if already deleted
      }
    }
    setSessionId(null);
    setPermissionOk(false);
    setAudioFile(null);
    setMemoryText("");
    setDocFiles([]);
    setTranscript(null);
    setClaims([]);
    setReport(null);
    setStep(1);
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div>
          <h1>BolaLikha</h1>
          <p className="tagline">{hi ? "जो कहा गया, क्या वह कागज़ में लिखा है?" : "They said it. Is it written?"}</p>
        </div>
        {sessionId && (
          <button className="btn-ghost" onClick={handleResetAndDelete}>
            {hi ? "डेटा हटाएं" : "Delete & Reset"}
          </button>
        )}
      </header>

      <div className="progress" aria-label="Progress">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={n <= step ? "dot active" : "dot"}>
            {n}
          </span>
        ))}
      </div>

      {error && (
        <div className="banner banner-error" role="alert">
          {error}
        </div>
      )}
      {loading && (
        <div className="banner banner-loading" role="status">
          {loading}
        </div>
      )}

      {step === 1 && (
        <section className="card">
          <h2>Choose language / भाषा चुनें</h2>
          <p className="muted">
            Check spoken promises about insurance, loans, or deposits against the written paper.
          </p>
          <div className="stack">
            <button className="btn-primary" disabled={!!loading} onClick={() => handleStart("hi")}>
              हिन्दी में शुरू करें
            </button>
            <button className="btn-secondary" disabled={!!loading} onClick={() => handleStart("en")}>
              Continue in English
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="card">
          <h2>{hi ? "1. क्या कहा गया था?" : "1. What was said?"}</h2>
          <div className="tabs">
            <button
              className={audioMode === "upload" ? "tab active" : "tab"}
              onClick={() => setAudioMode("upload")}
            >
              {hi ? "ऑडियो अपलोड / रिकॉर्ड" : "Upload / Record Audio"}
            </button>
            <button
              className={audioMode === "memory" ? "tab active" : "tab"}
              onClick={() => setAudioMode("memory")}
            >
              {hi ? "याददाश्त से बताएं" : "Tell from memory"}
            </button>
          </div>

          {audioMode === "upload" ? (
            <div className="stack">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={permissionOk}
                  onChange={(e) => setPermissionOk(e.target.checked)}
                />
                <span>
                  {hi
                    ? "मैं पुष्टि करता/करती हूँ कि मेरे पास इस रिकॉर्डिंग का उपयोग करने की अनुमति है।"
                    : "I confirm I have permission to use this recording."}
                </span>
              </label>

              <button className="btn-secondary" type="button" onClick={toggleRecording}>
                {recording ? (hi ? "रिकॉर्डिंग रोकें ■" : "Stop Recording ■") : (hi ? "अभी रिकॉर्ड करें ●" : "Record Audio ●")}
              </button>

              <label className="file-box">
                <span>{hi ? "या फ़ाइल चुनें (WAV, MP3, M4A, OGG, WebM)" : "Or pick a file (WAV, MP3, M4A, OGG, WebM)"}</span>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)}
                />
              </label>
              {audioFile && <p className="muted">Selected: {audioFile.name}</p>}

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={useBatch}
                  onChange={(e) => setUseBatch(e.target.checked)}
                />
                <span>
                  {hi
                    ? "ऑडियो 30 सेकंड से लंबा है (स्पीकर अलग करने वाला बैच मोड)"
                    : "Audio is longer than 30 seconds (batch mode with speaker separation)"}
                </span>
              </label>
            </div>
          ) : (
            <div className="stack">
              <p className="muted">
                {hi
                  ? "यह आपकी याददाश्त के रूप में चिह्नित रहेगा।"
                  : "This will be clearly labelled as your recollection."}
              </p>
              <textarea
                rows={5}
                value={memoryText}
                onChange={(e) => setMemoryText(e.target.value)}
                placeholder={
                  hi
                    ? "जैसे: एजेंट ने कहा था कि 12% गारंटीड रिटर्न मिलेगा और 1 साल बाद पूरा पैसा बिना चार्ज निकल जाएगा।"
                    : "Example: The agent said returns are guaranteed at 12% and I can withdraw the full money after 1 year with zero charge."
                }
              />
            </div>
          )}

          <button className="btn-primary" disabled={!!loading} onClick={handleAudioSubmit}>
            {hi ? "आगे बढ़ें" : "Extract Claims & Continue"}
          </button>
        </section>
      )}

      {step === 3 && (
        <section className="card">
          <h2>{hi ? "2. दस्तावेज़ अपलोड करें" : "2. Upload the document"}</h2>
          <p className="muted">
            {hi ? "PDF, JPG या PNG (अधिकतम 10 पन्ने)" : "Upload PDF, JPG, or PNG (maximum 10 pages)."}
          </p>
          <label className="file-box">
            <span>{hi ? "फ़ाइल चुनें" : "Choose PDF or photo(s)"}</span>
            <input
              type="file"
              accept=".pdf,image/png,image/jpeg"
              multiple
              onChange={(e) => setDocFiles(Array.from(e.target.files ?? []))}
            />
          </label>
          {docFiles.length > 0 && (
            <ul className="file-list">
              {docFiles.map((f) => (
                <li key={f.name}>{f.name}</li>
              ))}
            </ul>
          )}
          <button className="btn-primary" disabled={!!loading} onClick={handleDocSubmit}>
            {hi ? "कागज़ पढ़ें" : "Read Document"}
          </button>
        </section>
      )}

      {step === 4 && (
        <section className="card">
          <h2>{hi ? "3. सुने गए दावों की पुष्टि करें" : "3. Confirm the claims"}</h2>
          {transcript && (
            <details className="transcript-box">
              <summary>{hi ? "ट्रांसक्रिप्ट देखें" : "View transcript"}</summary>
              <p>{transcript}</p>
            </details>
          )}
          {claims.length === 0 && (
            <p className="muted">{hi ? "कोई दावा नहीं मिला। नीचे नया जोड़ें।" : "No claims extracted. Add one below."}</p>
          )}
          <div className="stack">
            {claims.map((c, idx) => (
              <div key={c.id} className="claim-edit">
                <div className="claim-edit-head">
                  <strong>#{idx + 1}</strong>
                  <span className="badge">{c.source === "memory" ? "Memory" : "Recording"}</span>
                  <button className="btn-danger-sm" onClick={() => removeClaim(c.id)}>
                    {hi ? "हटाएं" : "Delete"}
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={c.text_original}
                  onChange={(e) => editClaim(c.id, { text_original: e.target.value })}
                  placeholder="Spoken claim"
                />
                <input
                  type="text"
                  value={c.text_english}
                  onChange={(e) => editClaim(c.id, { text_english: e.target.value })}
                  placeholder="English meaning"
                />
                <select
                  value={c.type}
                  onChange={(e) => editClaim(c.id, { type: e.target.value as ClaimType })}
                >
                  {CLAIM_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="stack">
            <button className="btn-secondary" type="button" onClick={addBlankClaim}>
              + {hi ? "दावा जोड़ें" : "Add Claim"}
            </button>
            <button className="btn-primary" disabled={!!loading} onClick={handleConfirmAndCheck}>
              {hi ? "कागज़ से जाँच करें" : "Confirm & Check Against Paper"}
            </button>
          </div>
        </section>
      )}

      {step === 5 && report && (
        <section className="card">
          <h2>{hi ? "4. जाँच रिपोर्ट" : "4. Evidence Report"}</h2>
          <p className="muted">
            {hi
              ? `${report.document_pages} पन्नों की जाँच की गई।`
              : `Checked against ${report.document_pages} uploaded page(s).`}
          </p>

          <div className="stack">
            {report.verdicts.map((v) => {
              const meta = VERDICT_META[v.verdict];
              return (
                <article key={v.claim_id} className={`verdict-card ${meta.cls}`}>
                  <div className="verdict-pill">
                    <span aria-hidden="true">{meta.icon}</span>{" "}
                    <strong>{hi ? meta.labelHi : meta.labelEn}</strong>
                  </div>
                  <p className="claim-quote">"{v.claim_text_original}"</p>
                  <p className="reason">{v.reason}</p>
                  {v.evidence && (
                    <blockquote className="evidence-box">
                      <span className="page-tag">Page {v.evidence.page_num}</span>
                      <p>{v.evidence.quote}</p>
                    </blockquote>
                  )}
                  {v.number_check && v.number_check.status !== "not_applicable" && (
                    <p className="meta-small">
                      Number check: <strong>{v.number_check.status}</strong>
                      {v.number_check.claim_values.length > 0 && ` (said: ${v.number_check.claim_values.join(", ")})`}
                    </p>
                  )}
                  {v.probability !== null && (
                    <p className="meta-small">Model probability: {Math.round(v.probability * 100)}%</p>
                  )}
                  {v.audio_start !== null && v.audio_end !== null && (
                    <p className="meta-small">
                      Audio time: {v.audio_start.toFixed(1)}s – {v.audio_end.toFixed(1)}s
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          {report.questions.length > 0 && (
            <div className="questions-box">
              <h3>{hi ? "विक्रेता से पूछने वाले सवाल" : "Questions to ask the seller"}</h3>
              <ul>
                {report.questions.map((q, i) => (
                  <li key={i}>
                    <strong>{q.question_hindi}</strong>
                    <div className="muted">{q.question_english}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button className="btn-secondary" onClick={() => setStep(4)}>
            {hi ? "दावे संपादित करें" : "Edit Claims & Re-check"}
          </button>
        </section>
      )}

      <footer className="disclaimer">
        This is an information aid, not legal or financial advice.
      </footer>
    </div>
  );
}
