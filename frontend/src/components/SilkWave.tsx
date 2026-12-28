interface SilkWaveProps {
  flip?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Multi-layer gently drifting pastel silk wave divider
 * (low-intensity saffron, blue, and mint green blending seamlessly into glass).
 */
export default function SilkWave({ flip = false, compact = false, className = "" }: SilkWaveProps) {
  return (
    <div
      className={`silk-wave-wrap${flip ? " silk-wave-flip" : ""}${compact ? " silk-wave-compact" : ""} ${className}`}
      aria-hidden="true"
    >
      <svg
        className="silk-wave-svg"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
      >
        <path
          className="silk-path silk-p1"
          d="M0,48 C220,104 420,4 720,56 C1020,108 1220,14 1440,58 L1440,120 L0,120 Z"
          fill="rgba(251, 146, 60, 0.14)"
        />
        <path
          className="silk-path silk-p2"
          d="M0,64 C260,12 490,112 790,54 C1080,-2 1260,96 1440,50 L1440,120 L0,120 Z"
          fill="rgba(66, 133, 244, 0.14)"
        />
        <path
          className="silk-path silk-p3"
          d="M0,76 C240,118 520,26 840,78 C1100,120 1280,36 1440,72 L1440,120 L0,120 Z"
          fill="rgba(52, 168, 83, 0.11)"
        />
        <path
          d="M0,92 C320,64 640,118 960,86 C1180,64 1340,96 1440,88 L1440,120 L0,120 Z"
          fill="rgba(255, 255, 255, 0.18)"
        />
      </svg>
    </div>
  );
}
