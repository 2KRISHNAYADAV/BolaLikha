import { useEffect, useRef } from "react";

interface LiveSoundWaveProps {
  active: boolean;
  stream?: MediaStream | null;
  height?: number;
}

/**
 * Multi-ribbon flowing sine-wave visualizer.
 * When given a live MediaStream (during mic recording), reacts to actual voice
 * amplitude via Web Audio API AnalyserNode; otherwise glides in a calm wave.
 */
export default function LiveSoundWave({ active, stream = null, height = 64 }: LiveSoundWaveProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let phase = 0;
    let audioCtx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    let source: MediaStreamAudioSourceNode | null = null;
    let dataArr: Uint8Array<ArrayBuffer> | null = null;

    if (active && stream && typeof AudioContext !== "undefined") {
      try {
        audioCtx = new AudioContext();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);
        dataArr = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      } catch {
        // Fallback to synthetic calm sine wave if AudioContext is blocked.
      }
    }

    const ribbons = [
      { color: "rgba(66, 133, 244, 0.72)", width: 2.6, amp: 1.0, freq: 0.022, speed: 0.065, offset: 0 },
      { color: "rgba(251, 146, 60, 0.68)", width: 2.2, amp: 0.78, freq: 0.028, speed: 0.052, offset: 1.4 },
      { color: "rgba(52, 168, 83, 0.64)", width: 2.0, amp: 0.62, freq: 0.032, speed: 0.044, offset: 2.8 },
    ];

    const drawFrame = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 320;
      const h = height;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      let energy = active ? 0.55 : 0.16;
      if (analyser && dataArr) {
        analyser.getByteFrequencyData(dataArr);
        let sum = 0;
        for (let i = 0; i < dataArr.length; i++) sum += dataArr[i];
        const avg = sum / dataArr.length / 255;
        energy = Math.max(0.22, Math.min(1.15, avg * 2.8 + 0.18));
      }

      const midY = h / 2;
      const maxAmp = (h / 2 - 6) * energy;

      for (const r of ribbons) {
        ctx.beginPath();
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.width;
        ctx.lineCap = "round";
        for (let x = 0; x <= w; x += 3) {
          const norm = x / w;
          // Taper cleanly to zero at left & right edges (Gemini/Siri silk envelope).
          const env = Math.sin(norm * Math.PI);
          const y =
            midY +
            Math.sin(x * r.freq + phase * (r.speed / 0.05) + r.offset) *
              maxAmp *
              r.amp *
              env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      phase += active ? 0.075 : 0.025;
      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (source) source.disconnect();
      if (audioCtx) audioCtx.close().catch(() => {});
    };
  }, [active, stream, height]);

  return (
    <div className={active ? "live-wave-box is-active" : "live-wave-box"} aria-hidden="true">
      <canvas ref={canvasRef} style={{ width: "100%", height }} />
    </div>
  );
}
