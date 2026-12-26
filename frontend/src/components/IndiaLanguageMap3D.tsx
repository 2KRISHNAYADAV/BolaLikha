import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import indiaMap from "@svg-maps/india";
import type { LanguageCode } from "../api/client";
import { LANGUAGE_OPTIONS, TAGLINES, getLangOption } from "../i18n/languages";

interface IndiaLanguageMap3DProps {
  disabled: boolean;
  onSelect: (lang: LanguageCode) => void;
}

// Map every real state/UT in @svg-maps/india (36 total) to its spoken language option.
const STATE_TO_LANG: Record<string, LanguageCode> = {
  // Hindi belt (North & Central)
  up: "hi",
  mp: "hi",
  rj: "hi",
  br: "hi",
  hr: "hi",
  hp: "hi",
  ut: "hi",
  jh: "hi",
  ct: "hi",
  dl: "hi",
  ch: "hi",
  // South India
  tn: "ta",
  py: "ta",
  ap: "te",
  tg: "te",
  ka: "kn",
  kl: "ml",
  ld: "ml",
  // East India
  wb: "bn",
  tr: "bn",
  or: "od",
  // West & North
  mh: "mr",
  ga: "mr",
  gj: "gu",
  dd: "gu",
  dn: "gu",
  pb: "pa",
  // Other states/UTs default to English (pan-India bridge)
  jk: "en",
  as: "en",
  ar: "en",
  mn: "en",
  ml: "en",
  mz: "en",
  nl: "en",
  sk: "en",
  an: "en",
};

const LANG_COLORS: Record<LanguageCode, { fill: string; active: string; glow: string }> = {
  hi: { fill: "#d97706", active: "#fbbf24", glow: "rgba(251, 191, 36, 0.72)" },
  en: { fill: "#285f73", active: "#38bdf8", glow: "rgba(56, 189, 248, 0.65)" },
  ta: { fill: "#059669", active: "#34d399", glow: "rgba(52, 211, 153, 0.72)" },
  te: { fill: "#0284c7", active: "#38bdf8", glow: "rgba(56, 189, 248, 0.72)" },
  kn: { fill: "#65a30d", active: "#a3e635", glow: "rgba(163, 230, 53, 0.70)" },
  ml: { fill: "#0d9488", active: "#2dd4bf", glow: "rgba(45, 212, 191, 0.72)" },
  bn: { fill: "#e11d48", active: "#fb7185", glow: "rgba(251, 113, 133, 0.72)" },
  od: { fill: "#7c3aed", active: "#a78bfa", glow: "rgba(167, 139, 250, 0.72)" },
  mr: { fill: "#2563eb", active: "#60a5fa", glow: "rgba(96, 165, 250, 0.72)" },
  gu: { fill: "#ea580c", active: "#fb923c", glow: "rgba(251, 146, 60, 0.72)" },
  pa: { fill: "#ca8a04", active: "#facc15", glow: "rgba(250, 204, 21, 0.72)" },
};

// Anchor state + tiny visual nudge (in SVG viewBox units) so labels never collide.
const PIN_ANCHORS: Array<{ lang: LanguageCode; stateId: string; dx: number; dy: number }> = [
  { lang: "pa", stateId: "pb", dx: -22, dy: -8 },
  { lang: "hi", stateId: "up", dx: 4, dy: -4 },
  { lang: "gu", stateId: "gj", dx: -14, dy: 2 },
  { lang: "mr", stateId: "mh", dx: -10, dy: 6 },
  { lang: "bn", stateId: "wb", dx: 18, dy: 4 },
  { lang: "od", stateId: "or", dx: 12, dy: 6 },
  { lang: "te", stateId: "tg", dx: 22, dy: 12 },
  { lang: "kn", stateId: "ka", dx: -22, dy: 6 },
  { lang: "ml", stateId: "kl", dx: -38, dy: 14 },
  { lang: "ta", stateId: "tn", dx: 34, dy: 16 },
];

