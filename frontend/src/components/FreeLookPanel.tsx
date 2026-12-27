import { useState } from "react";
import { LanguageCode, LetterResponse, draftLetter, translateText } from "../api/client";
import { getLangOption } from "../i18n/languages";

interface FreeLookPanelProps {
  sessionId: string;
  hi: boolean;
  lang: LanguageCode;
}

export default function FreeLookPanel({ sessionId, hi, lang }: FreeLookPanelProps) {
  const [policyType, setPolicyType] = useState<"life" | "health">("life");
  const [receivedDate, setReceivedDate] = useState("");
  const [name, setName] = useState("");
  const [policyNumber, setPolicyNumber] = useState("");
  const [insurerName, setInsurerName] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LetterResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [translatedLetter, setTranslatedLetter] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);
  const [translateErr, setTranslateErr] = useState<string | null>(null);

  const targetLang = lang === "en" ? getLangOption("hi") : getLangOption(lang);

  async function handleGenerate() {
    setError(null);
    setCopied(false);
    setTranslatedLetter(null);
    setTranslateErr(null);
    if (!receivedDate) {
      setError(hi ? "कृपया पॉलिसी मिलने की तारीख चुनें।" : "Please enter the date you received the policy document.");
      return;
    }
    setLoading(true);
    try {
      const res = await draftLetter(sessionId, {
        policy_type: policyType,
        document_received_date: receivedDate,
        policyholder_name: name,
        policy_number: policyNumber,
        insurer_name: insurerName,
        reason,
      });
      setResult(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!result) return;
    const activeText = translatedLetter || result.letter_text;
    await navigator.clipboard.writeText(activeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function handleTranslateLetter() {
    if (!result) return;
    setTranslateErr(null);
    setTranslating(true);
    try {
      const res = await translateText(sessionId, result.letter_text, targetLang.bcp47, "en-IN");
      setTranslatedLetter(res.translated_text);
    } catch (e) {
      setTranslateErr((e as Error).message);
    } finally {
      setTranslating(false);
    }
  }

  function handleDownload() {
    if (!result) return;
    const activeText = translatedLetter || result.letter_text;
    const blob = new Blob([activeText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bolalikha_freelook_draft_letter.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="freelook-box">
      <h3>
        {hi
          ? "30-दिन फ़्री-लुक समयसीमा और रद्द करने का ड्राफ़्ट पत्र (वैकल्पिक)"
          : "30-Day Free-Look Deadline & Draft Letter (Optional)"}
      </h3>
      <p className="muted">
        {hi
          ? "जीवन या स्वास्थ्य बीमा के लिए, पॉलिसी दस्तावेज़ मिलने की तारीख डालें।"
          : "For life or health insurance, enter the date you received the policy document."}
      </p>

      <div className="stack">
        <div className="tabs">
          <button
            type="button"
            className={policyType === "life" ? "tab active" : "tab"}
            onClick={() => setPolicyType("life")}
          >
            {hi ? "जीवन बीमा (Life)" : "Life Insurance"}
          </button>
          <button
            type="button"
            className={policyType === "health" ? "tab active" : "tab"}
            onClick={() => setPolicyType("health")}
          >
            {hi ? "स्वास्थ्य बीमा (Health)" : "Health Insurance"}
          </button>
        </div>

        <label className="field-label">
          <span>{hi ? "पॉलिसी दस्तावेज़ मिलने की तारीख" : "Date policy document was received"}</span>
          <input
            type="date"
            value={receivedDate}
            onChange={(e) => setReceivedDate(e.target.value)}
          />
        </label>

        <div className="form-grid">
          <label className="field-label">
            <span>{hi ? "नाम (वैकल्पिक)" : "Your name (optional)"}</span>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field-label">
            <span>{hi ? "पॉलिसी नंबर (वैकल्पिक)" : "Policy number (optional)"}</span>
            <input type="text" value={policyNumber} onChange={(e) => setPolicyNumber(e.target.value)} />
          </label>
        </div>

        <label className="field-label">
          <span>{hi ? "बीमा कंपनी का नाम (वैकल्पिक)" : "Insurer name (optional)"}</span>
          <input type="text" value={insurerName} onChange={(e) => setInsurerName(e.target.value)} />
        </label>

        <label className="field-label">
          <span>{hi ? "अतिरिक्त टिप्पणी (वैकल्पिक)" : "Additional note (optional)"}</span>
          <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>

        {error && <div className="banner banner-error">{error}</div>}

        <button className="btn-secondary" type="button" disabled={loading} onClick={handleGenerate}>
          {loading
            ? (hi ? "पत्र तैयार हो रहा है..." : "Calculating deadline & drafting...")
            : (hi ? "समयसीमा और ड्राफ़्ट पत्र बनाएं" : "Calculate Deadline & Draft Letter")}
        </button>
      </div>

      {result && (
        <div className="letter-result">
          <div className={`deadline-banner ${result.within_window ? "verdict-green" : "verdict-amber"}`}>
            <strong>
              {hi ? "30-दिन की अंतिम तारीख" : "30-day free-look deadline"}: {result.free_look_deadline}
            </strong>
            <span>
              {result.within_window
                ? (hi ? `${result.days_remaining} दिन शेष` : `${result.days_remaining} day(s) remaining`)
                : (hi
                    ? `समयसीमा ${Math.abs(result.days_remaining)} दिन पहले समाप्त हुई`
                    : `Passed by ${Math.abs(result.days_remaining)} day(s)`)}
            </span>
          </div>
          <pre className="letter-pre">{translatedLetter || result.letter_text}</pre>
          {translateErr && <p className="meta-small text-red">{translateErr}</p>}
          {translatedLetter && (
            <p className="meta-small muted">
              {hi
                ? `Sarvam Translate (${targetLang.nameNative}) — भेजने से पहले तारीख और पॉलिसी नंबर जांच लें।`
                : `Translated with Sarvam Translate (${targetLang.nameEnglish}) — verify dates and policy number before sending.`}
            </p>
          )}
          <div className="audio-btn-row">
            <button className="btn-primary" type="button" onClick={handleCopy}>
              {copied ? (hi ? "कॉपी हो गया ✓" : "Copied ✓") : (hi ? "पत्र कॉपी करें" : "Copy Draft Letter")}
            </button>
            <button className="btn-secondary" type="button" onClick={handleDownload}>
              {hi ? "फ़ाइल डाउनलोड (.txt)" : "Download .txt"}
            </button>
            {translatedLetter ? (
              <button
                className="btn-secondary"
                type="button"
                onClick={() => setTranslatedLetter(null)}
              >
                {hi ? "मूल अंग्रेज़ी देखें" : "Show Original English"}
              </button>
            ) : (
              <button
                className="btn-secondary"
                type="button"
                disabled={translating}
                onClick={handleTranslateLetter}
              >
                {translating
                  ? hi
                    ? "अनुवाद हो रहा है..."
                    : `Translating...`
                  : `🌐 ${hi ? `${targetLang.nameNative} में अनुवाद करें` : `Translate to ${targetLang.nameNative}`}`}
              </button>
            )}
          </div>
          <p className="meta-small muted">{result.disclaimer}</p>
        </div>
      )}
    </div>
  );
}
