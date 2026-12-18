import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { computeTestTimeScaling } from '../../utils/aiMath';
import { drawGlowDot, drawHaloRing } from '../../utils/canvasGlow';

export function RlScalingSim() {
  const [budget, setBudget] = useState(8);
  const [useGrpo, setUseGrpo] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);

  const metrics = useMemo(() => computeTestTimeScaling(budget, useGrpo), [budget, useGrpo]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ budget, useGrpo, metrics, isPlaying });
  stateRef.current = { budget, useGrpo, metrics, isPlaying };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0; // Loops 0 -> 4 smoothly showing thought expansion, fail, backtrack, verify

    const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));

    const drawGrowingLine = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      progress: number,
      color: string,
      width: number,
      dashed = false
    ) => {
      if (progress <= 0) return;
      const ex = lerp(x1, x2, progress);
      const ey = lerp(y1, y2, progress);
      ctx.save();
      if (dashed) ctx.setLineDash([5, 5]);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.restore();
    };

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

      const { budget: bgt, useGrpo: grpo, metrics: m, isPlaying: playing } = stateRef.current;

      if (playing) {
        phase = (phase + 0.011) % 4.6;
      } else if (phase < 3.6) {
        phase = 3.8;
      }

      const isWide = w >= 720;
      const treeW = isWide ? w * 0.66 : w;
      const root = { x: treeW * 0.12, y: h * 0.52 };
      const fork = { x: treeW * 0.34, y: h * 0.52 };
      const badEnd = { x: treeW * 0.62, y: h * 0.24 };
      const goodMid = { x: treeW * 0.58, y: h * 0.74 };
      const verifyNode = { x: treeW * 0.84, y: h * 0.54 };

      // Extra candidate branches scaled by Thinking Budget
      const extraDepth = Math.min(4, Math.floor(Math.log2(bgt)));
      for (let i = 0; i < extraDepth; i++) {
        const subY = h * (0.28 + i * 0.14);
        const p = Math.max(0, Math.min(1, phase - 0.5 - i * 0.2));
        drawGrowingLine(fork.x, fork.y, treeW * 0.52, subY, p, 'rgba(148,163,184,0.22)', 1.2, true);
      }

      // Stage 1: Root -> Fork
      const p1 = Math.min(1, phase / 0.7);
      drawGrowingLine(root.x, root.y, fork.x, fork.y, p1, '#38BDF8', 3);

      // Stage 2: Fork -> Wrong Branch (flashes coral red & prunes)
      const p2 = Math.max(0, Math.min(1, (phase - 0.65) / 0.8));
      const isPruned = phase > 1.55;
      drawGrowingLine(
        fork.x,
        fork.y,
        badEnd.x,
        badEnd.y,
        p2,
        isPruned ? 'rgba(251, 113, 133, 0.7)' : '#38BDF8',
        2.4,
        isPruned
      );

      // Stage 3: Backtrack Aha! Spark flying from badEnd back to fork
      if (phase > 1.5 && phase < 2.35) {
        const bt = (phase - 1.5) / 0.85;
        const bx = lerp(badEnd.x, fork.x, bt);
        const by = lerp(badEnd.y, fork.y, bt);
        drawGlowDot(ctx, bx, by, 5.5, '#FBBF24');
        ctx.save();
        ctx.fillStyle = '#FBBF24';
        ctx.font = '600 11px "Noto Sans SC", sans-serif';
        ctx.fillText('Aha! 回溯', bx + 12, by - 10);
        ctx.restore();
      }

      // Stage 4: Fork -> Verified Reflection Path -> Final Answer
      const p3 = Math.max(0, Math.min(1, (phase - 2.15) / 0.8));
      drawGrowingLine(fork.x, fork.y, goodMid.x, goodMid.y, p3, '#FBBF24', 3);

      const p4 = Math.max(0, Math.min(1, (phase - 2.95) / 0.8));
      drawGrowingLine(goodMid.x, goodMid.y, verifyNode.x, verifyNode.y, p4, '#34D399', 3.4);

      // Draw Nodes
      const drawOrb = (x: number, y: number, r: number, col: string, label: string, sub?: string) => {
        ctx.save();
        drawHaloRing(ctx, x, y, r + 7, col, 0.18);
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '600 12px "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x, sub ? y - 5 : y);
        if (sub) {
          ctx.fillStyle = col;
          ctx.font = '500 10px "IBM Plex Mono", monospace';
          ctx.fillText(sub, x, y + 11);
        }
        ctx.restore();
      };

      drawOrb(root.x, root.y, 28, '#38BDF8', '问题');
      if (p1 > 0.8) drawOrb(fork.x, fork.y, 22, '#94A3B8', '分支');
      if (p2 > 0.85) drawOrb(badEnd.x, badEnd.y, 24, '#FB7185', '剪枝 ✕');
      if (p3 > 0.85) drawOrb(goodMid.x, goodMid.y, 26, '#FBBF24', '反思');
      if (p4 > 0.85) drawOrb(verifyNode.x, verifyNode.y, 32, '#34D399', `${m.accuracy}%`, grpo ? 'GRPO' : 'PPO');

      // Right Side Live Scaling Law Curve (on wide viewports)
      if (isWide) {
        const cx = treeW + 26;
        const cw = w - cx - 28;
        const cTop = h * 0.24;
        const cBot = h * 0.78;
        const cH = cBot - cTop;

        const xForB = (b: number) => cx + (Math.log2(b) / 4) * cw;
        const yForA = (acc: number) => cBot - ((acc - 30) / 70) * cH;

        ctx.save();
        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('TEST-TIME SCALING', cx, cTop - 22);

        // Axes
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1;
        [40, 60, 80, 100].forEach((v) => {
          const y = yForA(v);
          ctx.beginPath();
          ctx.moveTo(cx, y);
          ctx.lineTo(cx + cw, y);
          ctx.stroke();
        });

        // Glowing Curve
        ctx.beginPath();
        m.curve.forEach((pt, idx) => {
          const x = xForB(pt.budget);
          const y = yForA(pt.accuracy);
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Current Budget Beacon
        const bx = xForB(bgt);
        const by = yForA(m.accuracy);
        drawGlowDot(ctx, bx, by, 6, '#34D399');

        ctx.fillStyle = '#34D399';
        ctx.font = '700 13px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${m.accuracy}%`, bx, by - 14);

        ctx.fillStyle = '#64748B';
        ctx.font = '500 10px "IBM Plex Mono", monospace';
        [1, 2, 4, 8, 16].forEach((b) => {
          ctx.fillText(`${b}x`, xForB(b), cBot + 16);
        });
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full h-full flex flex-col">
      <div className="relative h-[460px] sm:h-[540px] rounded-2xl bg-[#0D1018] border border-slate-800/80 canvas-dot-grid overflow-hidden">
        <div className="absolute top-4 left-4 z-10 pointer-events-none flex items-center gap-3">
          <span className="font-mono text-xs text-sky-400">
            A_i = (r_i - μ) / σ
          </span>
          <span className="font-mono text-xs text-emerald-400 tabular-nums">
            RL 训练显存：{metrics.memoryOverheadPct}%
          </span>
        </div>

        <canvas
          ref={canvasRef}
          data-testid="rl-canvas"
          className="absolute inset-0 w-full h-full block"
          aria-label="强化学习慢思考推理树生长与回溯动画画布"
        />
      </div>

      {/* Compact Floating Bottom Dock */}
      <div className="mt-3 px-4 py-3 rounded-xl bg-[#111520] border border-slate-800/90 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1.5" role="group" aria-label="切换强化学习算法">
          <button
            type="button"
            onClick={() => setUseGrpo(true)}
            aria-pressed={useGrpo}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              useGrpo ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800/70 text-slate-300'
            }`}
          >
            GRPO (省 50% 显存)
          </button>
          <button
            type="button"
            onClick={() => setUseGrpo(false)}
            aria-pressed={!useGrpo}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              !useGrpo ? 'bg-sky-500 text-slate-950' : 'bg-slate-800/70 text-slate-300'
            }`}
          >
            PPO (含 Critic)
          </button>
        </div>

        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2.5">
            <label htmlFor="rl-budget-slider" className="text-xs text-slate-400 whitespace-nowrap">
              思考预算
            </label>
            <input
              id="rl-budget-slider"
              type="range"
              min={1}
              max={16}
              step={1}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-28 sm:w-40 cursor-pointer"
            />
            <span className="font-mono text-xs text-sky-400 tabular-nums w-9">{budget}x</span>
          </div>

          <button
            type="button"
            onClick={() => setIsPlaying((v) => !v)}
            aria-label={isPlaying ? '暂停推理树生长' : '播放推理树生长'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 text-slate-100 hover:bg-slate-700 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? '暂停' : '播放'}
          </button>
        </div>
      </div>
    </div>
  );
}
