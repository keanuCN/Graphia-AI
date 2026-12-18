import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, Clock } from 'lucide-react';
import { FRONTIER_MODELS } from '../data/knowledgeSeed';
import type { FrontierModelSpec, KnowledgeItem, LearningStatus, SimulatorId } from '../types';
import { cycleLearningStatus } from '../utils/vaultStore';
import { drawGlowDot } from '../utils/canvasGlow';

interface ModelTeardownProps {
  mode: 'single' | 'compare';
  selectedModelId: string;
  onSelectModel: (id: string) => void;
  items: KnowledgeItem[];
  onSetStatus: (id: string, status: LearningStatus) => void;
  onJumpToSimulator: (sim: SimulatorId) => void;
}

const RADAR_AXES: { key: keyof FrontierModelSpec['radar']; label: string }[] = [
  { key: 'reasoning', label: '推理' },
  { key: 'longContext', label: '长文本' },
  { key: 'efficiency', label: '稀疏效率' },
  { key: 'agentCode', label: '代码 Agent' },
  { key: 'openness', label: '开源' },
];

const MODEL_BRIGHT_COLORS: Record<string, string> = {
  'deepseek-r1': '#38BDF8',
  'openai-o3': '#34D399',
  'zhipu-glm': '#A78BFA',
  'kimi-k2': '#FBBF24',
};

interface SignalPacket {
  t: number;
  speed: number;
  lane: number; // 0 = model A, 1 = model B
  yJitter: number;
}

