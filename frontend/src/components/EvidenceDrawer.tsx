import { useEffect, useRef, useState } from "react";
import { LanguageCode, SellerQuestion, VerdictItem, audioStreamUrl, translateText } from "../api/client";
import { VERDICT_CLASSES, VERDICT_ICONS, getLangOption, getVerdictLabel } from "../i18n/languages";
import LiveSoundWave from "./LiveSoundWave";

interface EvidenceDrawerProps {
  sessionId: string;
  item: VerdictItem;
  audioAvailable: boolean;
  lang: LanguageCode;
  relatedQuestion?: SellerQuestion;
  onPlayQuestion: (text: string, key: string, overrideLangCode?: string) => void;
  speakingKey: string | null;
  onClose: () => void;
}

function cleanPassageHtml(raw: string): string {
  return raw
    .replace(/<\/tr>/gi, "\n")
    .replace(/<\/t[dh]>/gi, "  |  ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s*\|\s*\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function renderHighlighted(text: string, quote: string | undefined) {
  if (!quote) return text;
  const needle = quote.trim().slice(0, 80);
  if (needle.length < 8) return text;
  const idx = text.toLowerCase().indexOf(needle.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="ev-mark">{text.slice(idx, idx + needle.length)}</mark>
      {text.slice(idx + needle.length)}
    </>
  );
}

export default function EvidenceDrawer({
  sessionId,
  item,
  audioAvailable,
  lang,
  relatedQuestion,
  onPlayQuestion,
  speakingKey,
  onClose,
}: EvidenceDrawerProps) {
  const hi = lang === "hi";
  const langInfo = getLangOption(lang);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingClip, setPlayingClip] = useState(false);
  const [audioTime, setAudioTime] = useState(0);
  const [audioErr, setAudioErr] = useState<string | null>(null);
  const [translatedQuote, setTranslatedQuote] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);
  const [translateErr, setTranslateErr] = useState<string | null>(null);

  // If the user is browsing in English, default quote translation to Hindi so it is still useful.
  const targetLang = lang === "en" ? getLangOption("hi") : langInfo;

  useEffect(() => {
    setTranslatedQuote(null);
    setTranslateErr(null);
    setTranslating(false);
  }, [item.claim_id]);

  async function handleTranslateQuote() {
    if (!item.evidence?.quote) return;
    setTranslateErr(null);
    setTranslating(true);
    try {
      const res = await translateText(sessionId, item.evidence.quote, targetLang.bcp47, "en-IN");
      setTranslatedQuote(res.translated_text);
    } catch (e) {
      setTranslateErr((e as Error).message);
    } finally {
      setTranslating(false);
    }
  }

  const vIcon = VERDICT_ICONS[item.verdict];
  const vLabel = getVerdictLabel(item.verdict, lang);
  const vCls = VERDICT_CLASSES[item.verdict];
  const hasSlice = item.audio_start !== null && item.audio_end !== null && item.audio_end > item.audio_start;
  const clipStart = hasSlice ? Math.max(0, (item.audio_start ?? 0) - 0.15) : 0;
  const clipEnd = hasSlice ? (item.audio_end ?? 0) + 0.25 : null;
  const clipDuration = hasSlice && clipEnd !== null ? Math.max(0.1, clipEnd - clipStart) : 0;
  const clipPct =
    hasSlice && clipDuration > 0
      ? Math.max(0, Math.min(100, ((audioTime - clipStart) / clipDuration) * 100))
      : 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onTime = () => {
      setAudioTime(el.currentTime);
      if (clipEnd !== null && playingClip && el.currentTime >= clipEnd) {
        el.pause();
        setPlayingClip(false);
      }
    };
    const onEnded = () => setPlayingClip(false);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("ended", onEnded);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("ended", onEnded);
    };
  }, [clipEnd, playingClip]);

  useEffect(() => {
    const el = audioRef.current;
    return () => {
      if (el) el.pause();
    };
  }, []);

  async function playSegment(full = false) {
    setAudioErr(null);
    const el = audioRef.current;
    if (!el) return;
    try {
      if (playingClip) {
        el.pause();
        setPlayingClip(false);
        return;
      }
      if (el.readyState < 1) {
        await new Promise<void>((resolve) => {
          const onMeta = () => {
            el.removeEventListener("loadedmetadata", onMeta);
            resolve();
          };
          el.addEventListener("loadedmetadata", onMeta);
          el.load();
        });
      }
      el.currentTime = full ? 0 : clipStart;
      setPlayingClip(!full);
      await el.play();
    } catch {
      setPlayingClip(false);
      setAudioErr(hi ? "ऑडियो चलाने में समस्या आई।" : "Could not play audio segment.");
    }
  }

  return (
    <div className="drawer-backdrop" onClick={onClose} role="presentation">
      <div
        className="drawer-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="evidence-drawer-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`drawer-header ${vCls}`}>
          <div>
            <div className="verdict-pill" id="evidence-drawer-title">
              <span aria-hidden="true">{vIcon}</span> <strong>{vLabel}</strong>
            </div>
            <p className="drawer-subtitle">{item.reason}</p>
          </div>
          <button className="drawer-close" onClick={onClose} aria-label={hi ? "बंद करें" : "Close"}>
            ✕
          </button>
        </div>

        <div className="drawer-body">
          {/* 1. What was SAID */}
          <section className="ev-section">
            <div className="ev-section-head">
              <h3>{hi ? "क्या कहा गया (Said)" : "What was said"}</h3>
              <span className="badge">
                {item.source === "memory"
                  ? hi ? "आपकी याददाश्त" : "Your recollection"
                  : hi ? "रिकॉर्डिंग" : "Recording"}
              </span>
            </div>
            <p className="ev-said-quote">“{item.claim_text_original}”</p>
            {item.claim_text_english && item.claim_text_english !== item.claim_text_original && (
              <p className="muted">{item.claim_text_english}</p>
            )}

            {audioAvailable ? (
              <div className="audio-player-box">
                <audio ref={audioRef} src={audioStreamUrl(sessionId)} preload="metadata" />
                <div className="audio-btn-row">
                  {hasSlice ? (
                    <button className="btn-primary btn-play" type="button" onClick={() => playSegment(false)}>
                      {playingClip ? (
                        <span className="rec-live-wrap">
                          <span className="wave-eq wave-eq-light" aria-hidden="true">
                            <i /><i /><i /><i /><i />
                          </span>
                          <span>{hi ? "रोकें ⏸" : "Pause segment"}</span>
                        </span>
                      ) : (
                        `▶ ${hi ? "विक्रेता का वाक्य सुनें" : "Play seller's sentence"} (${item.audio_start!.toFixed(1)}s–${item.audio_end!.toFixed(1)}s)`
                      )}
                    </button>
                  ) : (
                    <button className="btn-secondary btn-play" type="button" onClick={() => playSegment(true)}>
                      ▶ {hi ? "पूरी रिकॉर्डिंग सुनें" : "Play full recording"}
                    </button>
                  )}
                </div>
                {hasSlice && (
                  <>
                    <LiveSoundWave active={playingClip} height={42} />
                    <div className="clip-progress-track" aria-hidden="true">
                      <div className="clip-progress-fill" style={{ width: `${clipPct}%` }} />
                    </div>
                    <p className="meta-small muted">
                      {hi ? "वर्तमान समय" : "Current position"}: {audioTime.toFixed(1)}s
                    </p>
                  </>
                )}
                {audioErr && <p className="meta-small text-red">{audioErr}</p>}
              </div>
            ) : (
              <p className="meta-small muted">
                {hi
                  ? "कोई ऑडियो उपलब्ध नहीं — यह दावा आपकी याददाश्त से लिया गया है।"
                  : "No audio stored — this claim came from your written recollection."}
              </p>
            )}
          </section>

          {/* 2. What is WRITTEN */}
          <section className="ev-section">
            <div className="ev-section-head">
              <h3>{hi ? "कागज़ क्या कहता है (Written)" : "What the paper says"}</h3>
              {item.evidence && (
                <span className="page-pill">Page {item.evidence.page_num}</span>
              )}
            </div>

            {item.evidence ? (
              <>
                <blockquote className={`ev-doc-quote ${vCls}`}>
                  <p>“{item.evidence.quote}”</p>
                  {item.evidence.verified_in_document && (
                    <span className="verified-tag">
                      ✓ {hi ? "पन्ने में अक्षरशः सत्यापित" : "Verified verbatim on page"} {item.evidence.page_num}
                    </span>
                  )}
                </blockquote>
                <div className="translate-controls">
                  <button
                    className="btn-secondary btn-sm"
                    type="button"
                    disabled={translating}
                    onClick={handleTranslateQuote}
                  >
                    {translating
                      ? hi
                        ? "अनुवाद हो रहा है..."
                        : `Translating to ${targetLang.nameEnglish}...`
                      : `🌐 ${
                          hi
                            ? `${targetLang.nameNative} में अनुवाद करें`
                            : `Translate to ${targetLang.nameNative} (${targetLang.nameEnglish})`
                        }`}
                  </button>
                  {translateErr && <p className="meta-small text-red">{translateErr}</p>}
                  {translatedQuote && (
                    <div className="translate-box">
                      <div className="translate-head">
                        <span>{targetLang.nameNative} · Sarvam Translate</span>
                        <span className="muted">sarvam-translate:v1</span>
                      </div>
                      <p className="translate-text">“{translatedQuote}”</p>
                      <div className="translate-foot">
                        <p className="translate-note">
                          {hi
                            ? "सहायता के लिए अनुवाद — ऊपर दिया गया मूल अंग्रेज़ी उद्धरण ही सत्यापित प्रमाण है।"
                            : "Reading aid only — the original verbatim line above is the verified evidence."}
                        </p>
                        {targetLang.ttsSupported ? (
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            disabled={speakingKey === `tr_${item.claim_id}`}
                            onClick={() =>
                              onPlayQuestion(
                                translatedQuote,
                                `tr_${item.claim_id}`,
                                targetLang.bcp47
                              )
                            }
                          >
                            {speakingKey === `tr_${item.claim_id}`
                              ? hi
                                ? "आवाज़ बन रही है..."
                                : "Loading..."
                              : `🔊 ${hi ? "सुनें" : `Listen (${targetLang.nameNative})`}`}
                          </button>
                        ) : (
                          <span className="meta-small muted">
                            Voice read-aloud supports 11 languages
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="muted">
                {item.verdict === "not_found"
                  ? (hi
                      ? "अपलोड किए गए पन्नों में यह दावा नहीं मिला। 'नहीं मिला' का मतलब 'झूठा' नहीं है।"
                      : "This claim was not found in the uploaded pages. Not found does not mean false.")
                  : (hi
                      ? "सत्यापित उद्धरण उपलब्ध नहीं है। नीचे सबसे मिलते-जुलते अंश देखें।"
                      : "No single verbatim line was verified. Inspect the closest passages below.")}
              </p>
            )}
          </section>

          {/* 3. Deterministic Python Number Check */}
          {item.number_check && item.number_check.status !== "not_applicable" && (
            <section className="ev-section">
              <div className="ev-section-head">
                <h3>{hi ? "पायथन नंबर जाँच" : "Number check (Python)"}</h3>
                <span className={`num-badge num-${item.number_check.status}`}>
                  {item.number_check.status.toUpperCase()}
                </span>
              </div>
              <div className="compare-grid">
                <div className="compare-box">
                  <span className="meta-small muted">{hi ? "कहा गया" : "Said"}</span>
                  <strong>{item.number_check.claim_values.join(", ") || "—"}</strong>
                </div>
                <div className="compare-box">
                  <span className="meta-small muted">{hi ? "कागज़ में" : "Document"}</span>
                  <strong>{item.number_check.passage_values.join(", ") || "—"}</strong>
                </div>
              </div>
              <p className="meta-small muted">{item.number_check.note}</p>
            </section>
          )}

          {/* 4. 3-Step Verification Audit Trail */}
          <section className="ev-section">
            <h3>{hi ? "यह निर्णय कैसे बना" : "Why this verdict (audit trail)"}</h3>
            <div className="audit-strip">
              <div className="audit-step">
                <span className="audit-num">1 · {hi ? "मिलान" : "Retrieval"}</span>
                <strong>
                  {item.top_passages.length > 0
                    ? `Page ${item.top_passages[0].page_num} · ${item.top_passages[0].score.toFixed(1)}`
                    : hi
                      ? "कोई अंश नहीं"
                      : "No match"}
                </strong>
              </div>
              <div className="audit-step">
                <span className="audit-num">2 · {hi ? "पायथन जाँच" : "Python Check"}</span>
                <strong>
                  {!item.number_check || item.number_check.status === "not_applicable"
                    ? hi
                      ? "संख्या नियम नहीं"
                      : "No numeric rule"
                    : item.number_check.status.toUpperCase()}
                </strong>
              </div>
              <div className="audit-step">
                <span className="audit-num">3 · {hi ? "सत्यापन" : "Safety Gate"}</span>
                <strong>
                  {item.evidence?.verified_in_document
                    ? `${hi ? "सत्यापित" : "Verified"} p.${item.evidence.page_num}${
                        item.probability !== null ? ` · ${Math.round(item.probability * 100)}%` : ""
                      }`
                    : item.verdict === "not_found"
                      ? hi
                        ? "नहीं मिला (झूठा नहीं)"
                        : "Not found (not false)"
                      : hi
                        ? "अस्पष्ट रखा गया"
                        : "Kept Unclear"}
                </strong>
              </div>
            </div>
          </section>

          {/* 5. Transparency: Model Probability + Related Passages */}
          {item.probability !== null && (
            <p className="meta-small muted">
              {hi ? "मॉडल विश्वास (Sarvam Prism)" : "Model probability (Sarvam Prism)"}:{" "}
              <strong>{Math.round(item.probability * 100)}%</strong>
            </p>
          )}

          {relatedQuestion && (() => {
            const localQ =
              relatedQuestion.question_local ||
              relatedQuestion.question_hindi ||
              relatedQuestion.question_english;
            const ttsText = langInfo.ttsSupported
              ? localQ
              : relatedQuestion.question_hindi || relatedQuestion.question_english;
            const ttsLabel = langInfo.ttsSupported
              ? hi ? "हिन्दी में सुनें" : `Read aloud in ${langInfo.nameEnglish}`
              : relatedQuestion.question_hindi
                ? "Read aloud in Hindi"
                : "Read aloud in English";
            return (
              <section className="ev-section ev-question-box">
                <h3>{hi ? "यह सवाल पूछें" : "Question to ask the seller"}</h3>
                <p><strong>{localQ}</strong></p>
                {localQ !== relatedQuestion.question_english && (
                  <p className="muted">{relatedQuestion.question_english}</p>
                )}
                <button
                  className="btn-secondary"
                  type="button"
                  disabled={speakingKey === `drawer_${item.claim_id}`}
                  onClick={() => onPlayQuestion(ttsText, `drawer_${item.claim_id}`)}
                >
                  {speakingKey === `drawer_${item.claim_id}`
                    ? (hi ? "आवाज़ बन रही है..." : "Loading audio...")
                    : `🔊 ${ttsLabel}`}
                </button>
              </section>
            );
          })()}

          {item.top_passages.length > 0 && (
            <details className="transcript-box">
              <summary>
                {hi
                  ? `सबसे मिलते-जुलते अंश देखें (${item.top_passages.length})`
                  : `View top ${item.top_passages.length} matching passage(s)`}
              </summary>
              <div className="stack passage-list">
                {item.top_passages.map((p) => (
                  <div key={p.id} className="passage-item">
                    <div className="ev-section-head">
                      <span className="page-pill">Page {p.page_num}</span>
                      <span className="meta-small muted">score {p.score.toFixed(1)}</span>
                    </div>
                    <pre className="passage-pre">
                      {renderHighlighted(cleanPassageHtml(p.text), item.evidence?.quote)}
                    </pre>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
