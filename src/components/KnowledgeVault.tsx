import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  LayoutGrid,
  Network,
  Pencil,
  Trash2,
  Upload,
} from 'lucide-react';
import type { KnowledgeItem, LearningStatus, SimulatorId } from '../types';
import {
  computeProgressStats,
  cycleLearningStatus,
  filterKnowledgeItems,
  parseImportedVaultJson,
} from '../utils/vaultStore';
import { drawHaloRing } from '../utils/canvasGlow';

interface KnowledgeVaultProps {
  items: KnowledgeItem[];
  onSetStatus: (id: string, status: LearningStatus) => void;
  onUpdateNote: (id: string, note: string) => void;
  onDeleteCustom: (id: string) => void;
  onImportItems: (imported: KnowledgeItem[]) => void;
  onOpenSimulator: (sim: SimulatorId) => void;
  onOpenModel: (modelId: string) => void;
  onOpenAddModal: () => void;
}

// Hand-crafted normalized constellation coordinates (0..1) for core AI knowledge graph
const NODE_ANCHORS: Record<string, { x: number; y: number; short: string }> = {
  'k-transformer-attention': { x: 0.16, y: 0.5, short: 'Transformer' },
  'k-rope-context': { x: 0.38, y: 0.2, short: 'RoPE 位置' },
  'k-mla-kvcache': { x: 0.4, y: 0.48, short: 'MLA 压缩' },
  'k-moe-routing': { x: 0.4, y: 0.78, short: 'MoE 专家' },
  'k-rl-scaling': { x: 0.62, y: 0.24, short: 'RL / GRPO' },
  'k-model-deepseek': { x: 0.68, y: 0.56, short: 'DeepSeek R1' },
  'k-model-kimi': { x: 0.68, y: 0.84, short: 'Kimi K2' },
  'k-model-openai': { x: 0.86, y: 0.28, short: 'OpenAI o3' },
  'k-model-glm': { x: 0.86, y: 0.66, short: '智谱 GLM' },
};

const GRAPH_EDGES: [string, string][] = [
  ['k-transformer-attention', 'k-rope-context'],
  ['k-transformer-attention', 'k-mla-kvcache'],
  ['k-transformer-attention', 'k-moe-routing'],
  ['k-mla-kvcache', 'k-model-deepseek'],
  ['k-moe-routing', 'k-model-deepseek'],
  ['k-moe-routing', 'k-model-kimi'],
  ['k-mla-kvcache', 'k-model-kimi'],
  ['k-rope-context', 'k-model-kimi'],
  ['k-rope-context', 'k-rl-scaling'],
  ['k-rl-scaling', 'k-model-openai'],
  ['k-rl-scaling', 'k-model-deepseek'],
  ['k-rl-scaling', 'k-model-glm'],
  ['k-moe-routing', 'k-model-glm'],
];

const STATUS_COLOR: Record<LearningStatus, string> = {
  mastered: '#34D399',
  learning: '#38BDF8',
  todo: '#64748B',
};

const STATUS_LABEL: Record<LearningStatus, string> = {
  mastered: '已掌握',
  learning: '学习中',
  todo: '未学习',
};

