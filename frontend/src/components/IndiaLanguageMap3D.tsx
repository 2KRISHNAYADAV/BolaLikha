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

// Light, airy, low-intensity Google-style pastel palette (orange, blue, green, soft tones).
const LANG_COLORS: Record<LanguageCode, { fill: string; active: string; rim: string; glow: string }> = {
  hi: { fill: "#ffdcb3", active: "#fb923c", rim: "#ea580c", glow: "rgba(251, 146, 60, 0.34)" },
  en: { fill: "#dce7f7", active: "#60a5fa", rim: "#2563eb", glow: "rgba(66, 133, 244, 0.30)" },
  ta: { fill: "#c8f3dc", active: "#34a853", rim: "#15803d", glow: "rgba(52, 168, 83, 0.30)" },
  te: { fill: "#cbe9fb", active: "#42a5f5", rim: "#0284c7", glow: "rgba(66, 165, 245, 0.32)" },
  kn: { fill: "#e3f5c4", active: "#84cc16", rim: "#4d7c0f", glow: "rgba(132, 204, 22, 0.30)" },
  ml: { fill: "#c7f2eb", active: "#26a69a", rim: "#0f766e", glow: "rgba(38, 166, 154, 0.30)" },
  bn: { fill: "#ffd8e0", active: "#f06292", rim: "#be123c", glow: "rgba(240, 98, 146, 0.30)" },
  od: { fill: "#e5ddff", active: "#8b5cf6", rim: "#6d28d9", glow: "rgba(139, 92, 246, 0.30)" },
  mr: { fill: "#cfe2ff", active: "#4285f4", rim: "#1d4ed8", glow: "rgba(66, 133, 244, 0.32)" },
  gu: { fill: "#ffe4cc", active: "#ff8a4c", rim: "#c2410c", glow: "rgba(255, 138, 76, 0.32)" },
  pa: { fill: "#fdf0b4", active: "#fbbc04", rim: "#a16207", glow: "rgba(251, 188, 4, 0.32)" },
};

// Anchor state + nudge (viewBox units) so every native-script pin sits cleanly inside its region.
const PIN_ANCHORS: Array<{ lang: LanguageCode; stateId: string; dx: number; dy: number }> = [
  { lang: "pa", stateId: "pb", dx: -16, dy: -6 },
  { lang: "hi", stateId: "up", dx: 4, dy: -2 },
  { lang: "gu", stateId: "gj", dx: -12, dy: 4 },
  { lang: "mr", stateId: "mh", dx: -8, dy: 6 },
  { lang: "bn", stateId: "wb", dx: 18, dy: 2 },
  { lang: "od", stateId: "or", dx: 12, dy: 6 },
  { lang: "te", stateId: "tg", dx: 20, dy: 10 },
  { lang: "kn", stateId: "ka", dx: -20, dy: 6 },
  { lang: "ml", stateId: "kl", dx: -36, dy: 12 },
  { lang: "ta", stateId: "tn", dx: 34, dy: 14 },
];

