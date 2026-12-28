import { useEffect, useState } from "react";

interface SceneMeta {
  id: number;
  tag: string;
  title: string;
  caption: string;
  durationMs: number;
}

const SCENES: SceneMeta[] = [
  {
    id: 0,
    tag: "01 · 3D Map",
    title: "Pick your Indian language",
    caption: "Tap any state on the 3D India map across 22 scheduled Indian languages + English (11 with native Bulbul voice).",
    durationMs: 3800,
  },
  {
    id: 1,
    tag: "02 · Saaras v4",
    title: "Hear & transcribe what was said",
    caption: "Upload a call/WhatsApp voice note or speak from memory. Saaras v4 captures codemix speech with word timestamps.",
    durationMs: 4200,
  },
  {
    id: 2,
    tag: "03 · Document AI",
    title: "Scan the policy PDF or photo",
    caption: "Document AI reads up to 150 pages, preserves tables, and keeps exact page numbers for every clause.",
    durationMs: 4000,
  },
  {
    id: 3,
    tag: "04 · Python + Prism",
    title: "Check numbers & judge claims",
    caption: "Plain Python compares amounts, years, % and negations — then Sarvam Prism returns a calibrated verdict.",
    durationMs: 4600,
  },
  {
    id: 4,
    tag: "05 · Proof + Translate",
    title: "Tap for proof, translate, listen & act",
    caption: "Tap a red claim to play the seller's clip, translate the verified English line into any of 23 languages, hear questions aloud, and draft a 30-day letter.",
    durationMs: 4400,
  },
];

const TICK_MS = 100;

