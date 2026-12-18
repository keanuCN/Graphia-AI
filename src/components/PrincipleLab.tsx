import { useState } from 'react';
import { Check, CheckCircle2, Circle, Clock, StickyNote, X } from 'lucide-react';
import type { KnowledgeItem, LearningStatus, SimulatorId } from '../types';
import { cycleLearningStatus } from '../utils/vaultStore';
import { AttentionSim } from './simulators/AttentionSim';
import { MlaSim } from './simulators/MlaSim';
import { MoeSim } from './simulators/MoeSim';
import { RlScalingSim } from './simulators/RlScalingSim';
import { RopeSim } from './simulators/RopeSim';

interface PrincipleLabProps {
  activeSim: SimulatorId;
  onSelectSim: (sim: SimulatorId) => void;
  items: KnowledgeItem[];
  onSetStatus: (id: string, status: LearningStatus) => void;
  onUpdateNote: (id: string, note: string) => void;
}

const SIM_TABS: { id: SimulatorId; label: string; knowledgeId: string }[] = [
  { id: 'attention', label: 'Transformer 注意力', knowledgeId: 'k-transformer-attention' },
  { id: 'moe', label: 'MoE 稀疏专家', knowledgeId: 'k-moe-routing' },
  { id: 'mla', label: 'MLA 显存压缩', knowledgeId: 'k-mla-kvcache' },
  { id: 'rl', label: 'RL 思考树', knowledgeId: 'k-rl-scaling' },
  { id: 'rope', label: 'RoPE 旋转编码', knowledgeId: 'k-rope-context' },
];

export function PrincipleLab({
  activeSim,
  onSelectSim,
  items,
  onSetStatus,
  onUpdateNote,
}: PrincipleLabProps) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [draftNote, setDraftNote] = useState('');

  const currentTab = SIM_TABS.find((t) => t.id === activeSim) ?? SIM_TABS[0];
  const linkedItem = items.find((i) => i.id === currentTab.knowledgeId);
  const status: LearningStatus = linkedItem?.status ?? 'todo';

  const openNoteDrawer = () => {
    setDraftNote(linkedItem?.note ?? '');
    setNoteOpen((v) => !v);
  };

  const saveNote = () => {
    if (linkedItem) onUpdateNote(linkedItem.id, draftNote);
    setNoteOpen(false);
  };

  return (
    <section className="flex flex-col h-full gap-3" aria-label="AI 原理实时动画画布">
      {/* Ultra-Compact Single-Line Module Rail (Zero Paragraph Headers!) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
          role="tablist"
          aria-label="切换原理动画"
        >
          {SIM_TABS.map((tab) => {
            const selected = tab.id === activeSim;
            const k = items.find((i) => i.id === tab.knowledgeId);
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  onSelectSim(tab.id);
                  setNoteOpen(false);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selected
                    ? 'bg-slate-100 text-slate-950 font-semibold'
                    : 'bg-[#111520] text-slate-400 border border-slate-800/80 hover:text-slate-100 hover:border-slate-700'
                }`}
              >
                {k?.status === 'mastered' && (
                  <CheckCircle2 className={`w-3.5 h-3.5 ${selected ? 'text-emerald-600' : 'text-emerald-400'}`} />
                )}
                {k?.status === 'learning' && (
                  <Clock className={`w-3.5 h-3.5 ${selected ? 'text-sky-600' : 'text-sky-400'}`} />
                )}
                {k?.status === 'todo' && (
                  <Circle className={`w-3.5 h-3.5 ${selected ? 'text-slate-500' : 'text-slate-600'}`} />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right: 1-Click Mastery Cycle + Compact Note Toggle */}
        {linkedItem && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSetStatus(linkedItem.id, cycleLearningStatus(status))}
              aria-label={`切换当前原理掌握状态，当前为${
                status === 'mastered' ? '已掌握' : status === 'learning' ? '学习中' : '未学习'
              }`}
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

            <button
              type="button"
              onClick={openNoteDrawer}
              aria-label="打开速记笔记"
              aria-expanded={noteOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                noteOpen
                  ? 'bg-slate-800 border-slate-600 text-slate-100'
                  : 'bg-[#111520] border-slate-800 text-slate-400 hover:text-slate-100'
              }`}
            >
              <StickyNote className="w-3.5 h-3.5" />
              速记
            </button>
          </div>
        )}
      </div>

      {/* Collapsible 1-Line Quick Note Bar (Hidden by default so viewport stays pure animation!) */}
      {noteOpen && linkedItem && (
        <div className="px-4 py-2.5 rounded-xl bg-[#111520] border border-slate-700 flex items-center gap-2">
          <label htmlFor="quick-lab-note" className="sr-only">
            原理一句话速记
          </label>
          <input
            id="quick-lab-note"
            type="text"
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            placeholder="记下一句你的直觉理解..."
            className="flex-1 bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={saveNote}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold bg-sky-400 text-slate-950 hover:bg-sky-300 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            保存
          </button>
          <button
            type="button"
            onClick={() => setNoteOpen(false)}
            aria-label="关闭速记"
            className="p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Full-Stage Live Canvas Simulator */}
      <div className="flex-1" role="tabpanel" aria-label={currentTab.label}>
        {activeSim === 'attention' && <AttentionSim />}
        {activeSim === 'moe' && <MoeSim />}
        {activeSim === 'mla' && <MlaSim />}
        {activeSim === 'rl' && <RlScalingSim />}
        {activeSim === 'rope' && <RopeSim />}
      </div>
    </section>
  );
}