export function KnowledgeVault({
  items,
  onSetStatus,
  onUpdateNote,
  onDeleteCustom,
  onImportItems,
  onOpenSimulator,
  onOpenModel,
  onOpenAddModal,
}: KnowledgeVaultProps) {
  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph');
  const [statusFilter, setStatusFilter] = useState<'all' | LearningStatus>('all');
  const [selectedId, setSelectedId] = useState<string>(items[0]?.id ?? 'k-transformer-attention');
  const [editingNote, setEditingNote] = useState(false);
  const [draftNote, setDraftNote] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stats = computeProgressStats(items);
  const filtered = filterKnowledgeItems(items, { status: statusFilter, category: 'all', query: '' });
  const selectedItem = items.find((i) => i.id === selectedId) ?? filtered[0] ?? items[0];

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitNodesRef = useRef<{ id: string; x: number; y: number; r: number }[]>([]);
  const graphStateRef = useRef({ items, filtered, selectedId: selectedItem?.id ?? '' });
  graphStateRef.current = { items, filtered, selectedId: selectedItem?.id ?? '' };

  useEffect(() => {
    if (viewMode !== 'graph') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let time = 0;

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const parent = canvas.parentElement;
      const w = Math.min(2000, Math.max(320, parent?.clientWidth || 800));
      const h = Math.min(1000, Math.max(400, parent?.clientHeight || 500));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      time += 0.018;
      const { items: allItems, filtered: visibleItems, selectedId: selId } = graphStateRef.current;
      const visibleSet = new Set(visibleItems.map((i) => i.id));

      // Compute node coordinates (core anchors + graceful orbit placement for custom items)
      const coords = new Map<string, { x: number; y: number; item: KnowledgeItem; short: string }>();
      let customIdx = 0;

      allItems.forEach((item, idx) => {
        const anchor = NODE_ANCHORS[item.id];
        const floatY = Math.sin(time * 1.4 + idx * 1.3) * 4;
        if (anchor) {
          coords.set(item.id, {
            x: anchor.x * w,
            y: anchor.y * h + floatY,
            item,
            short: anchor.short,
          });
        } else {
          // Place user-added custom items along top-center / right-bottom open constellation space
          const cx = w * (0.2 + ((customIdx * 0.22) % 0.65));
          const cy = h * (customIdx % 2 === 0 ? 0.14 : 0.88) + floatY;
          customIdx += 1;
          coords.set(item.id, {
            x: cx,
            y: cy,
            item,
            short: item.title.slice(0, 12),
          });
        }
      });

      // 1. Draw Constellation Edges + Traveling Pulses
      GRAPH_EDGES.forEach(([fromId, toId], eIdx) => {
        const a = coords.get(fromId);
        const b = coords.get(toId);
        if (!a || !b) return;
        const dim = !visibleSet.has(fromId) && !visibleSet.has(toId);
        const bothMastered = a.item.status === 'mastered' && b.item.status === 'mastered';

        ctx.save();
        ctx.strokeStyle = dim
          ? 'rgba(51, 65, 85, 0.16)'
          : bothMastered
            ? 'rgba(52, 211, 153, 0.45)'
            : 'rgba(148, 163, 184, 0.2)';
        ctx.lineWidth = bothMastered ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // Traveling signal spark along edge
        if (!dim) {
          const t = (time * 0.22 + eIdx * 0.17) % 1;
          const px = a.x + (b.x - a.x) * t;
          const py = a.y + (b.y - a.y) * t;
          ctx.fillStyle = bothMastered ? '#34D399' : '#38BDF8';
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.arc(px, py, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // Connect custom nodes gently to Transformer or RL hub
      const hub = coords.get('k-transformer-attention');
      if (hub) {
        allItems.forEach((item) => {
          if (NODE_ANCHORS[item.id]) return;
          const c = coords.get(item.id);
          if (!c) return;
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.beginPath();
          ctx.moveTo(hub.x, hub.y);
          ctx.lineTo(c.x, c.y);
          ctx.stroke();
          ctx.restore();
        });
      }

      // 2. Draw Interactive Nodes
      const hitList: { id: string; x: number; y: number; r: number }[] = [];
      coords.forEach(({ x, y, item, short }, id) => {
        const isVisible = visibleSet.has(id);
        const isSel = id === selId;
        const col = STATUS_COLOR[item.status];
        const r = isSel ? 26 : 21;
        hitList.push({ id, x, y, r: r + 10 });

        ctx.save();
        ctx.globalAlpha = isVisible ? 1 : 0.22;

        // Animated orbiting halo for "learning" or selected node
        if (item.status === 'learning' || isSel) {
          ctx.beginPath();
          ctx.arc(x, y, r + 6 + Math.sin(time * 3) * 1.8, 0, Math.PI * 2);
          ctx.strokeStyle = `${col}55`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        if (item.status !== 'todo' || isSel) {
          drawHaloRing(ctx, x, y, r + 7, col, isSel ? 0.24 : 0.14);
        }

        ctx.fillStyle = item.status === 'mastered' ? '#064E3B' : item.status === 'learning' ? '#0C4A6E' : '#111622';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.lineWidth = isSel ? 2.4 : 1.6;
        ctx.strokeStyle = isSel ? '#F8FAFC' : col;
        ctx.stroke();

        // Status glyph inside orb
        ctx.fillStyle = col;
        ctx.font = '700 13px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.status === 'mastered' ? '✓' : item.status === 'learning' ? '◐' : '○', x, y);

        // Crisp node label directly beneath orb
        ctx.fillStyle = isSel ? '#FFFFFF' : '#CBD5E1';
        ctx.font = isSel ? '600 12px "Noto Sans SC", sans-serif' : '500 11.5px "Noto Sans SC", sans-serif';
        ctx.fillText(short, x, y + r + 15);
        ctx.restore();
      });

      hitNodesRef.current = hitList;
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [viewMode]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (const n of hitNodesRef.current) {
      if (Math.hypot(x - n.x, y - n.y) <= n.r) {
        setSelectedId(n.id);
        setEditingNote(false);
        break;
      }
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zhishu-ai-vault-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('已导出 JSON 备份');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedVaultJson(String(reader.result ?? ''));
      if (parsed) {
        onImportItems(parsed);
        setFeedback(`已导入 ${parsed.length} 条记录`);
      } else {
        setFeedback('JSON 格式无效');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <section className="flex flex-col h-full gap-3" aria-label="AI 知识星图与学习仓库">
      {/* Compact Top Progress & Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-slate-300">
            总计 <strong className="text-white" data-testid="vault-total">{stats.total}</strong>
          </span>
          <span className="text-emerald-400">
            已掌握 <strong data-testid="vault-mastered">{stats.mastered}</strong>
          </span>
          <span className="text-sky-400">
            学习中 <strong>{stats.learning}</strong>
          </span>
          <span className="text-slate-500">
            未学习 <strong>{stats.todo}</strong>
          </span>
          <div className="hidden sm:flex items-center gap-2">
            <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-300"
                style={{ width: `${stats.masteryPct}%` }}
              />
            </div>
            <span className="text-slate-400">{stats.masteryPct}%</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <div className="flex items-center gap-1 p-0.5 bg-[#111520] border border-slate-800 rounded-lg" role="group" aria-label="按掌握度筛选">
            {(
              [
                { value: 'all' as const, label: '全部' },
                { value: 'todo' as const, label: '未学' },
                { value: 'learning' as const, label: '在学' },
                { value: 'mastered' as const, label: '已懂' },
              ]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                  statusFilter === opt.value
                    ? 'bg-slate-800 text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Graph / List View Switch */}
          <div className="flex items-center gap-1 p-0.5 bg-[#111520] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('graph')}
              aria-label="星图视图"
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                viewMode === 'graph' ? 'bg-sky-500/20 text-sky-300 font-semibold' : 'text-slate-400'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              星图
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="极简清单视图"
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                viewMode === 'list' ? 'bg-sky-500/20 text-sky-300 font-semibold' : 'text-slate-400'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              清单
            </button>
          </div>

          {/* Backup Controls */}
          <button
            type="button"
            onClick={handleExportJson}
            aria-label="导出备份"
            className="p-1.5 rounded-lg bg-[#111520] border border-slate-800 text-slate-400 hover:text-slate-100 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="导入备份"
            className="p-1.5 rounded-lg bg-[#111520] border border-slate-800 text-slate-400 hover:text-slate-100 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
            aria-label="导入学习仓库 JSON"
          />
        </div>
      </div>

      {feedback && (
        <div role="status" className="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/30 text-xs text-sky-300 flex justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            关闭
          </button>
        </div>
      )}

      {/* Main Content: Interactive Constellation Graph OR Ultra-Clean Compact List */}
      {viewMode === 'graph' ? (
        <>
          <div className="relative h-[440px] sm:h-[510px] rounded-2xl bg-[#0D1018] border border-slate-800/80 canvas-dot-grid overflow-hidden">
            <div className="absolute top-4 left-4 z-10 pointer-events-none flex items-center gap-4 text-xs text-slate-500">
              <span>点击星图节点切换状态或进入动画</span>
              <span className="text-emerald-400">✓ 已懂</span>
              <span className="text-sky-400">◐ 在学</span>
              <span className="text-slate-500">○ 未学</span>
            </div>

            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              data-testid="vault-graph-canvas"
              className="absolute inset-0 w-full h-full block cursor-pointer"
              aria-label="个人 AI 知识关系星图画布"
            />
          </div>

          {/* Selected Node Compact Floating Inspector Dock */}
          {selectedItem && (
            <div className="px-4 py-3.5 rounded-xl bg-[#111520] border border-slate-800/90 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-sm font-semibold text-white">{selectedItem.title}</span>
                  <span className="text-xs text-slate-500">{selectedItem.tags.join(' · ')}</span>
                </div>

                {!editingNote ? (
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-xs text-slate-400 truncate">
                      {selectedItem.note || selectedItem.subtitle}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftNote(selectedItem.note);
                        setEditingNote(true);
                      }}
                      aria-label={`编辑「${selectedItem.title}」笔记`}
                      className="text-slate-500 hover:text-slate-200 cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="mt-1.5 flex items-center gap-2">
                    <label htmlFor="graph-note-input" className="sr-only">
                      编辑节点笔记
                    </label>
                    <input
                      id="graph-note-input"
                      type="text"
                      value={draftNote}
                      onChange={(e) => setDraftNote(e.target.value)}
                      className="flex-1 px-2.5 py-1 text-xs rounded-md bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:ring-1 focus:ring-sky-400"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateNote(selectedItem.id, draftNote);
                        setEditingNote(false);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-sky-400 text-slate-950 rounded-md cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      保存
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => onSetStatus(selectedItem.id, cycleLearningStatus(selectedItem.status))}
                  aria-label={`切换「${selectedItem.title}」状态`}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    selectedItem.status === 'mastered'
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : selectedItem.status === 'learning'
                        ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                        : 'bg-slate-800/70 border-slate-700 text-slate-300'
                  }`}
                >
                  {selectedItem.status === 'mastered' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {selectedItem.status === 'learning' && <Clock className="w-3.5 h-3.5" />}
                  {selectedItem.status === 'todo' && <Circle className="w-3.5 h-3.5" />}
                  {STATUS_LABEL[selectedItem.status]}
                </button>

                {selectedItem.modelId && (
                  <button
                    type="button"
                    onClick={() => onOpenModel(selectedItem.modelId!)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                  >
                    架构拆解
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                {selectedItem.simulatorId && (
                  <button
                    type="button"
                    onClick={() => onOpenSimulator(selectedItem.simulatorId!)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-400 text-slate-950 hover:bg-sky-300 cursor-pointer"
                  >
                    进入动画
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                {selectedItem.isCustom && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustom(selectedItem.id)}
                    aria-label={`删除「${selectedItem.title}」`}
                    className="p-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" data-testid="vault-list">
          {filtered.length === 0 ? (
            <div className="col-span-full py-12 text-center text-xs text-slate-400 bg-[#0D1018] border border-slate-800 rounded-xl">
              <p>当前筛选下暂无记录</p>
              <button
                type="button"
                onClick={onOpenAddModal}
                className="mt-3 px-3.5 py-1.5 rounded-lg bg-sky-400 text-slate-950 font-semibold cursor-pointer"
              >
                记录新知识
              </button>
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-[#111520] border border-slate-800/90 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-100 truncate">{item.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5 truncate">{item.tags.join(' · ')}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSetStatus(item.id, cycleLearningStatus(item.status))}
                    aria-label={`切换「${item.title}」状态`}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium shrink-0 cursor-pointer ${
                      item.status === 'mastered'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : item.status === 'learning'
                          ? 'bg-sky-500/15 text-sky-300'
                          : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {STATUS_LABEL[item.status]}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800/80">
                  <span className="font-mono text-[11px] text-slate-500">{item.updatedAt}</span>
                  <div className="flex items-center gap-3">
                    {item.simulatorId && (
                      <button
                        type="button"
                        onClick={() => onOpenSimulator(item.simulatorId!)}
                        className="text-sky-400 hover:text-sky-300 font-medium cursor-pointer"
                      >
                        动画 →
                      </button>
                    )}
                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustom(item.id)}
                        aria-label={`删除「${item.title}」`}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
