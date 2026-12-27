import { useEffect, useRef, useState } from "react";
import {
  Claim,
  ClaimType,
  LanguageCode,
  ReportResponse,
  VerdictItem,
  createSession,
  deleteSession,
  runCheck,
  speakText,
  updateClaims,
  uploadAudio,
  uploadDocument,
} from "./api/client";
import EvidenceDrawer from "./components/EvidenceDrawer";
import FreeLookPanel from "./components/FreeLookPanel";
import IndiaLanguageMap3D from "./components/IndiaLanguageMap3D";
import LandingPage from "./components/LandingPage";
import LiveSoundWave from "./components/LiveSoundWave";
import SilkWave from "./components/SilkWave";
import {
  LANGUAGE_OPTIONS,
  STEP_LABELS_EN,
  STEP_LABELS_HI,
  TAGLINES,
  VERDICT_CLASSES,
  VERDICT_ICONS,
  getLangOption,
  getVerdictLabel,
} from "./i18n/languages";

type Step = 0 | 1 | 2 | 3 | 4 | 5;

const CLAIM_TYPES: ClaimType[] = [
  "returns",
  "lock_in",
  "premium_term",
  "withdrawal",
  "charges",
  "compulsory",
  "other",
];

export default function App() {
  const [step, setStep] = useState<Step>(0);
  const [stepDir, setStepDir] = useState<"fwd" | "back">("fwd");
  const [lang, setLang] = useState<LanguageCode>("hi");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [permissionOk, setPermissionOk] = useState(false);
  const [audioMode, setAudioMode] = useState<"upload" | "memory">("upload");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [memoryText, setMemoryText] = useState("");
  const [useBatch, setUseBatch] = useState(false);
  const [docFiles, setDocFiles] = useState<File[]>([]);
  const [docLanguage, setDocLanguage] = useState("en-IN");
  const [transcript, setTranscript] = useState<string | null>(null);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [selectedVerdict, setSelectedVerdict] = useState<VerdictItem | null>(null);
  const [showFreeLook, setShowFreeLook] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [liveStream, setLiveStream] = useState<MediaStream | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsUrlRef = useRef<string | null>(null);

  const goStep = (next: Step) => {
    setStepDir(next >= step ? "fwd" : "back");
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (!recording) {
      setRecordSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordSeconds((s) => {
        const next = s + 1;
        if (next >= 30) setUseBatch(true);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  const hi = lang === "hi";
  const langInfo = getLangOption(lang);
  const stepLabels = hi ? STEP_LABELS_HI : STEP_LABELS_EN;

  useEffect(() => {
    return () => {
      if (ttsUrlRef.current) URL.revokeObjectURL(ttsUrlRef.current);
    };
  }, []);

  async function handleStart(chosenLang: LanguageCode) {
    setError(null);
    setLang(chosenLang);
    setLoading(chosenLang === "hi" ? "शुरू हो रहा है..." : "Starting session...");
    try {
      const s = await createSession(chosenLang);
      setSessionId(s.id);
      goStep(2);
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
      setLiveStream(stream);
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const mime = rec.mimeType || "audio/webm";
        const ext = mime.includes("mp4") ? ".mp4" : mime.includes("ogg") ? ".ogg" : ".webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        setAudioFile(new File([blob], `recording${ext}`, { type: mime }));
        stream.getTracks().forEach((t) => t.stop());
        setLiveStream(null);
      };
      mediaRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setError(
        hi
          ? "माइक्रोफ़ोन की अनुमति नहीं मिली। फ़ाइल अपलोड करें।"
          : "Could not access microphone. Upload a file instead."
      );
    }
  }

  async function handleAudioSubmit() {
    if (!sessionId) return;
    setError(null);
    if (audioMode === "upload") {
      if (!permissionOk) {
        setError(
          hi
            ? "कृपया रिकॉर्डिंग उपयोग की अनुमति की पुष्टि करें।"
            : "Please confirm you have permission to use this recording."
        );
        return;
      }
      if (!audioFile) {
        setError(
          hi ? "कृपया ऑडियो चुनें या रिकॉर्ड करें।" : "Please choose or record an audio file."
        );
        return;
      }
    } else if (!memoryText.trim()) {
      setError(
        hi ? "कृपया लिखें कि आपसे क्या कहा गया था।" : "Please enter what you remember being told."
      );
      return;
    }

    setLoading(
      hi ? "ऑडियो सुना और दावे निकाले जा रहे हैं..." : "Transcribing and extracting claims..."
    );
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
      goStep(3);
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
      setError(
        hi ? "कृपया PDF या फ़ोटो अपलोड करें।" : "Please upload a PDF or image (max 150 pages)."
      );
      return;
    }
    setLoading(
      hi ? "दस्तावेज़ पढ़ा जा रहा है (Document AI)..." : "Reading document pages with Document AI..."
    );
    try {
      await uploadDocument(sessionId, docFiles, docLanguage);
      goStep(4);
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
    setLoading(
      hi ? "नंबर और कागज़ से मिलान हो रहा है..." : "Checking numbers and evidence against the paper..."
    );
    try {
      await updateClaims(sessionId, valid);
      const rep = await runCheck(sessionId);
      setReport(rep);
      setSelectedVerdict(null);
      goStep(5);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(null);
    }
  }

  async function handlePlayLocal(text: string, key: string) {
    if (!sessionId) return;
    setTtsError(null);
    setSpeakingKey(key);
    try {
      // Use native Bulbul voice when supported; fall back cleanly to hi-IN.
      const ttsCode = langInfo.ttsSupported ? langInfo.bcp47 : "hi-IN";
      const blob = await speakText(sessionId, text, ttsCode);
      if (ttsUrlRef.current) URL.revokeObjectURL(ttsUrlRef.current);
      const url = URL.createObjectURL(blob);
      ttsUrlRef.current = url;
      const audio = ttsAudioRef.current ?? new Audio();
      ttsAudioRef.current = audio;
      audio.src = url;
      audio.onended = () => setSpeakingKey(null);
      await audio.play();
    } catch (e) {
      setSpeakingKey(null);
      setTtsError((e as Error).message);
    }
  }

  async function handleResetAndDelete() {
    setError(null);
    setTtsError(null);
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
    }
    if (ttsUrlRef.current) {
      URL.revokeObjectURL(ttsUrlRef.current);
      ttsUrlRef.current = null;
    }
    if (sessionId) {
      try {
        await deleteSession(sessionId);
      } catch {
        // Already removed or unreachable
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
    setSelectedVerdict(null);
    setShowFreeLook(false);
    setSpeakingKey(null);
    goStep(1);
  }

  if (step === 0) {
    return <LandingPage onLaunch={() => goStep(1)} />;
  }

  const counts = report
    ? {
        written: report.verdicts.filter((v) => v.verdict === "written").length,
        contradicted: report.verdicts.filter((v) => v.verdict === "contradicted").length,
        not_found: report.verdicts.filter((v) => v.verdict === "not_found").length,
        unclear: report.verdicts.filter((v) => v.verdict === "unclear").length,
      }
    : null;

  return (
    <div className={step === 1 ? "app-aura-bg app-viewport-lock" : "app-aura-bg"}>
      <div className={step === 1 ? "shell shell-map-fit" : "shell"}>
        <header className={step === 1 ? "topbar topbar-compact" : "topbar"}>
          <div className={step === 1 ? "topbar-brand-inline" : undefined}>
            <button
              type="button"
              className="brand-home-btn"
              onClick={() => goStep(0)}
              aria-label="Back to BolaLikha home"
            >
              <span className="brand-wordmark">BolaLikha</span>
              <span className="brand-divider" aria-hidden="true">×</span>
              <img
                src="/sarvam-logo.png"
                alt="Sarvam AI"
                className="sarvam-logo sarvam-logo-dark"
              />
            </button>
            {step !== 1 && <p className="tagline">{TAGLINES[lang]}</p>}
          </div>

          {step === 1 && (
            <nav className="progress progress-inline" aria-label="Progress">
              {stepLabels.map((label, idx) => {
                const n = idx + 1;
                const isCurrent = n === 1;
                return (
                  <div key={label} className={isCurrent ? "step-pill current" : "step-pill"}>
                    <span className="step-num">{n}</span>
                    <span className="step-txt">{label}</span>
                  </div>
                );
              })}
            </nav>
          )}

          <div className="topbar-actions">
            {step > 1 && <span className="lang-chip">{langInfo.nameNative}</span>}
            {sessionId && (
              <button className="btn-ghost" onClick={handleResetAndDelete}>
                {hi ? "डेटा हटाएं" : "Delete & Reset"}
              </button>
            )}
          </div>
        </header>

        {step !== 1 && (
          <nav className="progress" aria-label="Progress">
            <div className="progress-track" aria-hidden="true">
              <div className="progress-fill" style={{ width: `${((step - 1) / 4) * 100}%` }} />
            </div>
            {stepLabels.map((label, idx) => {
              const n = idx + 1;
              const isDone = n < step;
              const isCurrent = n === step;
              return (
                <div
                  key={label}
                  className={`step-pill${isDone ? " done" : ""}${isCurrent ? " current" : ""}`}
                >
                  <span className="step-num">{isDone ? "✓" : n}</span>
                  <span className="step-txt">{label}</span>
                </div>
              );
            })}
          </nav>
        )}

        {error && (
          <div className="banner banner-error banner-anim" role="alert">
            <span aria-hidden="true">⚠</span> {error}
          </div>
        )}
        {loading && (
          <div className="loading-card" role="status" aria-live="polite">
            <div className="loading-row">
              <span className="spinner" aria-hidden="true" />
              <span>{loading}</span>
            </div>
            <div className="shimmer-track" aria-hidden="true">
              <div className="shimmer-bar" />
            </div>
          </div>
        )}

        {step === 1 && (
          <section key="step-1" className={`card map-card step-enter-${stepDir}`}>
            <IndiaLanguageMap3D disabled={!!loading} onSelect={handleStart} />
          </section>
        )}

        {step === 2 && (
          <section key="step-2" className={`card step-enter-${stepDir}`}>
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

                {recording && <LiveSoundWave active={recording} stream={liveStream} height={58} />}

                <button
                  className={recording ? "btn-recording" : "btn-secondary"}
                  type="button"
                  onClick={toggleRecording}
                >
                  {recording ? (
                    <span className="rec-live-wrap">
                      <span className="rec-dot" aria-hidden="true" />
                      <span className="wave-eq" aria-hidden="true">
                        <i /><i /><i /><i /><i />
                      </span>
                      <span>
                        {hi ? "रोकें" : "Stop"} · 00:{String(recordSeconds % 60).padStart(2, "0")}
                      </span>
                      {recordSeconds > 30 && (
                        <span className="rec-hint">({hi ? "बैच मोड चालू करें" : "tick batch"})</span>
                      )}
                    </span>
                  ) : hi ? (
                    "अभी रिकॉर्ड करें ●"
                  ) : (
                    "Record Audio ●"
                  )}
                </button>

                <label className="file-box">
                  <span>
                    {hi
                      ? "या फ़ाइल चुनें (WAV, MP3, M4A, OGG, WebM)"
                      : "Or pick a file (WAV, MP3, M4A, OGG, WebM)"}
                  </span>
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
                      ? "ऑडियो 30 सेकंड से लंबा है तो बैच मोड अपने-आप चालू होगा (स्पीकर अलग करने के लिए टिक करें)"
                      : "Longer than 30s auto-switches to Batch API (tick upfront to separate speakers)"}
                  </span>
                </label>
              </div>
            ) : (
              <div className="stack">
                <p className="muted">
                  {hi
                    ? "यह आपकी याददाश्त के रूप में स्पष्ट चिह्नित रहेगा।"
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

            <button className="btn-primary" disabled={!!loading || recording} onClick={handleAudioSubmit}>
              {recording
                ? hi
                  ? "पहले रिकॉर्डिंग रोकें"
                  : "Stop recording first"
                : hi
                  ? "आगे बढ़ें"
                  : "Extract Claims & Continue"}
            </button>
          </section>
        )}

        {step === 3 && (
          <section key="step-3" className={`card step-enter-${stepDir}`}>
            <h2>{hi ? "2. दस्तावेज़ अपलोड करें" : "2. Upload the document"}</h2>
            <p className="muted">
              {hi ? "PDF, JPG या PNG (अधिकतम 150 पन्ने)" : "Upload PDF, JPG, or PNG (maximum 150 pages)."}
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
            <label className="field-label">
              <span>
                {hi ? "दस्तावेज़ किस भाषा में है?" : "Document language (choose if not English)"}
              </span>
              <select value={docLanguage} onChange={(e) => setDocLanguage(e.target.value)}>
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.bcp47} value={l.bcp47}>
                    {l.nameEnglish} — {l.nameNative} ({l.bcp47})
                  </option>
                ))}
              </select>
            </label>
            <button className="btn-primary" disabled={!!loading} onClick={handleDocSubmit}>
              {hi ? "कागज़ पढ़ें" : "Read Document"}
            </button>
            <button
              className="btn-ghost-wide"
              type="button"
              disabled={!!loading}
              onClick={() => goStep(2)}
            >
              ← {hi ? "वापस जाएं" : "Back to Audio"}
            </button>
          </section>
        )}

        {step === 4 && (
          <section key="step-4" className={`card step-enter-${stepDir}`}>
            <h2>{hi ? "3. सुने गए दावों की पुष्टि करें" : "3. Confirm the claims"}</h2>
            {transcript && (
              <details className="transcript-box">
                <summary>{hi ? "ट्रांसक्रिप्ट देखें" : "View transcript"}</summary>
                <p>{transcript}</p>
              </details>
            )}
            {claims.length === 0 && (
              <p className="muted">
                {hi ? "कोई दावा नहीं मिला। नीचे नया जोड़ें।" : "No claims extracted. Add one below."}
              </p>
            )}
            <div className="stack">
              {claims.map((c, idx) => (
                <div
                  key={c.id}
                  className="claim-edit item-stagger"
                  style={{ animationDelay: `${Math.min(idx * 40, 240)}ms` }}
                >
                  <div className="claim-edit-head">
                    <strong>#{idx + 1}</strong>
                    <span className="badge">
                      {c.source === "memory"
                        ? hi
                          ? "याददाश्त"
                          : "Recollection"
                        : hi
                          ? "रिकॉर्डिंग"
                          : "Recording"}
                    </span>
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
              <button
                className="btn-ghost-wide"
                type="button"
                disabled={!!loading}
                onClick={() => goStep(3)}
              >
                ← {hi ? "दस्तावेज़ बदलें" : "Back to Document"}
              </button>
            </div>
          </section>
        )}

        {step === 5 && report && sessionId && (
          <section key="step-5" className={`card step-enter-${stepDir}`}>
            <div>
              <h2>{hi ? "4. जाँच रिपोर्ट" : "4. Evidence Report"}</h2>
              <p className="muted">
                {hi
                  ? `${report.document_pages} पन्नों की जाँच की गई। ऑडियो और सबूत देखने के लिए किसी भी दावे पर टैप करें।`
                  : `Checked against ${report.document_pages} page(s). Tap any claim to hear audio & inspect the exact line.`}
              </p>
            </div>

            {counts && (
              <div className="summary-strip" aria-label="Verdict counts">
                <span className="sum-chip verdict-green">✓ {counts.written}</span>
                <span className="sum-chip verdict-red">✕ {counts.contradicted}</span>
                <span className="sum-chip verdict-amber">? {counts.not_found}</span>
                <span className="sum-chip verdict-grey">! {counts.unclear}</span>
              </div>
            )}

            <div className="stack">
              {report.verdicts.map((v, idx) => {
                const vIcon = VERDICT_ICONS[v.verdict];
                const vLabel = getVerdictLabel(v.verdict, lang);
                const vCls = VERDICT_CLASSES[v.verdict];
                return (
                  <button
                    key={v.claim_id}
                    type="button"
                    className={`verdict-card item-stagger ${vCls}`}
                    style={{ animationDelay: `${Math.min(idx * 55, 320)}ms` }}
                    onClick={() => setSelectedVerdict(v)}
                  >
                    <div className="verdict-top">
                      <span className="verdict-pill">
                        <span aria-hidden="true">{vIcon}</span> <strong>{vLabel}</strong>
                      </span>
                      {v.evidence && <span className="page-pill">p.{v.evidence.page_num}</span>}
                    </div>
                    <p className="claim-quote">“{v.claim_text_original}”</p>
                    <p className="reason">{v.reason}</p>
                    <div className="verdict-footer">
                      <span className="meta-small">
                        {v.audio_start !== null && v.audio_end !== null
                          ? `🎧 ${v.audio_start.toFixed(1)}s–${v.audio_end.toFixed(1)}s`
                          : v.source === "memory"
                            ? hi
                              ? "याददाश्त"
                              : "Recollection"
                            : hi
                              ? "रिकॉर्डिंग"
                              : "Recording"}
                      </span>
                      <span className="tap-cue">
                        {hi ? "सबूत देखें →" : "Tap for proof →"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {report.questions.length > 0 && (
              <div className="questions-box">
                <div className="ev-section-head">
                  <h3>{hi ? "विक्रेता से पूछने वाले सवाल" : "Questions to ask the seller"}</h3>
                  <button
                    className="btn-secondary btn-sm"
                    type="button"
                    disabled={speakingKey === "all_q"}
                    onClick={() =>
                      handlePlayLocal(
                        report.questions
                          .map((q) =>
                            langInfo.ttsSupported
                              ? q.question_local || q.question_hindi || q.question_english
                              : q.question_hindi || q.question_english
                          )
                          .join(" "),
                        "all_q"
                      )
                    }
                  >
                    {speakingKey === "all_q"
                      ? hi
                        ? "चल रहा है..."
                        : "Loading..."
                      : `🔊 ${
                          hi
                            ? "सब सुनें"
                            : langInfo.ttsSupported
                              ? `Read all in ${langInfo.nameEnglish}`
                              : "Read all in Hindi"
                        }`}
                  </button>
                </div>
                {!langInfo.ttsSupported && (
                  <p className="meta-small muted">
                    Questions are written in {langInfo.nameEnglish}; voice playback uses Hindi (Bulbul TTS currently covers 11 voices).
                  </p>
                )}
                {ttsError && <p className="meta-small text-red">{ttsError}</p>}
                <ul className="q-list">
                  {report.questions.map((q, i) => {
                    const key = `q_${i}`;
                    const localQ = q.question_local || q.question_hindi || q.question_english;
                    const speakTextVal = langInfo.ttsSupported
                      ? localQ
                      : q.question_hindi || q.question_english;
                    return (
                      <li key={i} className="q-item">
                        <div>
                          <strong>{localQ}</strong>
                          {localQ !== q.question_english && (
                            <div className="muted meta-small">{q.question_english}</div>
                          )}
                        </div>
                        <button
                          className="btn-speak"
                          type="button"
                          disabled={speakingKey === key}
                          onClick={() => handlePlayLocal(speakTextVal, key)}
                          aria-label={
                            langInfo.ttsSupported
                              ? `Play in ${langInfo.nameEnglish}`
                              : "Play in Hindi"
                          }
                        >
                          {speakingKey === key ? "…" : "🔊"}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <button
              className="btn-secondary"
              type="button"
              onClick={() => setShowFreeLook((s) => !s)}
            >
              {showFreeLook
                ? hi
                  ? "फ़्री-लुक पत्र छुपाएं"
                  : "Hide Free-Look Letter"
                : hi
                  ? "जीवन / स्वास्थ्य बीमा: 30-दिन फ़्री-लुक पत्र"
                  : "Life / Health Insurance: 30-Day Free-Look Letter"}
            </button>

            {showFreeLook && (
              <div className="panel-reveal">
                <FreeLookPanel sessionId={sessionId} hi={hi} lang={lang} />
              </div>
            )}

            <div className="report-action-row">
              <button
                className="btn-secondary btn-sm"
                type="button"
                onClick={() => window.print()}
              >
                🖨 {hi ? "रिपोर्ट प्रिंट / PDF सेव करें" : "Print / Save Evidence PDF"}
              </button>
              <button className="btn-ghost-wide btn-sm" onClick={() => goStep(4)}>
                {hi ? "दावे संपादित करें और फिर से जाँचें" : "Edit Claims & Re-check"}
              </button>
            </div>
          </section>
        )}

        {selectedVerdict && sessionId && (
          <EvidenceDrawer
            sessionId={sessionId}
            item={selectedVerdict}
            audioAvailable={report?.audio_available ?? false}
            lang={lang}
            relatedQuestion={report?.questions.find(
              (q) => q.related_claim_id === selectedVerdict.claim_id
            )}
            onPlayQuestion={handlePlayLocal}
            speakingKey={speakingKey}
            onClose={() => setSelectedVerdict(null)}
          />
        )}

        <footer className="disclaimer">
          This is an information aid, not legal or financial advice.
        </footer>
      </div>
      {step !== 1 && <SilkWave compact className="app-footer-wave" />}
    </div>
  );
}
