import { useState } from "react";
import type { LanguageCode, ReportResponse } from "../api/client";
import { VERDICT_ICONS, getVerdictLabel } from "../i18n/languages";

interface ShareFamilyButtonProps {
  report: ReportResponse;
  lang: LanguageCode;
}

function buildFamilySummary(report: ReportResponse, lang: LanguageCode): string {
  const hi = lang === "hi";
  const written = report.verdicts.filter((v) => v.verdict === "written").length;
  const contradicted = report.verdicts.filter((v) => v.verdict === "contradicted").length;
  const notFound = report.verdicts.filter((v) => v.verdict === "not_found").length;
  const unclear = report.verdicts.filter((v) => v.verdict === "unclear").length;

  const lines: string[] = [
    hi
      ? `BolaLikha — पॉलिसी जाँच सारांश (${report.document_pages} पन्ने)`
      : `BolaLikha — Policy Check Summary (${report.document_pages} pages)`,
    hi
      ? `स्रोत: ${report.audio_source === "memory" ? "याददाश्त" : "रिकॉर्डिंग"}`
      : `Source: ${report.audio_source === "memory" ? "Recollection" : "Recording"}`,
    `✓ ${written}  |  ✕ ${contradicted}  |  ? ${notFound}  |  ! ${unclear}`,
    "",
  ];

  report.verdicts.forEach((v, i) => {
    const icon = VERDICT_ICONS[v.verdict];
    const label = getVerdictLabel(v.verdict, lang);
    const pageTag = v.evidence ? ` (p.${v.evidence.page_num})` : "";
    lines.push(`${i + 1}. ${icon} ${label}${pageTag}`);
    lines.push(`   "${v.claim_text_original}"`);
    if (v.evidence?.quote) {
      const shortQuote = v.evidence.quote.slice(0, 140);
      lines.push(`   ${hi ? "कागज़" : "Paper"}: "${shortQuote}${v.evidence.quote.length > 140 ? "..." : ""}"`);
    } else if (v.verdict === "not_found") {
      lines.push(
        hi
          ? "   ('नहीं मिला' का मतलब 'झूठा' नहीं है।)"
          : "   (Not found does not mean false.)"
      );
    }
    if (v.number_check?.status === "mismatch") {
      lines.push(`   ${hi ? "नंबर अंतर" : "Number diff"}: ${v.number_check.claim_values.join(", ")} vs ${v.number_check.passage_values.join(", ")}`);
    }
    lines.push("");
  });

  lines.push(
    hi
      ? "नोट: यह जानकारी सहायता के लिए है, कानूनी या वित्तीय सलाह नहीं।"
      : "Note: This is an information aid, not legal or financial advice."
  );
  lines.push("https://bolalikha.onrender.com");
  return lines.join("\n");
}

export default function ShareFamilyButton({ report, lang }: ShareFamilyButtonProps) {
  const hi = lang === "hi";
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const summary = buildFamilySummary(report, lang);
  const waHref = `https://wa.me/?text=${encodeURIComponent(summary)}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="share-family-wrap">
      <button
        type="button"
        className="btn-secondary btn-sm"
        onClick={() => setOpen((s) => !s)}
      >
        {open
          ? hi
            ? "परिवार सारांश छुपाएं"
            : "Hide Family Summary"
          : hi
            ? "परिवार / WhatsApp के साथ साझा करें"
            : "Share with Family / WhatsApp"}
      </button>

      {open && (
        <div className="share-family-panel panel-reveal">
          <p className="meta-small muted">
            {hi
              ? "यह सारांश केवल आपके डिवाइस पर बनता है — निजी ID या ऑडियो इसमें शामिल नहीं होता।"
              : "Generated locally on your device — no raw audio or personal IDs included."}
          </p>
          <pre className="share-family-pre">{summary}</pre>
          <div className="audio-btn-row">
            <button type="button" className="btn-primary btn-sm" onClick={handleCopy}>
              {copied ? (hi ? "कॉपी हो गया ✓" : "Copied ✓") : hi ? "सारांश कॉपी करें" : "Copy Summary"}
            </button>
            <a
              className="btn-secondary btn-sm share-wa-link"
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              {hi ? "WhatsApp में खोलें →" : "Open in WhatsApp →"}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
