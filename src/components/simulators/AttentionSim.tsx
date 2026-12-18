import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { ATTENTION_PRESETS, computeAttentionMatrix } from '../../utils/aiMath';
import { drawGlowDot, drawHaloRing } from '../../utils/canvasGlow';

interface Particle {
  targetIdx: number;
  t: number;
  speed: number;
  phase: 'qk' | 'kv';
  size: number;
}

interface Ripple {
  idx: number;
  r: number;
  alpha: number;
}

export function AttentionSim() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState(4);
  const [temperature, setTemperature] = useState(0.75);
  const [isPlaying, setIsPlaying] = useState(true);

  const preset = ATTENTION_PRESETS[presetIdx];
  const { weights } = useMemo(
    () => computeAttentionMatrix(preset.qVectors, preset.kVectors, temperature),
    [preset, temperature]
  );

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({
    preset,
    selectedIdx,
    weights,
    isPlaying,
  });
  stateRef.current = { preset, selectedIdx, weights, isPlaying };

  const particlesRef = useRef<Particle[]>([]);
  const ripplesRef = useRef<Ripple[]>([]);
  const tokenCoordsRef = useRef<{ x: number; y: number }[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Seed initial particles
    if (particlesRef.current.length === 0) {
      for (let i = 0; i < 42; i++) {
        particlesRef.current.push({
          targetIdx: i % 6,
          t: Math.random(),
          speed: 0.006 + Math.random() * 0.008,
          phase: i % 2 === 0 ? 'qk' : 'kv',
          size: 2.2 + Math.random() * 2,
        });
      }
    }

    let rafId = 0;
    let time = 0;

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

      const { preset: curPreset, selectedIdx: sel, weights: mat, isPlaying: playing } = stateRef.current;
      const activeWeights = mat[sel] ?? mat[0];
      const tokens = curPreset.tokens;
      const n = tokens.length;

      if (playing) time += 0.016;

      // Layout: Left 68% = Neural QKV Arc Flow, Right 32% = Live Glowing Matrix (stacked on narrow screens)
      const isWide = w >= 760;
      const flowW = isWide ? w * 0.67 : w;
      const startX = flowW * 0.1;
      const endX = flowW * 0.9;
      const stepX = (endX - startX) / Math.max(1, n - 1);

      const queryY = h * 0.18;
      const keyY = h * 0.54;
      const outY = h * 0.84;

      const coords: { x: number; y: number }[] = [];
      for (let i = 0; i < n; i++) {
        coords.push({ x: startX + i * stepX, y: keyY });
      }
      tokenCoordsRef.current = coords;

      const qNode = { x: coords[sel].x, y: queryY };
      const outNode = { x: flowW * 0.5, y: outY };

      // Find top match
      let topIdx = 0;
      for (let i = 1; i < n; i++) {
        if (activeWeights[i] > activeWeights[topIdx]) topIdx = i;
      }

      // 1. Draw subtle layer guide lines & tiny labels
      ctx.save();
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.fillText('Q', 18, queryY + 4);
      ctx.fillText('K', 18, keyY + 4);
      ctx.fillText('V → Z', 18, outY + 4);
      ctx.restore();

      // 2. Draw Q -> K weighted Bezier arcs & K -> Out Value arcs
      for (let i = 0; i < n; i++) {
        const wt = activeWeights[i];
        const kx = coords[i].x;
        const cpY1 = queryY + (keyY - queryY) * 0.52;
        const cpY2 = queryY + (keyY - queryY) * 0.48;

        // Q -> K Arc
        ctx.beginPath();
        ctx.moveTo(qNode.x, qNode.y + 22);
        ctx.bezierCurveTo(qNode.x, cpY1, kx, cpY2, kx, keyY - 24);
        ctx.strokeStyle =
          wt > 0.22
            ? `rgba(56, 189, 248, ${Math.min(0.95, 0.25 + wt * 1.4)})`
            : `rgba(148, 163, 184, ${0.12 + wt * 0.6})`;
        ctx.lineWidth = Math.max(1, wt * 10);
        ctx.stroke();

        // K -> Output Arc
        ctx.beginPath();
        ctx.moveTo(kx, keyY + 24);
        ctx.bezierCurveTo(kx, keyY + (outY - keyY) * 0.55, outNode.x, keyY + (outY - keyY) * 0.45, outNode.x, outY - 24);
        ctx.strokeStyle = `rgba(52, 211, 153, ${Math.min(0.85, 0.08 + wt * 1.3)})`;
        ctx.lineWidth = Math.max(0.8, wt * 8.5);
        ctx.stroke();
      }

      // 3. Update & Draw Luminous Particles traveling along cubic beziers
      const cubic = (p0: number, p1: number, p2: number, p3: number, t: number) => {
        const u = 1 - t;
        return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
      };

      for (const p of particlesRef.current) {
        const wt = activeWeights[p.targetIdx] ?? 0.1;
        if (playing) {
          p.t += p.speed * (0.65 + wt * 1.6);
          if (p.t >= 1) {
            p.t = 0;
            // Trigger soft ripple when Q particle hits K
            if (p.phase === 'qk' && wt > 0.18) {
              ripplesRef.current.push({ idx: p.targetIdx, r: 22, alpha: Math.min(0.75, wt * 1.5) });
            }
            // Weighted resampling so stronger attention paths carry visibly more particles
            const roll = Math.random();
            let acc = 0;
            let chosen = 0;
            for (let j = 0; j < n; j++) {
              acc += activeWeights[j];
              if (roll <= acc) {
                chosen = j;
                break;
              }
            }
            p.targetIdx = chosen;
            p.phase = p.phase === 'qk' ? 'kv' : 'qk';
          }
        }

        const kx = coords[p.targetIdx].x;
        let px = 0;
        let py = 0;
        let color = '#38BDF8';

        if (p.phase === 'qk') {
          const cpY1 = queryY + (keyY - queryY) * 0.52;
          const cpY2 = queryY + (keyY - queryY) * 0.48;
          px = cubic(qNode.x, qNode.x, kx, kx, p.t);
          py = cubic(qNode.y + 22, cpY1, cpY2, keyY - 24, p.t);
          color = '#38BDF8';
        } else {
          const cpY1 = keyY + (outY - keyY) * 0.55;
          const cpY2 = keyY + (outY - keyY) * 0.45;
          px = cubic(kx, kx, outNode.x, outNode.x, p.t);
          py = cubic(keyY + 24, cpY1, cpY2, outY - 24, p.t);
          color = '#34D399';
        }

        drawGlowDot(ctx, px, py, p.size * (0.7 + wt), color);
      }

      // 4. Ripples at Key nodes
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const rp = ripplesRef.current[i];
        const pt = coords[rp.idx];
        if (pt) {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rp.r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(251, 191, 36, ${rp.alpha})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        if (playing) {
          rp.r += 0.9;
          rp.alpha -= 0.02;
        }
        if (rp.alpha <= 0) ripplesRef.current.splice(i, 1);
      }

      // 5. Draw Selected Query Orb
      ctx.save();
      const qPulse = 25 + Math.sin(time * 3.5) * 2;
      drawHaloRing(ctx, qNode.x, qNode.y, qPulse + 9, '#38BDF8', 0.22);
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.arc(qNode.x, qNode.y, qPulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#BAE6FD';
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 13px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tokens[sel], qNode.x, qNode.y);
      ctx.restore();

      // 6. Draw Key Orbs (Interactive click targets!)
      for (let i = 0; i < n; i++) {
        const pt = coords[i];
        const wt = activeWeights[i];
        const isSel = i === sel;
        const isHot = wt > 0.22;
        const rad = 22 + wt * 11;

        ctx.save();
        if (isHot || isSel) {
          drawHaloRing(ctx, pt.x, pt.y, rad + 7, isSel ? '#38BDF8' : '#FBBF24', 0.18);
        }
        ctx.fillStyle = isSel ? '#0C4A6E' : isHot ? '#451A03' : '#141925';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
        ctx.fill();

        ctx.lineWidth = isSel || isHot ? 2 : 1.2;
        ctx.strokeStyle = isSel ? '#38BDF8' : isHot ? '#FBBF24' : '#334155';
        ctx.stroke();

        ctx.fillStyle = isHot || isSel ? '#F8FAFC' : '#94A3B8';
        ctx.font = '600 13px "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tokens[i], pt.x, pt.y - 3);

        ctx.font = '500 10px "IBM Plex Mono", monospace';
        ctx.fillStyle = isHot ? '#FCD34D' : '#64748B';
        ctx.fillText(`${Math.round(wt * 100)}%`, pt.x, pt.y + 12);
        ctx.restore();
      }

      // 7. Draw Context Output Orb Z
      ctx.save();
      const outPulse = 26 + Math.sin(time * 3 + 1.2) * 2;
      drawHaloRing(ctx, outNode.x, outNode.y, outPulse + 10, '#34D399', 0.22);
      ctx.fillStyle = '#065F46';
      ctx.beginPath();
      ctx.arc(outNode.x, outNode.y, outPulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#6EE7B7';
      ctx.stroke();

      ctx.fillStyle = '#ECFDF5';
      ctx.font = '600 12px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Z(${tokens[sel]})`, outNode.x, outNode.y);

      ctx.font = '500 11px "Noto Sans SC", sans-serif';
      ctx.fillStyle = '#6EE7B7';
      ctx.fillText(`← 锁定「${tokens[topIdx]}」`, outNode.x, outNode.y + 40);
      ctx.restore();

      // 8. Right Side Live Glowing N×N Heatmap (on wide viewports)
      if (isWide) {
        const gridAreaX = flowW + 24;
        const gridAreaW = w - gridAreaX - 24;
        const cellSize = Math.min(38, Math.floor((gridAreaW - 44) / n));
        const gridTotal = cellSize * n;
        const gx = gridAreaX + (gridAreaW - gridTotal) / 2 + 12;
        const gy = (h - gridTotal) / 2 + 10;

        ctx.save();
        ctx.font = '500 11px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#64748B';
        ctx.textAlign = 'left';
        ctx.fillText('ATTENTION MATRIX', gx, gy - 32);

        for (let i = 0; i < n; i++) {
          // Col header
          ctx.fillStyle = '#94A3B8';
          ctx.font = '500 11px "Noto Sans SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(tokens[i].slice(0, 3), gx + i * cellSize + cellSize / 2, gy - 10);

          // Row header
          ctx.fillStyle = i === sel ? '#38BDF8' : '#64748B';
          ctx.textAlign = 'right';
          ctx.fillText(tokens[i].slice(0, 3), gx - 8, gy + i * cellSize + cellSize / 2 + 4);

          for (let j = 0; j < n; j++) {
            const val = mat[i][j];
            const cx = gx + j * cellSize;
            const cy = gy + i * cellSize;
            const alpha = Math.min(0.95, 0.08 + val * 1.7);

            ctx.fillStyle = `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.roundRect(cx + 2, cy + 2, cellSize - 4, cellSize - 4, 5);
            ctx.fill();

            if (i === sel) {
              ctx.strokeStyle = 'rgba(186, 230, 253, 0.7)';
              ctx.lineWidth = 1;
              ctx.stroke();
            }

            ctx.fillStyle = alpha > 0.55 ? '#082F49' : '#CBD5E1';
            ctx.font = '600 10px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${Math.round(val * 100)}`, cx + cellSize / 2, cy + cellSize / 2 + 3.5);
          }
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Hit-test Key orbs
    tokenCoordsRef.current.forEach((pt, idx) => {
      const dist = Math.hypot(x - pt.x, y - pt.y);
      if (dist <= 36) {
        setSelectedIdx(idx);
      }
    });
  };

  return (
    <div className="relative w-full h-full flex flex-col">
      {/* Main Full-Bleed Live Canvas Stage */}
      <div className="relative h-[460px] sm:h-[540px] rounded-2xl bg-[#0D1018] border border-slate-800/80 canvas-dot-grid overflow-hidden">
        {/* Minimal Top-Left Formula Overlay (Zero Paragraph!) */}
        <div className="absolute top-4 left-4 z-10 pointer-events-none flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs text-sky-400">
            Attn(Q,K,V) = Softmax(QKᵀ / √d · T)V
          </span>
          <span className="text-xs text-slate-500">点击任意词元光球切换聚焦</span>
        </div>

        {/* Top-Right Preset Toggle */}
        <div className="absolute top-3.5 right-4 z-10 flex items-center gap-1 p-1 bg-[#141926]/90 border border-slate-800 rounded-lg">
          {ATTENTION_PRESETS.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPresetIdx(idx);
                setSelectedIdx(idx === 0 ? 4 : 2);
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                presetIdx === idx ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {p.label.split('：')[1]}
            </button>
          ))}
        </div>

        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          data-testid="attention-canvas"
          className="absolute inset-0 w-full h-full block cursor-pointer"
          aria-label="Transformer 自注意力实时粒子动画画布"
        />
      </div>

      {/* Compact Floating Bottom Control Dock */}
      <div className="mt-3 px-4 py-3 rounded-xl bg-[#111520] border border-slate-800/90 flex flex-wrap items-center justify-between gap-4">
        {/* Accessible Token Quick Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="选择 Query 词元">
          {preset.tokens.map((tok, idx) => (
            <button
              key={`${preset.id}-${tok}`}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              aria-pressed={selectedIdx === idx}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedIdx === idx
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {tok}
            </button>
          ))}
        </div>

        {/* Temperature Slider + Playback */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2.5">
            <label htmlFor="attn-temp-slider" className="text-xs text-slate-400 whitespace-nowrap">
              温度 T
            </label>
            <input
              id="attn-temp-slider"
              type="range"
              min={0.25}
              max={2.0}
              step={0.05}
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              className="w-28 sm:w-36 cursor-pointer"
            />
            <span className="font-mono text-xs text-sky-400 tabular-nums w-9">
              {temperature.toFixed(2)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying((v) => !v)}
              aria-label={isPlaying ? '暂停动画' : '播放动画'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 text-slate-100 hover:bg-slate-700 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? '暂停' : '播放'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTemperature(0.75);
                setSelectedIdx(presetIdx === 0 ? 4 : 2);
              }}
              aria-label="重置参数"
              className="p-1.5 rounded-lg bg-slate-800/70 text-slate-300 hover:bg-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