const DEPTH_LAYERS = [
  { dy: 22, fill: "#031117", opacity: 0.78 },
  { dy: 17, fill: "#051c26", opacity: 0.92 },
  { dy: 13, fill: "#082936", opacity: 0.95 },
  { dy: 9, fill: "#0b3748", opacity: 0.97 },
  { dy: 5, fill: "#0f465c", opacity: 0.99 },
];

interface PinPoint {
  lang: LanguageCode;
  x: number;
  y: number;
}

export default function IndiaLanguageMap3D({ disabled, onSelect }: IndiaLanguageMap3DProps) {
  const [hoveredLang, setHoveredLang] = useState<LanguageCode | null>(null);
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const [is3D, setIs3D] = useState(true);
  const [tilt, setTilt] = useState({ rx: 19, ry: -6 });
  const [ripple, setRipple] = useState<{ x: number; y: number; key: number; color: string } | null>(null);
  const [pins, setPins] = useState<PinPoint[]>([]);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const viewBoxParts = useMemo(() => {
    const [, , w, h] = indiaMap.viewBox.split(" ").map(Number);
    return { w: w || 612, h: h || 696 };
  }, []);

  // Measure real SVG bounding boxes so every native-script pin sits dead-center on its state.
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const computed: PinPoint[] = [];
    for (const anchor of PIN_ANCHORS) {
      const el = svg.querySelector<SVGPathElement>(`[data-state-id="${anchor.stateId}"]`);
      if (!el) continue;
      const box = el.getBBox();
      computed.push({
        lang: anchor.lang,
        x: box.x + box.width / 2 + anchor.dx,
        y: box.y + box.height / 2 + anchor.dy,
      });
    }
    setPins(computed);
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!is3D || e.pointerType === "touch") return;
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      setTilt({
        rx: 17 - py * 14,
        ry: px * 18,
      });
    },
    [is3D]
  );

  const handlePointerLeave = useCallback(() => {
    setTilt({ rx: 19, ry: -6 });
    setHoveredLang(null);
    setHoveredState(null);
  }, []);

  const triggerSelect = useCallback(
    (lang: LanguageCode, stateName?: string, x?: number, y?: number) => {
      if (disabled) return;
      setHoveredLang(lang);
      if (stateName) setHoveredState(stateName);
      if (x !== undefined && y !== undefined) {
        setRipple({ x, y, key: Date.now(), color: LANG_COLORS[lang].active });
      }
      // Short 180ms visual pulse so user sees the ripple & highlight before advancing.
      window.setTimeout(() => onSelect(lang), 180);
    },
    [disabled, onSelect]
  );

  const activeLang: LanguageCode = hoveredLang ?? "hi";
  const activeOption = getLangOption(activeLang);
  const activeColor = LANG_COLORS[activeLang];

  const transformStyle = is3D
    ? `perspective(1200px) rotateX(${tilt.rx.toFixed(1)}deg) rotateY(${tilt.ry.toFixed(1)}deg)`
    : "perspective(1200px) rotateX(0deg) rotateY(0deg)";

  return (
    <div className="map3d-shell">
      {/* Header + 3D/Flat View Toggle */}
      <div className="map3d-head">
        <div>
          <h2 className="map3d-title">Tap your state to choose a language</h2>
          <p className="map3d-sub">
            11 Indian languages across North, South, East, West &amp; English — powered by Sarvam AI.
          </p>
        </div>
        <button
          type="button"
          className="map3d-toggle"
          onClick={() => setIs3D((v) => !v)}
          aria-pressed={is3D}
        >
          {is3D ? "3D View ON" : "Flat View"}
        </button>
      </div>

      {/* Atmospheric 3D Stage */}
      <div
        ref={stageRef}
        className="map3d-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {/* Ambient aurora glow orbs */}
        <div
          className="map3d-orb map3d-orb-1"
          style={{ background: activeColor.glow }}
          aria-hidden="true"
        />
        <div className="map3d-orb map3d-orb-2" aria-hidden="true" />
        <div className="map3d-grid" aria-hidden="true" />

        {/* Floating Live Preview Badge */}
        <div className="map3d-hud" aria-live="polite">
          <span
            className="map3d-hud-dot"
            style={{ background: activeColor.active, boxShadow: `0 0 12px ${activeColor.glow}` }}
          />
          <div>
            <div className="map3d-hud-top">
              <strong>{activeOption.nameNative}</strong>
              <span className="map3d-hud-eng">
                {activeOption.nameEnglish}
                {hoveredState ? ` · ${hoveredState}` : ""}
              </span>
            </div>
            <div className="map3d-hud-tagline">{TAGLINES[activeLang]}</div>
          </div>
          <span className="map3d-hud-cta">Click to start →</span>
        </div>

        {/* 3D Extruded SVG Map */}
        <div className="map3d-plane" style={{ transform: transformStyle }}>
          <svg
            ref={svgRef}
            className="map3d-svg"
            viewBox={`-56 -24 ${viewBoxParts.w + 112} ${viewBoxParts.h + 70}`}
            role="img"
            aria-label="Interactive 3D map of India to choose your language"
          >
            <defs>
              <filter id="mapDropShadow" x="-15%" y="-15%" width="130%" height="140%">
                <feGaussianBlur in="SourceAlpha" stdDeviation="12" />
                <feOffset dx="0" dy="26" />
                <feComponentTransfer>
                  <feFuncA type="linear" slope="0.55" />
                </feComponentTransfer>
                <feMerge>
                  <feMergeNode />
                </feMerge>
              </filter>
              <linearGradient id="surfaceSheen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
                <stop offset="45%" stopColor="rgba(255,255,255,0.04)" />
                <stop offset="100%" stopColor="rgba(0,0,0,0.18)" />
              </linearGradient>
              <filter id="stateGlow" x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="4.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Layer 0: Ground Shadow */}
            <g filter="url(#mapDropShadow)" opacity={0.85} pointerEvents="none">
              {indiaMap.locations.map((loc) => (
                <path key={`sh_${loc.id}`} d={loc.path} fill="#00080d" />
              ))}
            </g>

            {/* Layers 1-5: Real 3D Extruded Depth Stack */}
            {DEPTH_LAYERS.map((layer) => (
              <g
                key={`depth_${layer.dy}`}
                transform={`translate(0, ${layer.dy})`}
                opacity={layer.opacity}
                pointerEvents="none"
              >
                {indiaMap.locations.map((loc) => {
                  const lang = STATE_TO_LANG[loc.id] ?? "en";
                  const isActive = hoveredLang === lang;
                  return (
                    <path
                      key={`d_${layer.dy}_${loc.id}`}
                      d={loc.path}
                      fill={isActive ? "#1b4f61" : layer.fill}
                      stroke="rgba(0,0,0,0.22)"
                      strokeWidth="0.6"
                    />
                  );
                })}
              </g>
            ))}

            {/* Layer 6: Top Interactive States */}
            <g className="map3d-states">
              {indiaMap.locations.map((loc) => {
                const lang = STATE_TO_LANG[loc.id] ?? "en";
                const palette = LANG_COLORS[lang];
                const isActive = hoveredLang === lang;
                return (
                  <path
                    key={loc.id}
                    data-state-id={loc.id}
                    d={loc.path}
                    className={isActive ? "map3d-state active" : "map3d-state"}
                    style={{
                      fill: isActive ? palette.active : palette.fill,
                      filter: isActive ? "url(#stateGlow)" : undefined,
                      transform: isActive ? "translateY(-5px)" : "translateY(0px)",
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`${loc.name} — ${getLangOption(lang).nameEnglish}`}
                    onMouseEnter={() => {
                      setHoveredLang(lang);
                      setHoveredState(loc.name);
                    }}
                    onFocus={() => {
                      setHoveredLang(lang);
                      setHoveredState(loc.name);
                    }}
                    onClick={(e) => {
                      const pt = e.currentTarget.getBBox();
                      triggerSelect(lang, loc.name, pt.x + pt.width / 2, pt.y + pt.height / 2);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        triggerSelect(lang, loc.name);
                      }
                    }}
                  />
                );
              })}
            </g>

            {/* Specular Light Sheen Overlay */}
            <g pointerEvents="none" opacity={0.32}>
              {indiaMap.locations.map((loc) => (
                <path key={`sheen_${loc.id}`} d={loc.path} fill="url(#surfaceSheen)" />
              ))}
            </g>

            {/* Click Ripple Wave */}
            {ripple && (
              <circle
                key={ripple.key}
                cx={ripple.x}
                cy={ripple.y}
                r={8}
                fill="none"
                stroke={ripple.color}
                strokeWidth={4}
                className="map3d-ripple"
                pointerEvents="none"
              />
            )}

            {/* Layer 7: Floating Native-Script Language Pins */}
            <g className="map3d-pins">
              {pins.map((pin) => {
                const info = getLangOption(pin.lang);
                const palette = LANG_COLORS[pin.lang];
                const isActive = hoveredLang === pin.lang;
                const pillW = Math.max(66, info.nameNative.length * 10 + 20);
                return (
                  <g
                    key={`pin_${pin.lang}`}
                    className="map3d-pin"
                    transform={`translate(${pin.x}, ${pin.y})`}
                    onMouseEnter={() => {
                      setHoveredLang(pin.lang);
                      setHoveredState(null);
                    }}
                    onClick={() => triggerSelect(pin.lang, undefined, pin.x, pin.y)}
                  >
                    <g className={isActive ? "map3d-pin-inner active" : "map3d-pin-inner"}>
                      {/* Pulse ring */}
                      <circle
                        r={isActive ? 11 : 6}
                        fill={palette.glow}
                        className="map3d-pin-pulse"
                      />
                      {/* Glowing anchor dot */}
                      <circle r={4} fill="#ffffff" stroke={palette.active} strokeWidth={2} />
                      {/* Floating label pill */}
                      <g transform={`translate(${-pillW / 2}, -31)`}>
                        <rect
                          width={pillW}
                          height={24}
                          rx={12}
                          fill={isActive ? palette.active : "rgba(6, 22, 31, 0.88)"}
                          stroke={isActive ? "#ffffff" : palette.active}
                          strokeWidth={isActive ? 1.8 : 1.2}
                        />
                        <text
                          x={pillW / 2}
                          y={16}
                          textAnchor="middle"
                          fontSize={11.5}
                          fontWeight={700}
                          fill={isActive ? "#04151d" : "#f8fafc"}
                        >
                          {info.nameNative}
                        </text>
                      </g>
                    </g>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Attribution required by @svg-maps/india CC BY 4.0 */}
        <div className="map3d-credit">Map: @svg-maps/india (CC BY 4.0)</div>
      </div>

      {/* Compact Quick-Pick Language Chips (includes English pan-India + accessible fallback) */}
      <div className="map3d-chips" role="list" aria-label="Quick language buttons">
        {LANGUAGE_OPTIONS.map((l) => {
          const isActive = hoveredLang === l.code;
          const palette = LANG_COLORS[l.code];
          return (
            <button
              key={l.code}
              type="button"
              role="listitem"
              disabled={disabled}
              className={isActive ? "map3d-chip active" : "map3d-chip"}
              style={
                isActive
                  ? { borderColor: palette.active, boxShadow: `0 0 0 3px ${palette.glow}` }
                  : { borderColor: palette.fill }
              }
              onMouseEnter={() => {
                setHoveredLang(l.code);
                setHoveredState(null);
              }}
              onFocus={() => setHoveredLang(l.code)}
              onClick={() => triggerSelect(l.code)}
            >
              <span className="map3d-chip-dot" style={{ background: palette.active }} />
              <span>{l.nameNative}</span>
              <span className="map3d-chip-eng">{l.nameEnglish}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