export default function HowItWorksPlayer() {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(true);

  const scene = SCENES[sceneIdx];
  const progressPct = Math.min(100, (elapsed / scene.durationMs) * 100);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + TICK_MS;
        if (next >= scene.durationMs) {
          setSceneIdx((idx) => (idx + 1) % SCENES.length);
          return 0;
        }
        return next;
      });
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [playing, scene.durationMs]);

  function jumpTo(idx: number) {
    setSceneIdx(idx);
    setElapsed(0);
  }

  return (
    <div className="video-shell" id="how-it-works">
      <div className="video-topbar">
        <div className="video-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <span className="video-badge">
          <img
            src="/bolalikha-mascot.gif"
            alt=""
            className="video-mini-mascot"
            draggable={false}
          />
          <span className={playing ? "live-dot on" : "live-dot"} aria-hidden="true" />
          Walkthrough · Fictional Suraksha Plus sample
        </span>
        <button
          type="button"
          className="video-ctrl"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
        >
          {playing ? "Pause" : "Play"}
        </button>
      </div>

      {/* Animated Viewport Stage */}
      <div className="video-stage">
        <div key={scene.id} className="video-scene">
          {scene.id === 0 && (
            <div className="scene-grid-map">
              <div className="mini-lang-cloud">
                {[
                  { t: "हिन्दी", c: "#d97706" },
                  { t: "தமிழ்", c: "#059669" },
                  { t: "తెలుగు", c: "#0284c7" },
                  { t: "বাংলা", c: "#e11d48" },
                  { t: "ଓଡ଼ିଆ", c: "#7c3aed" },
                  { t: "मराठी", c: "#2563eb" },
                  { t: "ગુજરાતી", c: "#ea580c" },
                  { t: "ಕನ್ನಡ", c: "#65a30d" },
                  { t: "മലയാളം", c: "#0d9488" },
                  { t: "ਪੰਜਾਬੀ", c: "#ca8a04" },
                  { t: "অসমীয়া", c: "#10b981" },
                  { t: "नेपाली", c: "#6366f1" },
                  { t: "اردو", c: "#14b8a6" },
                  { t: "कोंकणी", c: "#06b6d4" },
                ].map((chip, i) => (
                  <span
                    key={chip.t}
                    className="mini-lang-pill"
                    style={{
                      animationDelay: `${i * 55}ms`,
                      borderColor: chip.c,
                      boxShadow: `0 6px 18px ${chip.c}22`,
                    }}
                  >
                    <i style={{ background: chip.c }} />
                    {chip.t}
                  </span>
                ))}
              </div>
              <div className="mini-map-hint">23 languages (11 native voice) · 36 states &amp; UTs clickable</div>
            </div>
          )}

          {scene.id === 1 && (
            <div className="scene-audio">
              <div className="scene-wave-row" aria-hidden="true">
                {Array.from({ length: 18 }).map((_, i) => (
                  <span key={i} style={{ animationDelay: `${(i % 7) * 90}ms` }} />
                ))}
              </div>
              <div className="scene-transcript">
                <span className="scene-time-pill">07.0s – 09.5s · saaras:v4 codemix</span>
                <p className="scene-type-line">
                  “Guaranteed <strong>12% return</strong> मिलेगा हर साल, एकदम FD की तरह।”
                </p>
                <div className="scene-extracted">
                  <span className="scene-chip">type: returns</span>
                  <span className="scene-chip">numbers: [&quot;12%&quot;]</span>
                  <span className="scene-chip">source: recording</span>
                </div>
              </div>
            </div>
          )}

          {scene.id === 2 && (
            <div className="scene-doc">
              <div className="scene-pdf-card">
                <div className="scene-scan-beam" aria-hidden="true" />
                <div className="scene-pdf-head">
                  <strong>Suraksha Plus — Page 2</strong>
                  <span className="scene-pdf-tag">FICTIONAL</span>
                </div>
                <div className="scene-pdf-line long" />
                <div className="scene-pdf-line highlight">
                  “Returns under Suraksha Plus are <strong>NOT guaranteed</strong>. … There is{" "}
                  <strong>NO guaranteed 10% or 12%</strong> annual return under Suraksha Plus.”
                </div>
                <div className="scene-pdf-line med" />
                <div className="scene-pdf-line short" />
              </div>
              <div className="scene-pdf-meta">
                <span>POST /doc-ai/v1/job/parse</span>
                <span>4 pages · HTML tables parsed</span>
              </div>
            </div>
          )}

          {scene.id === 3 && (
            <div className="scene-verify">
              <div className="scene-compare-row">
                <div className="scene-cmp-box bad">
                  <small>Python · Said</small>
                  <strong>12% guaranteed</strong>
                </div>
                <span className="scene-vs" aria-hidden="true">≠</span>
                <div className="scene-cmp-box doc">
                  <small>Python · Paper (p.2)</small>
                  <strong>NOT 12%</strong>
                </div>
              </div>
              <div className="scene-verdict-pop">
                <span className="scene-v-icon" aria-hidden="true">✕</span>
                <div>
                  <strong>PAPER SAYS OTHERWISE · Page 2</strong>
                  <span>Mismatch caught in code · Prism probability 96%</span>
                </div>
              </div>
            </div>
          )}

          {scene.id === 4 && (
            <div className="scene-action">
              <div className="scene-action-card">
                <span className="scene-action-badge">Clip · 7.0s – 9.5s</span>
                <div className="scene-clip-bar">
                  <span className="scene-clip-fill" />
                </div>
                <p className="scene-q-hi">
                  “क्या आप दिखा सकते हैं कि 12% गारंटीड रिटर्न कहाँ लिखा है?”
                </p>
                <div className="scene-action-footer">
                  <span className="scene-pill-dark">Translate · 23 langs</span>
                  <span className="scene-pill-dark">Bulbul · 11 voices</span>
                  <span className="scene-pill-soft">30-Day Free-Look</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Caption & Scrubber Timeline */}
      <div className="video-caption-bar">
        <div>
          <span className="video-scene-tag">{scene.tag}</span>
          <h3>{scene.title}</h3>
          <p>{scene.caption}</p>
        </div>
      </div>

      <div className="video-timeline" role="tablist" aria-label="Walkthrough scenes">
        {SCENES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={idx === sceneIdx}
            className={idx === sceneIdx ? "vt-item active" : "vt-item"}
            onClick={() => jumpTo(idx)}
          >
            <div className="vt-track">
              <div
                className="vt-fill"
                style={{
                  width:
                    idx < sceneIdx ? "100%" : idx === sceneIdx ? `${progressPct}%` : "0%",
                }}
              />
            </div>
            <span>{s.tag}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