export function ModelTeardown({
  mode,
  selectedModelId,
  onSelectModel,
  items,
  onSetStatus,
  onJumpToSimulator,
}: ModelTeardownProps) {
  const modelA = FRONTIER_MODELS.find((m) => m.id === selectedModelId) ?? FRONTIER_MODELS[0];
  const [compareModelId, setCompareModelId] = useState<string>('kimi-k2');
  const modelB =
    FRONTIER_MODELS.find((m) => m.id === compareModelId && m.id !== modelA.id) ??
    FRONTIER_MODELS.find((m) => m.id !== modelA.id) ??
    FRONTIER_MODELS[1];

  const [activeModIdx, setActiveModIdx] = useState(0);
  const activeModule = modelA.modules[activeModIdx] ?? modelA.modules[0];
  const linkedKnowledge = items.find((i) => i.id === modelA.knowledgeId);
  const status: LearningStatus = linkedKnowledge?.status ?? 'todo';

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modBoxesRef = useRef<{ x: number; y: number; w: number; h: number; idx: number }[]>([]);
  const stateRef = useRef({ mode, modelA, modelB, activeModIdx });
  stateRef.current = { mode, modelA, modelB, activeModIdx };

  const packetsRef = useRef<SignalPacket[]>([]);
  const radarLerpRef = useRef<{ a: number[]; b: number[] }>({
    a: [90, 85, 90, 90, 90],
    b: [90, 90, 90, 90, 90],
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (packetsRef.current.length === 0) {
      for (let i = 0; i < 40; i++) {
        packetsRef.current.push({
          t: Math.random(),
          speed: 0.0045 + Math.random() * 0.004,
          lane: i % 2,
          yJitter: (Math.random() - 0.5) * 14,
        });
      }
    }

    let rafId = 0;
    let time = 0;

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const parent = canvas.parentElement;
      const w = Math.min(2000, Math.max(320, parent?.clientWidth || 800));
      const h = Math.min(1000, Math.max(430, parent?.clientHeight || 520));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      time += 0.02;
      const { mode: curMode, modelA: mA, modelB: mB, activeModIdx: selIdx } = stateRef.current;
      const colA = MODEL_BRIGHT_COLORS[mA.id] ?? '#38BDF8';
      const colB = MODEL_BRIGHT_COLORS[mB.id] ?? '#FBBF24';

      if (curMode === 'single') {
        // FULL-STAGE SINGLE MODEL ANIMATED ARCHITECTURE MACHINE
        const midY = h * 0.44;
        const leftX = w * 0.08;
        const rightX = w * 0.92;
        const span = rightX - leftX;
        const cardW = Math.min(176, Math.max(115, span / 4.7));
        const cardH = 112;

        // Animated Backbone Rail
        ctx.save();
        ctx.strokeStyle = `${colA}44`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(leftX - 24, midY);
        ctx.lineTo(rightX + 24, midY);
        ctx.stroke();

        // Flying Glowing Signal Packets through all 4 hardware blocks
        for (const p of packetsRef.current) {
          p.t = (p.t + p.speed) % 1;
          const px = leftX - 24 + p.t * (span + 48);
          const py = midY + Math.sin(p.t * Math.PI * 8 + p.yJitter) * 6 + p.yJitter * 0.35;
          drawGlowDot(ctx, px, py, 2.6, colA);
        }
        ctx.restore();

        // Draw 4 Clickable Glowing Architecture Modules
        const boxes: { x: number; y: number; w: number; h: number; idx: number }[] = [];
        mA.modules.forEach((mod, idx) => {
          const cx = leftX + ((idx + 0.5) / 4) * span;
          const bx = cx - cardW / 2;
          const by = midY - cardH / 2;
          const isSel = idx === selIdx;
          boxes.push({ x: bx, y: by, w: cardW, h: cardH, idx });

          ctx.save();
          ctx.fillStyle = isSel ? '#121C2E' : '#10141F';
          ctx.beginPath();
          ctx.roundRect(bx, by, cardW, cardH, 14);
          ctx.fill();
          ctx.lineWidth = isSel ? 2.2 : 1.2;
          ctx.strokeStyle = isSel ? colA : '#263147';
          ctx.stroke();

          // Mini animated pulse bar inside each module
          const barW = cardW - 28;
          const pulseFrac = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(time * 2.2 - idx * 1.1));
          ctx.fillStyle = '#1E293B';
          ctx.beginPath();
          ctx.roundRect(bx + 14, by + cardH - 22, barW, 5, 3);
          ctx.fill();
          ctx.fillStyle = isSel ? colA : `${colA}88`;
          ctx.beginPath();
          ctx.roundRect(bx + 14, by + cardH - 22, barW * pulseFrac, 5, 3);
          ctx.fill();

          // Minimal labels (01 / Short Label / Spec)
          ctx.fillStyle = isSel ? colA : '#64748B';
          ctx.font = '600 10px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`0${idx + 1}`, cx, by + 22);

          ctx.fillStyle = '#F8FAFC';
          ctx.font = '700 14px "Noto Sans SC", sans-serif';
          ctx.fillText(mod.shortLabel, cx, by + 48);

          ctx.fillStyle = isSel ? '#CBD5E1' : '#64748B';
          ctx.font = '500 10.5px "IBM Plex Mono", monospace';
          ctx.fillText(mod.shortSpec, cx, by + 72);
          ctx.restore();
        });
        modBoxesRef.current = boxes;

        // Bottom Live Parameter Visual Meter right on Canvas (Total vs Active Particles)
        const meterY = h * 0.78;
        const meterW = Math.min(540, w * 0.76);
        const meterX = (w - meterW) / 2;
        const activeRatio = mA.activeParamsB / mA.totalParamsB;

        ctx.save();
        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`总参数 ${mA.totalParamsB}B`, meterX, meterY - 12);
        ctx.textAlign = 'right';
        ctx.fillStyle = colA;
        ctx.fillText(
          `单步激活 ${mA.activeParamsB}B (${(activeRatio * 100).toFixed(1)}%) · 窗口 ${mA.contextWindowK}K`,
          meterX + meterW,
          meterY - 12
        );

        // Background total bar
        ctx.fillStyle = '#171E2E';
        ctx.beginPath();
        ctx.roundRect(meterX, meterY, meterW, 18, 9);
        ctx.fill();

        // Glowing active slice
        ctx.fillStyle = colA;
        ctx.beginPath();
        ctx.roundRect(meterX, meterY, Math.max(24, meterW * activeRatio), 18, 9);
        ctx.fill();
        ctx.restore();
      } else {
        // DUAL-MODEL SIDE-BY-SIDE LIVE ANIMATED COMPARISON STAGE
        modBoxesRef.current = [];
        const isWide = w >= 780;
        const leftAreaW = isWide ? w * 0.56 : w;

        // 1. Two Parallel Animated Signal Pipelines (Model A vs Model B)
        const drawTrack = (model: FrontierModelSpec, col: string, trackY: number, laneId: number) => {
          const sx = 32;
          const ex = leftAreaW - 28;
          const ratio = model.activeParamsB / model.totalParamsB;

          ctx.save();
          ctx.fillStyle = col;
          ctx.font = '700 13px "Noto Sans SC", sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(model.name, sx, trackY - 38);

          ctx.fillStyle = '#94A3B8';
          ctx.font = '500 11px "IBM Plex Mono", monospace';
          ctx.textAlign = 'right';
          ctx.fillText(
            `${model.activeParamsB}B / ${model.totalParamsB}B (${(ratio * 100).toFixed(1)}%) · ${model.contextWindowK}K`,
            ex,
            trackY - 38
          );

          // Track line
          ctx.strokeStyle = `${col}3A`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(sx, trackY);
          ctx.lineTo(ex, trackY);
          ctx.stroke();

          // Flowing sparks (speed scales slightly with sparsity efficiency!)
          const speedBoost = 0.75 + (model.radar.efficiency / 100) * 0.7;
          for (const p of packetsRef.current) {
            if (p.lane !== laneId) continue;
            p.t = (p.t + p.speed * speedBoost) % 1;
            const px = sx + p.t * (ex - sx);
            drawGlowDot(ctx, px, trackY + p.yJitter * 0.25, 2.5, col);
          }

          // 4 Compact Pipeline Nodes
          const nodeW = Math.min(116, (ex - sx) / 4.4);
          model.modules.forEach((mod, idx) => {
            const nx = sx + ((idx + 0.5) / 4) * (ex - sx);
            ctx.fillStyle = '#111622';
            ctx.beginPath();
            ctx.roundRect(nx - nodeW / 2, trackY - 22, nodeW, 44, 9);
            ctx.fill();
            ctx.strokeStyle = `${col}88`;
            ctx.lineWidth = 1.2;
            ctx.stroke();

            ctx.fillStyle = '#F1F5F9';
            ctx.font = '600 11px "Noto Sans SC", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(mod.shortLabel, nx, trackY + 4);
          });

          // Active ratio mini bar underneath
          const barW = ex - sx;
          ctx.fillStyle = '#171E2E';
          ctx.beginPath();
          ctx.roundRect(sx, trackY + 34, barW, 8, 4);
          ctx.fill();
          ctx.fillStyle = `${col}44`;
          ctx.beginPath();
          ctx.roundRect(sx, trackY + 34, barW * (model.totalParamsB / 1000), 8, 4);
          ctx.fill();
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.roundRect(sx, trackY + 34, Math.max(12, barW * (model.activeParamsB / 1000)), 8, 4);
          ctx.fill();
          ctx.restore();
        };

        drawTrack(mA, colA, h * 0.28, 0);
        drawTrack(mB, colB, h * 0.72, 1);

        // 2. Smoothly Morphing 5-Axis Glowing Radar Chart on Right Side
        if (isWide) {
          const rcx = leftAreaW + (w - leftAreaW) * 0.52;
          const rcy = h * 0.5;
          const rr = Math.min(122, (w - leftAreaW) * 0.34, h * 0.34);

          // Spring-lerp radar values so switching models morphs fluidly!
          RADAR_AXES.forEach((axis, i) => {
            radarLerpRef.current.a[i] += (mA.radar[axis.key] - radarLerpRef.current.a[i]) * 0.12;
            radarLerpRef.current.b[i] += (mB.radar[axis.key] - radarLerpRef.current.b[i]) * 0.12;
          });

          const ptFor = (i: number, val: number) => {
            const a = -Math.PI / 2 + (i * 2 * Math.PI) / RADAR_AXES.length;
            const d = (val / 100) * rr;
            return { x: rcx + Math.cos(a) * d, y: rcy + Math.sin(a) * d };
          };

          // Rings
          ctx.save();
          [33, 66, 100].forEach((lvl) => {
            ctx.beginPath();
            RADAR_AXES.forEach((_, i) => {
              const p = ptFor(i, lvl);
              if (i === 0) ctx.moveTo(p.x, p.y);
              else ctx.lineTo(p.x, p.y);
            });
            ctx.closePath();
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
            ctx.lineWidth = 1;
            ctx.stroke();
          });

          // Spokes & Outward Labels
          RADAR_AXES.forEach((axis, i) => {
            const end = ptFor(i, 100);
            const lbl = ptFor(i, 122);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
            ctx.beginPath();
            ctx.moveTo(rcx, rcy);
            ctx.lineTo(end.x, end.y);
            ctx.stroke();

            ctx.fillStyle = '#CBD5E1';
            ctx.font = '500 11.5px "Noto Sans SC", sans-serif';
            ctx.textAlign = i === 0 ? 'center' : i === 1 || i === 2 ? 'left' : 'right';
            ctx.fillText(axis.label, lbl.x, lbl.y + 4);
          });

          // Polygons
          const drawPoly = (vals: number[], col: string) => {
            ctx.beginPath();
            vals.forEach((v, i) => {
              const p = ptFor(i, v);
              if (i === 0) ctx.moveTo(p.x, p.y);
              else ctx.lineTo(p.x, p.y);
            });
            ctx.closePath();
            ctx.fillStyle = `${col}26`;
            ctx.fill();
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.4;
            ctx.stroke();
          };

          drawPoly(radarLerpRef.current.a, colA);
          drawPoly(radarLerpRef.current.b, colB);
          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode !== 'single') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (const box of modBoxesRef.current) {
      if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) {
        setActiveModIdx(box.idx);
        break;
      }
    }
  };

  return (
    <section className="flex flex-col h-full gap-3" aria-label={mode === 'single' ? '大模型动态架构拆解' : '双模型同屏动态对比'}>
      {/* Slim Top Model Selector Rail */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap" role="tablist" aria-label="选择主模型">
          {FRONTIER_MODELS.map((m) => {
            const active = m.id === modelA.id;
            const col = MODEL_BRIGHT_COLORS[m.id] ?? '#38BDF8';
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  onSelectModel(m.id);
                  setActiveModIdx(0);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-100 text-slate-950 font-semibold'
                    : 'bg-[#111520] text-slate-400 border border-slate-800/80 hover:text-slate-100'
                }`}
              >
                <span className="w-2 h-2 rounded-xs" style={{ backgroundColor: col }} />
                {m.name}
              </button>
            );
          })}
        </div>

        {mode === 'compare' ? (
          <div className="flex items-center gap-2">
            <label htmlFor="compare-model-b" className="text-xs text-slate-400 whitespace-nowrap">
              对比模型：
            </label>
            <select
              id="compare-model-b"
              value={modelB.id}
              onChange={(e) => setCompareModelId(e.target.value)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#111520] border border-slate-700 text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
            >
              {FRONTIER_MODELS.filter((m) => m.id !== modelA.id).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          linkedKnowledge && (
            <button
              type="button"
              onClick={() => onSetStatus(linkedKnowledge.id, cycleLearningStatus(status))}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                status === 'mastered'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : status === 'learning'
                    ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                    : 'bg-[#111520] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {status === 'mastered' && <CheckCircle2 className="w-3.5 h-3.5" />}
              {status === 'learning' && <Clock className="w-3.5 h-3.5" />}
              {status === 'todo' && <Circle className="w-3.5 h-3.5" />}
              {status === 'mastered' ? '已掌握' : status === 'learning' ? '学习中' : '未学习'}
            </button>
          )
        )}
      </div>

      {/* Main 60fps Live Animated Architecture Canvas */}
      <div className="relative h-[460px] sm:h-[530px] rounded-2xl bg-[#0D1018] border border-slate-800/80 canvas-dot-grid overflow-hidden">
        <div className="absolute top-4 left-4 z-10 pointer-events-none flex items-center gap-3">
          <span className="font-mono text-xs text-slate-300">
            {mode === 'single'
              ? `${modelA.lab} · 点击任意架构模块查看核心原理`
              : `${modelA.name} vs ${modelB.name} · 实时架构与五维雷达对比`}
          </span>
        </div>

        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          data-testid={mode === 'single' ? 'model-machine-canvas' : 'model-compare-canvas'}
          className={`absolute inset-0 w-full h-full block ${mode === 'single' ? 'cursor-pointer' : ''}`}
          aria-label={mode === 'single' ? `${modelA.name} 动态架构流动画` : '双模型实时架构对比画布'}
        />
      </div>

      {/* Ultra-Compact Floating Bottom Inspector Bar (Zero Prose Walls!) */}
      {mode === 'single' ? (
        <div className="px-4 py-3.5 rounded-xl bg-[#111520] border border-slate-800/90 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {modelA.modules.map((mod, idx) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveModIdx(idx)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  idx === activeModIdx
                    ? 'bg-sky-500/20 text-sky-300 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                0{idx + 1} {mod.shortLabel}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
            <div className="min-w-0">
              <div className="font-mono text-xs text-sky-400 truncate">{activeModule.formulaOrSpec}</div>
              <div className="text-xs text-slate-300 truncate mt-0.5">{activeModule.oneLiner}</div>
            </div>

            {activeModule.simulatorId && (
              <button
                type="button"
                onClick={() => onJumpToSimulator(activeModule.simulatorId!)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-400 text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                演练此动画
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="px-4 py-3 rounded-xl bg-[#111520] border border-slate-800/90 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-slate-300">
            <span>
              <strong style={{ color: MODEL_BRIGHT_COLORS[modelA.id] }}>{modelA.name}</strong>：{modelA.attentionType} · {modelA.trainingTech}
            </span>
            <span className="text-slate-600">|</span>
            <span>
              <strong style={{ color: MODEL_BRIGHT_COLORS[modelB.id] }}>{modelB.name}</strong>：{modelB.attentionType} · {modelB.trainingTech}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onJumpToSimulator('moe')}
            className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 font-semibold whitespace-nowrap cursor-pointer"
          >
            看 MoE / MLA 动画
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </section>
  );
}
