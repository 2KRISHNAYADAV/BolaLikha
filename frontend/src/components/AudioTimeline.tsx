import type { LanguageCode, VerdictItem } from "../api/client";
import { VERDICT_CLASSES, VERDICT_ICONS, getVerdictLabel } from "../i18n/languages";

interface AudioTimelineProps {
  verdicts: VerdictItem[];
  lang: LanguageCode;
  onSelect: (item: VerdictItem) => void;
}

export default function AudioTimeline({ verdicts, lang, onSelect }: AudioTimelineProps) {
  const hi = lang === "hi";
  const timed = verdicts.filter(
    (v): v is VerdictItem & { audio_start: number; audio_end: number } =>
      v.audio_start !== null && v.audio_end !== null && v.audio_end > v.audio_start
  );

  if (timed.length === 0) return null;

  const maxEnd = Math.max(...timed.map((t) => t.audio_end), 1);
  const totalLabel = `${maxEnd.toFixed(1)}s`;

  return (
    <div className="timeline-card" aria-label={hi ? "ऑडियो दावा टाइमलाइन" : "Audio claim timeline"}>
      <div className="timeline-head">
        <strong>{hi ? "रिकॉर्डिंग टाइमलाइन — किसी भी हिस्से पर टैप करें" : "Recording timeline — tap any segment"}</strong>
        <span className="meta-small muted">0.0s – {totalLabel}</span>
      </div>

      <div className="timeline-rail" role="list">
        {timed.map((item) => {
          const leftPct = Math.max(0, Math.min(96, (item.audio_start / maxEnd) * 100));
          const rawWidth = ((item.audio_end - item.audio_start) / maxEnd) * 100;
          const widthPct = Math.max(8, Math.min(100 - leftPct, rawWidth));
          const vCls = VERDICT_CLASSES[item.verdict];
          const vIcon = VERDICT_ICONS[item.verdict];
          const vLabel = getVerdictLabel(item.verdict, lang);

          return (
            <button
              key={item.claim_id}
              type="button"
              role="listitem"
              className={`timeline-seg ${vCls}`}
              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
              onClick={() => onSelect(item)}
              title={`${item.audio_start.toFixed(1)}s–${item.audio_end.toFixed(1)}s · ${vLabel}: ${item.claim_text_original}`}
              aria-label={`${vLabel}, ${item.audio_start.toFixed(1)}s to ${item.audio_end.toFixed(1)}s`}
            >
              <span aria-hidden="true">{vIcon}</span>
              <span className="timeline-seg-time">{item.audio_start.toFixed(0)}s</span>
            </button>
          );
        })}
      </div>

      <div className="timeline-axis" aria-hidden="true">
        <span>0s</span>
        <span>{(maxEnd / 2).toFixed(0)}s</span>
        <span>{maxEnd.toFixed(0)}s</span>
      </div>
    </div>
  );
}
