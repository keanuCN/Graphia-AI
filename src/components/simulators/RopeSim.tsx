import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { computeRopeVectors } from '../../utils/aiMath';
import { drawGlowDot } from '../../utils/canvasGlow';

export function RopeSim() {
  const [posM, setPosM] = useState(2);
  const [posN, setPosN] = useState(5);
  const [yarnExtended, setYarnExtended] = useState(false);

  const stepDeg = yarnExtended ? 11 : 18;
  const rope = useMemo(() => computeRopeVectors(posM, posN, stepDeg), [posM, posN, stepDeg]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetRef = useRef({ posM, posN, stepDeg, rope });
  targetRef.current = { posM, posN, stepDeg, rope };

  // Smooth spring angles for butter-smooth vector rotation!
  const animAnglesRef = useRef({ radM: 0, radN: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const parent = canvas.parentElement;
      const w = Math.min(2000, Math.max(320, parent?.clientWidth || 800));
      const h = Math.min(1000, Math.max(420, parent?.clientHeight || 520));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const { posM: m, posN: n, stepDeg: sDeg, rope: curRope } = targetRef.current;
      const targetRadM = ((m * sDeg) * Math.PI) / 180;
      const targetRadN = ((n * sDeg + 15) * Math.PI) / 180;

      animAnglesRef.current.radM += (targetRadM - animAnglesRef.current.radM) * 0.12;
      animAnglesRef.current.radN += (targetRadN - animAnglesRef.current.radN) * 0.12;

      const radM = animAnglesRef.current.radM;
      const radN = animAnglesRef.current.radN;

      const isWide = w >= 700;
      const cx = isWide ? w * 0.34 : w * 0.5;
      const cy = h * 0.52;
      const r = Math.min(h * 0.34, isWide ? w * 0.22 : w * 0.34);

      // 1. Concentric Polar Radar Rings
      ctx.save();
      [0.35, 0.68, 1].forEach((f) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r * f, 0, Math.PI * 2);
        ctx.strokeStyle = f === 1 ? 'rgba(148, 163, 184, 0.35)' : 'rgba(148, 163, 184, 0.12)';
        ctx.lineWidth = f === 1 ? 1.5 : 1;
        ctx.stroke();
      });

      // Cross axes
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.beginPath();
      ctx.moveTo(cx - r - 24, cy);
      ctx.lineTo(cx + r + 24, cy);
      ctx.moveTo(cx, cy - r - 24);
      ctx.lineTo(cx, cy + r + 24);
      ctx.stroke();

      // 2. Shaded Relative Angle Sector between Q and K (Visual proof that wedge size stays locked!)
      const startA = -radM;
      const endA = -radN;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r * 0.68, startA, endA, radN > radM);
      ctx.closePath();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fill();

      // 3. Draw Q Vector (Sky)
      const qx = cx + Math.cos(radM) * r;
      const qy = cy - Math.sin(radM) * r;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(qx, qy);
      ctx.stroke();
      drawGlowDot(ctx, qx, qy, 6.5, '#38BDF8');
      ctx.fillStyle = '#38BDF8';
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.fillText(`Q(m=${m})`, qx + (Math.cos(radM) >= 0 ? 12 : -60), qy + (Math.sin(radM) >= 0 ? -10 : 18));

      // 4. Draw K Vector (Amber)
      const kx = cx + Math.cos(radN) * r;
      const ky = cy - Math.sin(radN) * r;
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(kx, ky);
      ctx.stroke();
      drawGlowDot(ctx, kx, ky, 6.5, '#FBBF24');
      ctx.fillStyle = '#FBBF24';
      ctx.fillText(`K(n=${n})`, kx + (Math.cos(radN) >= 0 ? 12 : -60), ky + (Math.sin(radN) >= 0 ? -10 : 18));

      // Center pivot
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 5. Right Side Cosine Invariance Meter & Wave (on wide viewports)
      if (isWide) {
        const panelX = w * 0.64;
        const panelW = w * 0.3;
        const waveY = h * 0.56;

        ctx.save();
        // Big crisp numeric proof
        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 11px "IBM Plex Mono", monospace';
        ctx.fillText('RELATIVE DISTANCE |m - n|', panelX, h * 0.24);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 30px "IBM Plex Mono", monospace';
        ctx.fillText(`${Math.abs(m - n)} · Δθ=${curRope.relativeDeg}°`, panelX, h * 0.32);

        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 11px "IBM Plex Mono", monospace';
        ctx.fillText('DOT PRODUCT ⟨R_m·q, R_n·k⟩', panelX, h * 0.42);
        ctx.fillStyle = '#34D399';
        ctx.font = '700 30px "IBM Plex Mono", monospace';
        ctx.fillText(curRope.dotScore.toFixed(3), panelX, h * 0.5);

        // Cosine wave plot showing where current |m-n| sits
        const waveTop = waveY + 24;
        const waveH = 74;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.beginPath();
        ctx.moveTo(panelX, waveTop + waveH / 2);
        ctx.lineTo(panelX + panelW, waveTop + waveH / 2);
        ctx.stroke();

        ctx.beginPath();
        for (let px = 0; px <= panelW; px += 3) {
          const frac = px / panelW;
          const distSteps = frac * 14;
          const angle = ((distSteps * sDeg + 15) * Math.PI) / 180;
          const val = Math.cos(angle);
          const y = waveTop + waveH / 2 - val * (waveH / 2 - 4);
          if (px === 0) ctx.moveTo(panelX + px, y);
          else ctx.lineTo(panelX + px, y);
        }
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Current relative distance beacon on wave
        const bx = panelX + (Math.abs(m - n) / 14) * panelW;
        const by = waveTop + waveH / 2 - curRope.dotScore * (waveH / 2 - 4);
        drawGlowDot(ctx, bx, by, 5.5, '#34D399');
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const shiftBoth = () => {
    setPosM((m) => (m + 2 > 14 ? 0 : m + 2));
    setPosN((n) => (n + 2 > 14 ? (posN - posM + 15) % 15 : n + 2));
  };

  return (
    <div className="relative w-full h-full flex flex-col">
      <div className="relative h-[460px] sm:h-[540px] rounded-2xl bg-[#0D1018] border border-slate-800/80 canvas-dot-grid overflow-hidden">
        <div className="absolute top-4 left-4 z-10 pointer-events-none flex items-center gap-3">
          <span className="font-mono text-xs text-sky-400">
            ⟨R_m·q, R_n·k⟩ = qᵀ·R_(n-m)·k
          </span>
          <span className="text-xs text-slate-500">点击“同步平移”验证夹角与内积不变</span>
        </div>

        <canvas
          ref={canvasRef}
          data-testid="rope-canvas"
          className="absolute inset-0 w-full h-full block"
          aria-label="RoPE 复平面向量旋转不变性实时动画画布"
        />
      </div>

      {/* Compact Floating Bottom Dock */}
      <div className="mt-3 px-4 py-3 rounded-xl bg-[#111520] border border-slate-800/90 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <label htmlFor="rope-m-slider" className="text-xs text-sky-400 font-mono">
              m={posM}
            </label>
            <input
              id="rope-m-slider"
              type="range"
              min={0}
              max={14}
              step={1}
              value={posM}
              onChange={(e) => setPosM(Number(e.target.value))}
              className="w-24 sm:w-32 cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="rope-n-slider" className="text-xs text-amber-400 font-mono">
              n={posN}
            </label>
            <input
              id="rope-n-slider"
              type="range"
              min={0}
              max={14}
              step={1}
              value={posN}
              onChange={(e) => setPosN(Number(e.target.value))}
              className="w-24 sm:w-32 cursor-pointer"
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={yarnExtended}
            onClick={() => setYarnExtended((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              yarnExtended
                ? 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                : 'bg-slate-800/60 border-slate-700 text-slate-400'
            }`}
          >
            YaRN 长文本缩放：{yarnExtended ? '开' : '关'}
          </button>

          <button
            type="button"
            onClick={shiftBoth}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            同步平移 (+2)
          </button>
        </div>
      </div>
    </div>
  );
}
