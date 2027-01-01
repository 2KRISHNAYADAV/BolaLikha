import { useEffect, useRef, useState } from "react";
import {
  Claim,
  ClaimType,
  DictateCorrection,
  LanguageCode,
  ReportResponse,
  VerdictItem,
  createSession,
  deleteSession,
  dictateMemoryAudio,
  runCheck,
  speakText,
  updateClaims,
  uploadAudio,
  uploadDocument,
} from "./api/client";
import AudioTimeline from "./components/AudioTimeline";
import EvidenceDrawer from "./components/EvidenceDrawer";
import FreeLookPanel from "./components/FreeLookPanel";
import RedFlagsPanel from "./components/RedFlagsPanel";
import ShareFamilyButton from "./components/ShareFamilyButton";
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
  const [audioDragActive, setAudioDragActive] = useState(false);
  const [memoryText, setMemoryText] = useState("");
  const [dictating, setDictating] = useState(false);
  const [dictateRecording, setDictateRecording] = useState(false);
  const [dictateSeconds, setDictateSeconds] = useState(0);
  const [dictateFixes, setDictateFixes] = useState<DictateCorrection[]>([]);
  const dictateMediaRef = useRef<MediaRecorder | null>(null);
  const dictateChunksRef = useRef<Blob[]>([]);
  const autoBatchRef = useRef(false);
  const [useBatch, setUseBatch] = useState(false);
  const [docFiles, setDocFiles] = useState<File[]>([]);
  const [docDragActive, setDocDragActive] = useState(false);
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

  const MAX_RECORD_SECONDS = 60;
  const MAX_DICTATE_SECONDS = 30;

  useEffect(() => {
    if (!recording) {
      setRecordSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordSeconds((s) => {
        const next = s + 1;
        if (next === 30) {
          setUseBatch((prev) => {
            if (!prev) autoBatchRef.current = true;
            return true;
          });
        }
        if (next >= MAX_RECORD_SECONDS) {
          if (mediaRef.current && mediaRef.current.state === "recording") {
            mediaRef.current.stop();
          }
          setRecording(false);
          return MAX_RECORD_SECONDS;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    if (!dictateRecording) {
      setDictateSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setDictateSeconds((s) => {
        const next = s + 1;
        if (next >= MAX_DICTATE_SECONDS) {
          if (dictateMediaRef.current && dictateMediaRef.current.state === "recording") {
            dictateMediaRef.current.stop();
          }
          setDictateRecording(false);
          return MAX_DICTATE_SECONDS;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [dictateRecording]);

  const hi = lang === "hi";
  const langInfo = getLangOption(lang);
  const stepLabels = hi ? STEP_LABELS_HI : STEP_LABELS_EN;

  useEffect(() => {
    return () => {
      if (ttsUrlRef.current) URL.revokeObjectURL(ttsUrlRef.current);
      if (mediaRef.current && mediaRef.current.state === "recording") {
        mediaRef.current.stream.getTracks().forEach((t) => t.stop());
      }
      if (dictateMediaRef.current && dictateMediaRef.current.state === "recording") {
        dictateMediaRef.current.stream.getTracks().forEach((t) => t.stop());
      }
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
      autoBatchRef.current = false;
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

  async function toggleDictateMemory() {
    if (!sessionId) return;
    setError(null);
    if (dictateRecording && dictateMediaRef.current) {
      dictateMediaRef.current.stop();
      setDictateRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      dictateChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) dictateChunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const mime = rec.mimeType || "audio/webm";
        const ext = mime.includes("mp4") ? ".mp4" : mime.includes("ogg") ? ".ogg" : ".webm";
        const blob = new Blob(dictateChunksRef.current, { type: mime });
        const file = new File([blob], `memory_note${ext}`, { type: mime });
        setDictating(true);
        try {
          const res = await dictateMemoryAudio(sessionId, file);
          setMemoryText((prev) => (prev.trim() ? `${prev.trim()} ${res.text}` : res.text));
          setDictateFixes(res.corrections);
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setDictating(false);
        }
      };
      dictateMediaRef.current = rec;
      rec.start();
      setDictateRecording(true);
    } catch {
      setError(
        hi
          ? "माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया नीचे टाइप करें।"
          : "Could not access microphone. Please type below instead."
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

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function addDocFiles(incoming: FileList | File[]) {
    const allowed = Array.from(incoming).filter(
      (f) => /\.(pdf|png|jpe?g)$/i.test(f.name) || f.type === "application/pdf" || f.type.startsWith("image/")
    );
    if (allowed.length === 0) return;
    setDocFiles((prev) => {
      const seen = new Set(prev.map((f) => `${f.name}_${f.size}`));
      const next = [...prev];
      for (const f of allowed) {
        const key = `${f.name}_${f.size}`;
        if (!seen.has(key)) {
          seen.add(key);
          next.push(f);
        }
      }
      return next;
    });
    setError(null);
  }

  function removeDocFile(idx: number) {
    setDocFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  function loadSampleClaims() {
    setError(null);
    setAudioMode("memory");
    setMemoryText(
      "Agent ne kaha: 1) Sirf 5 saal premium bharna hai, Rs. 50,000 har saal. " +
      "2) Guaranteed 12% return milega har saal FD ki tarah. " +
      "3) 1 saal baad jab chahein poora paisa nikaal sakte hain, zero charge. " +
      "4) Rs. 1 lakh ka free accidental hospital cash bhi milta hai."
    );
  }

  async function loadSamplePdf() {
    setError(null);
    setLoading(
      hi ? "उदाहरण पॉलिसी PDF लोड हो रही है..." : "Loading fictional Suraksha Plus PDF..."
    );
    try {
      const resp = await fetch("/api/sample/suraksha-plus.pdf");
      if (!resp.ok) throw new Error("Could not load sample PDF.");
      const blob = await resp.blob();
      const file = new File([blob], "suraksha_plus_fictional.pdf", { type: "application/pdf" });
      setDocFiles([file]);
      setDocLanguage("en-IN");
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

  async function handlePlayLocal(text: string, key: string, overrideLangCode?: string) {
    if (!sessionId) return;
    setTtsError(null);
    setSpeakingKey(key);
    try {
      // Use explicit override (e.g. translated quote language) or native Bulbul voice / hi-IN fallback.
      const ttsCode = overrideLangCode || (langInfo.ttsSupported ? langInfo.bcp47 : "hi-IN");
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
    <div className={step === 1 ? "app-aura-bg app-viewport-lock" : "app-aura-bg glass-app-bg"}>
      {step !== 1 && (
        <>
          <div className="glass-orb orb-peach" aria-hidden="true" />
          <div className="glass-orb orb-sky" aria-hidden="true" />
          <div className="glass-orb orb-mint" aria-hidden="true" />
          <div className="glass-orb orb-indigo" aria-hidden="true" />
        </>
      )}
      <div className={step === 1 ? "shell shell-map-fit" : step === 2 || step === 3 ? "shell shell-doc-fit" : "shell"}>
        <header className={step === 1 ? "topbar topbar-compact" : "topbar topbar-glass glass-surface"}>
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
          <section key="step-2" className={`card doc-card step-enter-${stepDir}`}>
            <div className="doc-head">
              <div>
                <h2>{hi ? "1. क्या कहा गया था?" : "1. What was said?"}</h2>
                <p className="muted doc-sub">
                  {hi
                    ? "ऑडियो अपलोड करें, लाइव रिकॉर्ड करें, या याददाश्त से लिखें।"
                    : "Upload a voice note, record live, or write what you remember."}
                </p>
              </div>
              <div className="step2-head-actions">
                <div className="seg-glass" role="tablist" aria-label="Input mode">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={audioMode === "upload"}
                    className={audioMode === "upload" ? "seg-btn active" : "seg-btn"}
                    onClick={() => setAudioMode("upload")}
                  >
                    {hi ? "ऑडियो" : "Audio"}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={audioMode === "memory"}
                    className={audioMode === "memory" ? "seg-btn active" : "seg-btn"}
                    onClick={() => setAudioMode("memory")}
                  >
                    {hi ? "याददाश्त" : "Memory"}
                  </button>
                </div>
                <button
                  type="button"
                  className="sample-pill-btn"
                  onClick={loadSampleClaims}
                >
                  {hi ? "उदाहरण भरें" : "Try sample"}
                </button>
              </div>
            </div>

            {audioMode === "upload" ? (
              <div className="doc-grid">
                <div className="doc-left">
                  <div
                    className={
                      audioDragActive
                        ? "doc-dropzone audio-dropzone is-dragging"
                        : audioFile
                          ? "doc-dropzone audio-dropzone has-files"
                          : "doc-dropzone audio-dropzone"
                    }
                    onDragOver={(e) => {
                      e.preventDefault();
                      setAudioDragActive(true);
                    }}
                    onDragLeave={() => setAudioDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setAudioDragActive(false);
                      const f = e.dataTransfer.files?.[0];
                      if (f) {
                        if (autoBatchRef.current) {
                          setUseBatch(false);
                          autoBatchRef.current = false;
                        }
                        setAudioFile(f);
                        setError(null);
                      }
                    }}
                  >
                    <label className="audio-pick-area">
                      <input
                        className="sr-file-input"
                        type="file"
                        accept="audio/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0] ?? null;
                          if (f) {
                            if (autoBatchRef.current) {
                              setUseBatch(false);
                              autoBatchRef.current = false;
                            }
                            setAudioFile(f);
                            setError(null);
                          }
                          e.target.value = "";
                        }}
                      />
                      <div className="doc-icon-badge" aria-hidden="true">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                          <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.7" />
                          <path
                            d="M5 11a7 7 0 0 0 14 0M12 18v3m-3 0h6"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>
                      <strong className="doc-drop-title">
                        {audioDragActive
                          ? hi
                            ? "यहाँ ऑडियो छोड़ें"
                            : "Release to add audio"
                          : hi
                            ? "ऑडियो फ़ाइल यहाँ छोड़ें"
                            : "Drop an audio file here"}
                      </strong>
                      <span className="doc-drop-hint">
                        {hi ? "या फ़ाइल चुनने के लिए क्लिक करें" : "or click to browse your device"}
                      </span>
                      <div className="doc-format-row" aria-hidden="true">
                        <span>WAV</span>
                        <span>MP3</span>
                        <span>M4A</span>
                        <span>OGG</span>
                        <span>WebM</span>
                      </div>
                    </label>

                    <div className="audio-or-row">
                      <button
                        className={recording ? "btn-recording rec-inline-btn" : "rec-inline-btn"}
                        type="button"
                        onClick={toggleRecording}
                      >
                        {recording ? (
                          <span className="rec-live-wrap">
                            <span className="rec-dot" aria-hidden="true" />
                            <span>
                              {hi ? "रोकें" : "Stop"} ·{" "}
                              {String(Math.floor(recordSeconds / 60)).padStart(2, "0")}:
                              {String(recordSeconds % 60).padStart(2, "0")} / 01:00
                            </span>
                          </span>
                        ) : (
                          <>
                            <span className="rec-idle-dot" aria-hidden="true" />
                            <span>{hi ? "माइक से रिकॉर्ड करें (1 मिनट)" : "Record with mic (up to 1 min)"}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {recording && (
                    <div className="rec-meter-block">
                      <LiveSoundWave active={recording} stream={liveStream} height={46} />
                      <div className="rec-progress-track" aria-label="Recording progress">
                        <div
                          className={recordSeconds >= 30 ? "rec-progress-fill is-batch" : "rec-progress-fill"}
                          style={{ width: `${Math.min(100, (recordSeconds / MAX_RECORD_SECONDS) * 100)}%` }}
                        />
                      </div>
                      <span className="rec-limit-note">
                        {recordSeconds >= 30
                          ? hi
                            ? "30s से ऊपर — बैच स्पीकर मोड चालू (60s पर स्वतः रुकेगा)"
                            : "Over 30s — batch speaker mode active (auto-stops at 01:00)"
                          : hi
                            ? "अधिकतम 1 मिनट (30s के बाद बैच मोड अपने-आप चालू होगा)"
                            : "Up to 1 minute (auto-switches to batch past 30s)"}
                      </span>
                    </div>
                  )}

                  {audioFile && (
                    <div className="doc-file-chip">
                      <span className="doc-kind is-audio">AUD</span>
                      <span className="doc-file-name" title={audioFile.name}>
                        {audioFile.name}
                      </span>
                      <span className="doc-file-size">{formatFileSize(audioFile.size)}</span>
                      <button
                        type="button"
                        className="doc-file-remove"
                        onClick={() => {
                          setAudioFile(null);
                          if (autoBatchRef.current) {
                            setUseBatch(false);
                            autoBatchRef.current = false;
                          }
                        }}
                        aria-label={`Remove ${audioFile.name}`}
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>

                <div className="doc-side-panel">
                  <div className="consent-stack">
                    <label className="consent-tile">
                      <input
                        type="checkbox"
                        checked={permissionOk}
                        onChange={(e) => setPermissionOk(e.target.checked)}
                      />
                      <span>
                        <strong>{hi ? "उपयोग की अनुमति" : "Recording permission"}</strong>
                        <small>
                          {hi
                            ? "मेरे पास इस रिकॉर्डिंग का उपयोग करने की अनुमति है।"
                            : "I confirm I have permission to use this audio."}
                        </small>
                      </span>
                    </label>

                    <label className="consent-tile">
                      <input
                        type="checkbox"
                        checked={useBatch}
                        onChange={(e) => {
                          autoBatchRef.current = false;
                          setUseBatch(e.target.checked);
                        }}
                      />
                      <span>
                        <strong>{hi ? "स्पीकर अलग करें (बैच)" : "Separate speakers (batch)"}</strong>
                        <small>
                          {hi
                            ? "30 सेकंड से लंबे ऑडियो में अपने-आप चालू होता है।"
                            : "Auto-switches past 30s; tick early for speakers."}
                        </small>
                      </span>
                    </label>
                  </div>

                  <div className="doc-actions step2-actions">
                    <button
                      className="btn-primary doc-submit-btn"
                      disabled={!!loading || recording}
                      onClick={handleAudioSubmit}
                    >
                      {recording
                        ? hi
                          ? "पहले रिकॉर्डिंग रोकें"
                          : "Stop recording first"
                        : hi
                          ? "आगे बढ़ें →"
                          : "Extract Claims →"}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="memory-panel">
                <div className="dictate-row">
                  <p className="muted doc-sub">
                    {hi
                      ? "यह आपकी याददाश्त के रूप में स्पष्ट चिह्नित रहेगा।"
                      : "Clearly labelled as your recollection in the final report."}
                  </p>
                  <button
                    type="button"
                    className={dictateRecording ? "btn-recording rec-inline-btn" : "rec-inline-btn"}
                    disabled={dictating || !!loading}
                    onClick={toggleDictateMemory}
                  >
                    {dictateRecording ? (
                      <span className="rec-live-wrap">
                        <span className="rec-dot" aria-hidden="true" />
                        <span>
                          {hi ? "रोकें" : "Stop"} · 00:{String(dictateSeconds).padStart(2, "0")} / 00:30
                        </span>
                      </span>
                    ) : dictating ? (
                      <span>{hi ? "साफ़ हो रहा है..." : "Polishing..."}</span>
                    ) : (
                      <>
                        <span className="rec-idle-dot" aria-hidden="true" />
                        <span>{hi ? "बोलकर लिखें · 30s (Dictate)" : "Speak from memory · 30s (Dictate)"}</span>
                      </>
                    )}
                  </button>
                </div>
                {dictateFixes.length > 0 && (
                  <div className="dictate-fixes" aria-label="Dictionary corrections">
                    <span className="meta-small muted">
                      {hi ? "Dictate सुधार:" : "Dictate fixes:"}
                    </span>
                    {dictateFixes.map((f, i) => (
                      <span key={i} className="dictate-chip">
                        {f.heard} → <strong>{f.wrote}</strong>
                      </span>
                    ))}
                  </div>
                )}
                <textarea
                  className="memory-editor"
                  rows={5}
                  value={memoryText}
                  onChange={(e) => setMemoryText(e.target.value)}
                  placeholder={
                    hi
                      ? "जैसे: एजेंट ने कहा था कि 12% गारंटीड रिटर्न मिलेगा और 1 साल बाद पूरा पैसा बिना चार्ज निकल जाएगा।"
                      : "Example: The agent said returns are guaranteed at 12% and I can withdraw the full money after 1 year with zero charge."
                  }
                />
                <div className="memory-footer">
                  <span className="meta-small muted">
                    {hi
                      ? "आप अगले चरण में हर दावे को बदल या हटा सकते हैं।"
                      : "You can edit or remove every extracted claim next."}
                  </span>
                  <button
                    className="btn-primary memory-cta"
                    disabled={!!loading || !memoryText.trim()}
                    onClick={handleAudioSubmit}
                  >
                    {hi ? "दावे निकालें →" : "Extract Claims →"}
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {step === 3 && (
          <section key="step-3" className={`card doc-card step-enter-${stepDir}`}>
            <div className="doc-head">
              <div>
                <h2>{hi ? "2. दस्तावेज़ अपलोड करें" : "2. Upload the document"}</h2>
                <p className="muted doc-sub">
                  {hi
                    ? "अपनी पॉलिसी PDF या पन्नों की साफ़ फ़ोटो डालें।"
                    : "Drop your policy PDF or clear photos of its pages."}
                </p>
              </div>
              <span className="doc-limit-pill">
                {hi ? "अधिकतम 150 पन्ने · 50 MB" : "Max 150 pages · 50 MB"}
              </span>
            </div>

            <div className="doc-grid">
              <div className="doc-left">
                <label
                  className={docDragActive ? "doc-dropzone is-dragging" : docFiles.length > 0 ? "doc-dropzone has-files" : "doc-dropzone"}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDocDragActive(true);
                  }}
                  onDragLeave={() => setDocDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDocDragActive(false);
                    if (e.dataTransfer.files?.length) addDocFiles(e.dataTransfer.files);
                  }}
                >
                  <input
                    className="sr-file-input"
                    type="file"
                    accept=".pdf,image/png,image/jpeg"
                    multiple
                    onChange={(e) => {
                      if (e.target.files?.length) addDocFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <div className="doc-icon-badge" aria-hidden="true">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7l-5-5Z"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M14 2v5h5M12 18v-6m0 0-2.5 2.5M12 12l2.5 2.5"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <strong className="doc-drop-title">
                    {docDragActive
                      ? hi
                        ? "यहाँ फ़ाइल छोड़ें"
                        : "Release to add file(s)"
                      : docFiles.length > 0
                        ? hi
                          ? "और पन्ने या फ़ाइल जोड़ें"
                          : "Add more pages or files"
                        : hi
                          ? "PDF या फ़ोटो यहाँ छोड़ें"
                          : "Drop PDF or photos here"}
                  </strong>
                  <span className="doc-drop-hint">
                    {hi ? "या अपने डिवाइस से चुनने के लिए क्लिक करें" : "or click to browse from your device"}
                  </span>
                  <div className="doc-format-row" aria-hidden="true">
                    <span>PDF</span>
                    <span>JPG</span>
                    <span>PNG</span>
                  </div>
                </label>

                {docFiles.length > 0 && (
                  <div className="doc-file-list" role="list" aria-label="Selected files">
                    {docFiles.map((f, idx) => {
                      const isPdf = /\.pdf$/i.test(f.name) || f.type === "application/pdf";
                      return (
                        <div key={`${f.name}_${f.size}`} className="doc-file-chip" role="listitem">
                          <span className={isPdf ? "doc-kind is-pdf" : "doc-kind is-img"}>
                            {isPdf ? "PDF" : "IMG"}
                          </span>
                          <span className="doc-file-name" title={f.name}>
                            {f.name}
                          </span>
                          <span className="doc-file-size">{formatFileSize(f.size)}</span>
                          <button
                            type="button"
                            className="doc-file-remove"
                            onClick={() => removeDocFile(idx)}
                            aria-label={`Remove ${f.name}`}
                          >
                            ✕
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="doc-side-panel">
                <button
                  type="button"
                  className="sample-pill-btn sample-pill-wide"
                  disabled={!!loading}
                  onClick={loadSamplePdf}
                >
                  {hi
                    ? "काल्पनिक Suraksha Plus PDF लोड करें (4 पन्ने)"
                    : "Load fictional Suraksha Plus PDF (4 pages)"}
                </button>
                <label className="field-label doc-lang-field">
                  <span>{hi ? "दस्तावेज़ की भाषा" : "Document language"}</span>
                  <select value={docLanguage} onChange={(e) => setDocLanguage(e.target.value)}>
                    {LANGUAGE_OPTIONS.map((l) => (
                      <option key={l.bcp47} value={l.bcp47}>
                        {l.nameEnglish} — {l.nameNative} ({l.bcp47})
                      </option>
                    ))}
                  </select>
                </label>

                <ul className="doc-trust-list">
                  <li>
                    <span aria-hidden="true">✓</span>
                    {hi
                      ? "Document AI टेबल और पेज नंबर सहेजता है"
                      : "Document AI keeps tables & page numbers"}
                  </li>
                  <li>
                    <span aria-hidden="true">✓</span>
                    {hi
                      ? "निजी ID / फ़ोन नंबर निकालने के बाद छुपाए जाते हैं"
                      : "IDs & phone numbers masked after parsing"}
                  </li>
                  <li>
                    <span aria-hidden="true">✓</span>
                    {hi
                      ? "‘डेटा हटाएं’ दबाते ही फ़ाइल तुरंत डिलीट"
                      : "Deleted from disk on Delete & Reset"}
                  </li>
                </ul>

                <div className="doc-actions">
                  <button
                    className="btn-ghost-wide doc-back-btn"
                    type="button"
                    disabled={!!loading}
                    onClick={() => goStep(2)}
                  >
                    ← {hi ? "वापस" : "Back"}
                  </button>
                  <button
                    className="btn-primary doc-submit-btn"
                    disabled={!!loading || docFiles.length === 0}
                    onClick={handleDocSubmit}
                  >
                    {hi
                      ? docFiles.length > 0
                        ? `कागज़ पढ़ें (${docFiles.length}) →`
                        : "कागज़ पढ़ें →"
                      : docFiles.length > 0
                        ? `Read Document (${docFiles.length}) →`
                        : "Read Document →"}
                  </button>
                </div>
              </div>
            </div>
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
            <div className="print-only print-report-head">
              <h1>BolaLikha — Evidence Report</h1>
              <p>
                Pages checked: {report.document_pages} · Source:{" "}
                {report.audio_source === "memory" ? "Recollection" : "Recording"} · Generated:{" "}
                {new Date().toISOString().slice(0, 10)}
              </p>
              <p>Information aid only — not legal or financial advice.</p>
            </div>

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

            <AudioTimeline
              verdicts={report.verdicts}
              lang={lang}
              onSelect={(v) => setSelectedVerdict(v)}
            />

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
                    {(v.evidence?.quote || v.number_check?.status === "mismatch") && (
                      <div className="print-only print-proof-detail">
                        {v.evidence?.quote && (
                          <p>
                            <strong>Page {v.evidence.page_num} quote:</strong> “{v.evidence.quote}”
                          </p>
                        )}
                        {v.number_check?.status === "mismatch" && (
                          <p>
                            <strong>Number check (mismatch):</strong> Said{" "}
                            {v.number_check.claim_values.join(", ")} vs Document{" "}
                            {v.number_check.passage_values.join(", ")}
                          </p>
                        )}
                      </div>
                    )}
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

            <RedFlagsPanel sessionId={sessionId} hi={hi} />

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

            <ShareFamilyButton report={report} lang={lang} />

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
