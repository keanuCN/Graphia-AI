import { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeKvCacheMemoryGB,
  generateKvCacheCurve,
  type KvCacheMode,
} from '../../utils/aiMath';
import { drawGlowDot } from '../../utils/canvasGlow';

interface StreamDot {
  x: number;
  lane: number; // -1 to 1
  speed: number;
}

const MODE_COLORS: Record<KvCacheMode, string> = {
  mha: '#FB7185',
  gqa: '#FBBF24',
  mla: '#38BDF8',
};

const MODE_SPREAD: Record<KvCacheMode, number> = {
  mha: 86,
  gqa: 36,
  mla: 11,
};

export function MlaSim() {
  const [contextK, setContextK] = useState(64);
  const [mode, setMode] = useState<KvCacheMode>('mla');

  const curve = useMemo(() => generateKvCacheCurve(), []);
  const mhaGB = computeKvCacheMemoryGB(contextK, 'mha');
  const gqaGB = computeKvCacheMemoryGB(contextK, 'gqa');
  const mlaGB = computeKvCacheMemoryGB(contextK, 'mla');
  const activeGB = mode === 'mha' ? mhaGB : mode === 'gqa' ? gqaGB : mlaGB;
  const savedPct = Number((((mhaGB - mlaGB) / mhaGB) * 100).toFixed(1));

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ contextK, mode, mhaGB, gqaGB, mlaGB, activeGB, curve });
  stateRef.current = { contextK, mode, mhaGB, gqaGB, mlaGB, activeGB, curve };

  const dotsRef = useRef<StreamDot[]>([]);
  const smoothSpreadRef = useRef(11);
  const smoothFillRef = useRef(0.05);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (dotsRef.current.length === 0) {
      for (let i = 0; i < 85; i++) {
        dotsRef.current.push({
          x: Math.random(),
          lane: Math.random() * 2 - 1,
          speed: 0.004 + Math.random() * 0.004,
        });
      }
    }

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

      const { contextK: ctxK, mode: curMode, mhaGB: mha, gqaGB: gqa, mlaGB: mla, activeGB: curGB, curve: pts } =
        stateRef.current;

      const color = MODE_COLORS[curMode];
      const targetSpread = MODE_SPREAD[curMode];
      smoothSpreadRef.current += (targetSpread - smoothSpreadRef.current) * 0.1;

      const maxTankGB = 320;
      const targetFill = Math.min(1, Math.sqrt(curGB / maxTankGB));
      smoothFillRef.current += (targetFill - smoothFillRef.current) * 0.1;

      const midY = h * 0.38;
      const funnelStart = w * 0.16;
      const funnelEnd = w * 0.34;
      const tankLeft = w * 0.44;
      const tankW = Math.min(170, w * 0.22);
      const tankRight = tankLeft + tankW;
      const outX = w * 0.86;

      // 1. Optical Compression Funnel Outline
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(funnelStart, midY - 90);
      ctx.lineTo(funnelEnd, midY - smoothSpreadRef.current);
      ctx.lineTo(funnelEnd, midY + smoothSpreadRef.current);
      ctx.lineTo(funnelStart, midY + 90);
      ctx.closePath();
      ctx.fillStyle = `${color}18`;
      ctx.fill();
      ctx.strokeStyle = `${color}99`;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        curMode === 'mla' ? 'W_DKV 低秩压缩' : curMode === 'gqa' ? 'GQA 8 组共享' : 'MHA 128 头全量',
        (funnelStart + funnelEnd) / 2,
        midY - 98
      );
      ctx.restore();

      // 2. Animate Tensor River Particles squeezing through Funnel into Tank and Out
      for (const d of dotsRef.current) {
        d.x += d.speed;
        if (d.x > 1) d.x = 0;

        const px = w * 0.04 + d.x * (outX - w * 0.04);
        let spread = 86;
        if (px < funnelStart) {
          spread = 86;
        } else if (px < funnelEnd) {
          const frac = (px - funnelStart) / (funnelEnd - funnelStart);
          spread = 86 + (smoothSpreadRef.current - 86) * frac;
        } else if (px < tankRight + 40) {
          spread = smoothSpreadRef.current;
        } else {
          const frac = Math.min(1, (px - (tankRight + 40)) / (outX - (tankRight + 40)));
          spread = smoothSpreadRef.current + (52 - smoothSpreadRef.current) * frac;
        }

        const py = midY + d.lane * spread;

        if (px > funnelStart) {
          drawGlowDot(ctx, px, py, 2.2, color);
        } else {
          ctx.fillStyle = '#64748B';
          ctx.beginPath();
          ctx.arc(px, py, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. GPU HBM Memory Tank (Visual Fluid Level)
      const tankTop = midY - 94;
      const tankH = 188;
      const fillH = Math.max(10, tankH * smoothFillRef.current);

      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      ctx.roundRect(tankLeft, tankTop, tankW, tankH, 14);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Clipped glowing fluid inside HBM tank
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(tankLeft + 2, tankTop + 2, tankW - 4, tankH - 4, 12);
      ctx.clip();
      const grad = ctx.createLinearGradient(0, tankTop + tankH - fillH, 0, tankTop + tankH);
      grad.addColorStop(0, `${color}DD`);
      grad.addColorStop(1, `${color}44`);
      ctx.fillStyle = grad;
      ctx.fillRect(tankLeft, tankTop + tankH - fillH, tankW, fillH);
      ctx.restore();

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 22px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${curGB} GB`, tankLeft + tankW / 2, midY - 4);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 11px "Noto Sans SC", sans-serif';
      ctx.fillText(`KV Cache (${ctxK}K)`, tankLeft + tankW / 2, midY + 18);
      ctx.restore();

      // 4. Right Side Attention Absorption Core
      ctx.save();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(outX - 48, midY - 46, 96, 92, 14);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '600 12px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(curMode === 'mla' ? '矩阵吸收' : '注意力头', outX, midY - 4);
      ctx.fillStyle = color;
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.fillText(curMode === 'mla' ? 'W_UK·W_Q' : 'Read K,V', outX, midY + 16);
      ctx.restore();

      // 5. Bottom Live Comparison Curve (MHA vs GQA vs MLA)
      const chartX = w * 0.08;
      const chartW = w * 0.84;
      const chartTop = h * 0.67;
      const chartBottom = h * 0.91;
      const chartH = chartBottom - chartTop;
      const maxCurveGB = pts[pts.length - 1].mhaGB;

      const xForK = (k: number) => chartX + ((k - 4) / 124) * chartW;
      const yForGB = (gb: number) => chartBottom - Math.sqrt(gb / maxCurveGB) * chartH;

      // Baseline
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(chartX, chartBottom);
      ctx.lineTo(chartX + chartW, chartBottom);
      ctx.stroke();

      const drawLine = (key: 'mhaGB' | 'gqaGB' | 'mlaGB', col: string, isFocus: boolean) => {
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          const x = xForK(pt.contextK);
          const y = yForGB(pt[key]);
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = col;
        ctx.globalAlpha = isFocus ? 1 : 0.4;
        ctx.lineWidth = isFocus ? 3 : 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      };

      drawLine('mhaGB', '#FB7185', curMode === 'mha');
      drawLine('gqaGB', '#FBBF24', curMode === 'gqa');
      drawLine('mlaGB', '#38BDF8', curMode === 'mla');

      // Cursor vertical line
      const cx = xForK(ctxK);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.4)';
      ctx.beginPath();
      ctx.moveTo(cx, chartTop);
      ctx.lineTo(cx, chartBottom);
      ctx.stroke();
      ctx.setLineDash([]);

      // Live Dots + Compact Value Labels
      const items: { val: number; col: string; lbl: string }[] = [
        { val: mha, col: '#FB7185', lbl: `MHA ${mha}G` },
        { val: gqa, col: '#FBBF24', lbl: `GQA ${gqa}G` },
        { val: mla, col: '#38BDF8', lbl: `MLA ${mla}G` },
      ];
      items.forEach((it) => {
        const y = yForGB(it.val);
        ctx.fillStyle = it.col;
        ctx.beginPath();
        ctx.arc(cx, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // X axis ticks
      ctx.fillStyle = '#64748B';
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      [4, 32, 64, 96, 128].forEach((k) => {
        ctx.fillText(`${k}K`, xForK(k), chartBottom + 15);
      });

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full h-full flex flex-col">
      <div className="relative h-[460px] sm:h-[540px] rounded-2xl bg-[#0D1018] border border-slate-800/80 canvas-dot-grid overflow-hidden">
        <div className="absolute top-4 left-4 z-10 pointer-events-none flex items-center gap-3">
          <span className="font-mono text-xs text-sky-400">c_KV = W_DKV · h_t</span>
          <span className="font-mono text-xs text-emerald-400 tabular-nums">
            MLA 相比 MHA 省显存 {savedPct}%
          </span>
        </div>

        <canvas
          ref={canvasRef}
          data-testid="mla-canvas"
          className="absolute inset-0 w-full h-full block"
          aria-label="MLA 低秩压缩漏斗与 HBM 显存水位动画画布"
        />
      </div>

      {/* Compact Floating Bottom Dock */}
      <div className="mt-3 px-4 py-3 rounded-xl bg-[#111520] border border-slate-800/90 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1.5" role="group" aria-label="切换 KV 缓存机制">
          {(['mha', 'gqa', 'mla'] as KvCacheMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === m
                  ? m === 'mla'
                    ? 'bg-sky-500 text-slate-950'
                    : m === 'gqa'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-rose-400 text-slate-950'
                  : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {m.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2.5">
            <label htmlFor="mla-ctx-slider" className="text-xs text-slate-400 whitespace-nowrap">
              上下文窗口
            </label>
            <input
              id="mla-ctx-slider"
              type="range"
              min={4}
              max={128}
              step={4}
              value={contextK}
              onChange={(e) => setContextK(Number(e.target.value))}
              className="w-32 sm:w-44 cursor-pointer"
            />
            <span className="font-mono text-xs text-sky-400 tabular-nums w-12">
              {contextK}K
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
            <span className="text-rose-400">MHA {mhaGB}G</span>
            <span className="text-amber-400">GQA {gqaGB}G</span>
            <span className="text-sky-400 font-semibold">MLA {mlaGB}G</span>
          </div>
        </div>
      </div>
    </div>
  );
}