// Soft sculpted ceramic-white/cool-slate 3D relief walls.
const DEPTH_LAYERS = [
  { dy: 15, fill: "#b9c7db", opacity: 0.72 },
  { dy: 11, fill: "#cbd7e8", opacity: 0.90 },
  { dy: 7, fill: "#dce4f0", opacity: 0.95 },
  { dy: 3.5, fill: "#eaeff7", opacity: 0.98 },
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
  const [tilt, setTilt] = useState({ rx: 14, ry: -4 });
  const [ripple, setRipple] = useState<{ x: number; y: number; key: number; color: string } | null>(null);
  const [pins, setPins] = useState<PinPoint[]>([]);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const viewBoxParts = useMemo(() => {
    const [, , w, h] = indiaMap.viewBox.split(" ").map(Number);
    return { w: w || 612, h: h || 696 };
  }, []);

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
        rx: 13 - py * 10,
        ry: px * 12,
      });
    },
    [is3D]
  );

  const handlePointerLeave = useCallback(() => {
    setTilt({ rx: 14, ry: -4 });
    setHoveredLang(null);
    setHoveredState(null);
  }, []);

  const triggerSelect = useCallback(
    (lang: LanguageCode, stateName?: string, x?: number, y?: number) => {
      if (disabled) return;
      setHoveredLang(lang);
      if (stateName) setHoveredState(stateName);
      if (x !== undefined && y !== undefined) {
        setRipple({ x, y, key: Date.now(), color: LANG_COLORS[lang].rim });
      }
      window.setTimeout(() => onSelect(lang), 160);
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
    <div className="map3d-layout">
      {/* Left Rail: Title, Live Preview Card & Compact 11-Language Pills */}
      <aside className="map3d-rail">
        <div className="map3d-rail-head">
          <div>
            <h2 className="map3d-title">Choose your language</h2>
            <p className="map3d-sub">Tap a state on the map or pick below.</p>
          </div>
          <button
            type="button"
            className="map3d-toggle"
            onClick={() => setIs3D((v) => !v)}
            aria-pressed={is3D}
          >
            {is3D ? "3D" : "Flat"}
          </button>
        </div>

        {/* Live Hover / Focus Preview Card */}
        <div
          className="map3d-preview"
          style={{ borderColor: activeColor.active, background: `linear-gradient(135deg, #ffffff 0%, ${activeColor.fill}66 100%)` }}
          aria-live="polite"
        >
          <div className="map3d-preview-top">
            <span className="map3d-preview-dot" style={{ background: activeColor.active }} />
            <strong>{activeOption.nameNative}</strong>
            <span className="map3d-preview-eng">
              {activeOption.nameEnglish}
              {hoveredState ? ` · ${hoveredState}` : ""}
            </span>
          </div>
          <p className="map3d-preview-tag">{TAGLINES[activeLang]}</p>
          <button
            type="button"
            className="map3d-start-btn"
            disabled={disabled}
            onClick={() => triggerSelect(activeLang)}
          >
            Continue in {activeOption.nameEnglish} →
          </button>
        </div>

        {/* Compact 2-Column Quick-Pick Pills */}
        <div className="map3d-chips" role="list" aria-label="All 11 supported languages">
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
                    ? {
                        borderColor: palette.active,
                        background: `${palette.fill}88`,
                        boxShadow: `0 0 0 2px ${palette.glow}`,
                      }
                    : undefined
                }
                onMouseEnter={() => {
                  setHoveredLang(l.code);
                  setHoveredState(null);
                }}
                onFocus={() => setHoveredLang(l.code)}
                onClick={() => triggerSelect(l.code)}
              >
                <span className="map3d-chip-dot" style={{ background: palette.active }} />
                <span className="map3d-chip-native">{l.nameNative}</span>
                <span className="map3d-chip-eng">{l.nameEnglish}</span>
              </button>
            );
          })}
        </div>

        <p className="map3d-credit">
          This is an information aid, not legal or financial advice. Map: @svg-maps/india (CC BY 4.0).
        </p>
      </aside>

      {/* Right Canvas: Full-Fit Light 3D India Map (Zero Scroll at 100% Zoom) */}
      <div
        ref={stageRef}
        className="map3d-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {/* Airy low-intensity Google-style RGB + orange/green/blue aura washes */}
        <div className="map3d-aura-orange" aria-hidden="true" />
        <div className="map3d-aura-blue" aria-hidden="true" />
        <div className="map3d-aura-green" aria-hidden="true" />
        <div className="map3d-dots" aria-hidden="true" />

        <div className="map3d-plane" style={{ transform: transformStyle }}>
          <svg
            ref={svgRef}
            className="map3d-svg"
            viewBox={`-44 -14 ${viewBoxParts.w + 88} ${viewBoxParts.h + 44}`}
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Interactive 3D map of India to choose your language"
          >
            <defs>
              <filter id="mapSoftShadow" x="-12%" y="-10%" width="128%" height="132%">
                <feGaussianBlur in="SourceAlpha" stdDeviation="10" />
                <feOffset dx="0" dy="18" />
                <feComponentTransfer>
                  <feFuncA type="linear" slope="0.16" />
                </feComponentTransfer>
                <feMerge>
                  <feMergeNode />
                </feMerge>
              </filter>
              <linearGradient id="lightSheen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.48)" />
                <stop offset="50%" stopColor="rgba(255,255,255,0.08)" />
                <stop offset="100%" stopColor="rgba(15,23,42,0.06)" />
              </linearGradient>
              <filter id="stateLift" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#0f172a" floodOpacity="0.18" />
              </filter>
            </defs>

            {/* Layer 0: Soft Ground Shadow */}
            <g filter="url(#mapSoftShadow)" pointerEvents="none">
              {indiaMap.locations.map((loc) => (
                <path key={`sh_${loc.id}`} d={loc.path} fill="#64748b" />
              ))}
            </g>

            {/* Layers 1-4: Sculpted Light Ceramic 3D Depth Stack */}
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
                      fill={isActive ? LANG_COLORS[lang].rim : layer.fill}
                      fillOpacity={isActive ? 0.35 : 1}
                      stroke="rgba(148,163,184,0.28)"
                      strokeWidth="0.5"
                    />
                  );
                })}
              </g>
            ))}

            {/* Layer 5: Interactive Soft Pastel States */}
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
                      stroke: isActive ? "#ffffff" : "rgba(255,255,255,0.92)",
                      strokeWidth: isActive ? 1.4 : 0.75,
                      filter: isActive ? "url(#stateLift)" : undefined,
                      transform: isActive ? "translateY(-4px)" : "translateY(0px)",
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

            {/* Subtle Surface Sheen */}
            <g pointerEvents="none" opacity={0.4}>
              {indiaMap.locations.map((loc) => (
                <path key={`sheen_${loc.id}`} d={loc.path} fill="url(#lightSheen)" />
              ))}
            </g>

            {/* Click Ripple */}
            {ripple && (
              <circle
                key={ripple.key}
                cx={ripple.x}
                cy={ripple.y}
                r={8}
                fill="none"
                stroke={ripple.color}
                strokeWidth={3.5}
                className="map3d-ripple"
                pointerEvents="none"
              />
            )}

            {/* Layer 6: Frosted White Native-Script Pins */}
            <g className="map3d-pins">
              {pins.map((pin) => {
                const info = getLangOption(pin.lang);
                const palette = LANG_COLORS[pin.lang];
                const isActive = hoveredLang === pin.lang;
                const pillW = Math.max(60, info.nameNative.length * 9.6 + 18);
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
                      <circle r={isActive ? 10 : 5.5} fill={palette.glow} className="map3d-pin-pulse" />
                      <circle r={3.6} fill={palette.active} stroke="#ffffff" strokeWidth={1.6} />
                      <g transform={`translate(${-pillW / 2}, -28)`}>
                        <rect
                          width={pillW}
                          height={22}
                          rx={11}
                          fill={isActive ? palette.active : "rgba(255, 255, 255, 0.94)"}
                          stroke={isActive ? "#ffffff" : palette.active}
                          strokeWidth={isActive ? 1.4 : 1}
                        />
                        <text
                          x={pillW / 2}
                          y={14.8}
                          textAnchor="middle"
                          fontSize={11}
                          fontWeight={700}
                          fill={isActive ? "#ffffff" : "#182033"}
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
      </div>
    </div>
  );
}
