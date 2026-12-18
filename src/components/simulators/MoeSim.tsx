import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import {
  MOE_EXPERT_LABELS,
  MOE_TOKEN_SAMPLES,
  computeMoeRouting,
} from '../../utils/aiMath';
import { drawGlowDot, drawHaloRing } from '../../utils/canvasGlow';

interface TokenSpark {
  t: number;
  speed: number;
  stage: 'in' | 'route' | 'shared' | 'out';
  expertIdx: number;
  color: string;
}

const DOMAIN_COLORS = ['#38BDF8', '#A78BFA', '#FBBF24', '#34D399'];

export function MoeSim() {
  const [tokenIdx, setTokenIdx] = useState(0);
  const [topK, setTopK] = useState(2);
  const [useSharedExpert, setUseSharedExpert] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);

  const sample = MOE_TOKEN_SAMPLES[tokenIdx];
  const routing = useMemo(
    () => computeMoeRouting(sample.logits, topK, useSharedExpert),
    [sample, topK, useSharedExpert]
  );

  // Auto-cycle token domain gently while playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setTokenIdx((prev) => (prev + 1) % MOE_TOKEN_SAMPLES.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ sample, routing, tokenIdx, topK, useSharedExpert, isPlaying });
  stateRef.current = { sample, routing, tokenIdx, topK, useSharedExpert, isPlaying };

  const sparksRef = useRef<TokenSpark[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (sparksRef.current.length === 0) {
      for (let i = 0; i < 44; i++) {
        sparksRef.current.push({
          t: Math.random(),
          speed: 0.008 + Math.random() * 0.008,
          stage: i % 4 === 0 ? 'in' : i % 4 === 1 ? 'route' : i % 4 === 2 ? 'out' : 'shared',
          expertIdx: i % 8,
          color: '#38BDF8',
        });
      }
    }

    let rafId = 0;
    let time = 0;

    const cubic = (p0: number, p1: number, p2: number, p3: number, t: number) => {
      const u = 1 - t;
      return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
    };

    const drawHex = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k - Math.PI / 6;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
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

      const { sample: curSample, routing: curRoute, tokenIdx: tIdx, useSharedExpert: shared, isPlaying: playing } =
        stateRef.current;

      if (playing) time += 0.02;

      const accent = DOMAIN_COLORS[tIdx % DOMAIN_COLORS.length];
      const inX = w * 0.11;
      const routerX = w * 0.31;
      const expertX = w * 0.62;
      const outX = w * 0.89;
      const midY = h * 0.54;

      const sharedY = h * 0.14;
      const expertTop = h * 0.27;
      const expertBottom = h * 0.91;
      const expertStep = (expertBottom - expertTop) / 7;

      // 1. Input -> Router channel
      ctx.beginPath();
      ctx.moveTo(inX + 36, midY);
      ctx.lineTo(routerX - 36, midY);
      ctx.strokeStyle = `${accent}55`;
      ctx.lineWidth = 3;
      ctx.stroke();

      // 2. Shared Expert Bypass Channel
      if (shared) {
        ctx.beginPath();
        ctx.moveTo(inX + 26, midY - 18);
        ctx.bezierCurveTo(inX + 80, sharedY, expertX - 110, sharedY, expertX - 74, sharedY);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(expertX + 74, sharedY);
        ctx.bezierCurveTo(expertX + 140, sharedY, outX - 60, midY - 40, outX - 28, midY - 10);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }

      // 3. Router -> 8 Experts paths & Expert -> Output paths
      for (let i = 0; i < 8; i++) {
        const ey = expertTop + i * expertStep;
        const active = curRoute.selectedIndices.includes(i);
        const prob = curRoute.probabilities[i];

        ctx.beginPath();
        ctx.moveTo(routerX + 34, midY);
        ctx.bezierCurveTo(routerX + 95, midY, expertX - 115, ey, expertX - 76, ey);
        ctx.strokeStyle = active ? accent : 'rgba(71, 85, 105, 0.25)';
        ctx.lineWidth = active ? 2 + prob * 5 : 1;
        ctx.stroke();

        if (active) {
          ctx.beginPath();
          ctx.moveTo(expertX + 76, ey);
          ctx.bezierCurveTo(expertX + 135, ey, outX - 75, midY, outX - 30, midY);
          ctx.strokeStyle = accent;
          ctx.lineWidth = 1.8 + prob * 4;
          ctx.stroke();
        }
      }

      // 4. Animate Sparks
      const activeList = curRoute.selectedIndices;
      for (const s of sparksRef.current) {
        if (playing) {
          s.t += s.speed;
          if (s.t >= 1) {
            s.t = 0;
            const r = Math.random();
            if (r < 0.24) {
              s.stage = 'in';
            } else if (r < 0.62) {
              s.stage = 'route';
              s.expertIdx = activeList[Math.floor(Math.random() * activeList.length)];
            } else if (r < 0.85) {
              s.stage = 'out';
              s.expertIdx = activeList[Math.floor(Math.random() * activeList.length)];
            } else {
              s.stage = shared ? 'shared' : 'route';
              s.expertIdx = activeList[Math.floor(Math.random() * activeList.length)];
            }
          }
        }

        if (s.stage === 'shared' && !shared) continue;
        if ((s.stage === 'route' || s.stage === 'out') && !activeList.includes(s.expertIdx)) {
          s.expertIdx = activeList[0];
        }

        let px = 0;
        let py = 0;
        let col = accent;

        if (s.stage === 'in') {
          px = inX + 36 + (routerX - 36 - (inX + 36)) * s.t;
          py = midY;
        } else if (s.stage === 'route') {
          const ey = expertTop + s.expertIdx * expertStep;
          px = cubic(routerX + 34, routerX + 95, expertX - 115, expertX - 76, s.t);
          py = cubic(midY, midY, ey, ey, s.t);
        } else if (s.stage === 'out') {
          const ey = expertTop + s.expertIdx * expertStep;
          px = cubic(expertX + 76, expertX + 135, outX - 75, outX - 30, s.t);
          py = cubic(ey, ey, midY, midY, s.t);
        } else {
          col = '#34D399';
          if (s.t < 0.5) {
            const lt = s.t * 2;
            px = cubic(inX + 26, inX + 80, expertX - 110, expertX - 74, lt);
            py = cubic(midY - 18, sharedY, sharedY, sharedY, lt);
          } else {
            const lt = (s.t - 0.5) * 2;
            px = cubic(expertX + 74, expertX + 140, outX - 60, outX - 28, lt);
            py = cubic(sharedY, sharedY, midY - 40, midY - 10, lt);
          }
        }

        drawGlowDot(ctx, px, py, 2.8, col);
      }

      // 5. Draw Input Token Orb
      ctx.save();
      drawHaloRing(ctx, inX, midY, 42, accent, 0.18);
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(inX, midY, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = accent;
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(curSample.token, inX, midY - 4);
      ctx.fillStyle = accent;
      ctx.font = '500 10px "Noto Sans SC", sans-serif';
      ctx.fillText(curSample.domain, inX, midY + 12);
      ctx.restore();

      // 6. Draw Spinning Router Prism
      ctx.save();
      drawHaloRing(ctx, routerX, midY, 44, accent, 0.16);
      ctx.translate(routerX, midY);
      ctx.rotate(time * 0.45);
      drawHex(0, 0, 36);
      ctx.fillStyle = '#131A29';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = accent;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '600 12px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Router', routerX, midY - 2);
      ctx.fillStyle = accent;
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.fillText(`Top-${stateRef.current.topK}`, routerX, midY + 13);
      ctx.restore();

      // 7. Draw Shared Expert Block
      if (shared) {
        ctx.save();
        ctx.fillStyle = 'rgba(6, 78, 59, 0.78)';
        ctx.beginPath();
        ctx.roundRect(expertX - 74, sharedY - 18, 148, 36, 9);
        ctx.fill();
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#ECFDF5';
        ctx.font = '600 12px "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('共享专家 · 常驻激活', expertX, sharedY + 4);
        ctx.restore();
      }

      // 8. Draw 8 Routed Experts (Active = glowing, Idle = dim sleeping)
      for (let i = 0; i < 8; i++) {
        const ey = expertTop + i * expertStep;
        const active = curRoute.selectedIndices.includes(i);
        const prob = curRoute.probabilities[i];

        ctx.save();
        ctx.fillStyle = active ? 'rgba(15, 23, 42, 0.96)' : 'rgba(15, 19, 30, 0.7)';
        ctx.beginPath();
        ctx.roundRect(expertX - 76, ey - 13, 152, 26, 7);
        ctx.fill();
        ctx.lineWidth = active ? 2 : 1;
        ctx.strokeStyle = active ? accent : '#1E293B';
        ctx.stroke();

        ctx.fillStyle = active ? '#F8FAFC' : '#475569';
        ctx.font = active ? '600 11px "Noto Sans SC", sans-serif' : '500 11px "Noto Sans SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(MOE_EXPERT_LABELS[i], expertX - 66, ey + 4);

        ctx.fillStyle = active ? accent : '#334155';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(active ? `${Math.round(prob * 100)}%` : 'IDLE', expertX + 66, ey + 4);
        ctx.restore();
      }

      // 9. Draw Output Summation Core + Live Active Parameter Metric
      ctx.save();
      drawHaloRing(ctx, outX, midY, 36, accent, 0.16);
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(outX, midY, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#94A3B8';
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 18px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Σ', outX, midY);

      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#34D399';
      ctx.fillText(`省算力 ${curRoute.computeSavedPct}%`, outX, midY + 46);
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(`${curRoute.activeParamsB}B / ${curRoute.totalParamsB}B`, outX, midY + 63);
      ctx.restore();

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
            y = E_shared(x) + Σ g_i(x)·E_i(x)
          </span>
          <span className="text-xs text-slate-500">仅亮起专家参与计算 · 其余休眠</span>
        </div>

        <canvas
          ref={canvasRef}
          data-testid="moe-canvas"
          className="absolute inset-0 w-full h-full block"
          aria-label="MoE 稀疏专家实时粒子路由动画画布"
        />
      </div>

      {/* Compact Floating Bottom Control Dock */}
      <div className="mt-3 px-4 py-3 rounded-xl bg-[#111520] border border-slate-800/90 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="选择测试 Token 类型">
          {MOE_TOKEN_SAMPLES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setTokenIdx(idx);
              }}
              aria-pressed={tokenIdx === idx}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                tokenIdx === idx
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {item.domain}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <label htmlFor="moe-topk-slider" className="text-xs text-slate-400 whitespace-nowrap">
              Top-K
            </label>
            <input
              id="moe-topk-slider"
              type="range"
              min={1}
              max={4}
              step={1}
              value={topK}
              onChange={(e) => setTopK(Number(e.target.value))}
              className="w-24 cursor-pointer"
            />
            <span className="font-mono text-xs text-sky-400 tabular-nums w-6">K={topK}</span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={useSharedExpert}
            onClick={() => setUseSharedExpert((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              useSharedExpert
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-800/60 border-slate-700 text-slate-400'
            }`}
          >
            共享专家：{useSharedExpert ? '开' : '关'}
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((v) => !v)}
            aria-label={isPlaying ? '暂停词元流' : '播放词元流'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 text-slate-100 hover:bg-slate-700 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? '暂停' : '自动'}
          </button>
        </div>
      </div>
    </div>
  );
}
