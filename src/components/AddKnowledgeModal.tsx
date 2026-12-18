import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { KnowledgeCategory, LearningStatus } from '../types';
import { validateNewKnowledge, type NewKnowledgeInput } from '../utils/vaultStore';

interface AddKnowledgeModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: NewKnowledgeInput) => void;
}

const INITIAL_FORM: NewKnowledgeInput = {
  title: '',
  subtitle: '',
  category: 'model',
  status: 'todo',
  tagsText: '',
  note: '',
};

export function AddKnowledgeModal({ open, onClose, onSubmit }: AddKnowledgeModalProps) {
  const [form, setForm] = useState<NewKnowledgeInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<{ title?: string; subtitle?: string }>({});

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateNewKnowledge(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    onSubmit(form);
    setForm(INITIAL_FORM);
    setErrors({});
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-[#111520] border border-slate-800 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h2 id="add-modal-title" className="text-base font-bold text-slate-100">
            记录新 AI 知识点 / 大模型
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="p-1 text-slate-400 hover:text-slate-100 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
          <div>
            <label htmlFor="new-k-title" className="block text-xs font-medium text-slate-300 mb-1">
              名称（必填）
            </label>
            <input
              id="new-k-title"
              type="text"
              value={form.title}
              onChange={(e) => {
                setForm({ ...form, title: e.target.value });
                if (errors.title) setErrors({ ...errors, title: undefined });
              }}
              placeholder="例如：Qwen3-235B MoE、FlashAttention-3"
              className="w-full px-3 py-2 text-sm bg-[#090B10] border border-slate-700 rounded-lg text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            {errors.title && (
              <p className="text-xs text-rose-400 mt-1" role="alert">
                {errors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-k-category" className="block text-xs font-medium text-slate-300 mb-1">
                分类
              </label>
              <select
                id="new-k-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as KnowledgeCategory })}
                className="w-full px-3 py-2 text-xs bg-[#090B10] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="model">前沿大模型</option>
                <option value="principle">核心原理</option>
                <option value="training">训练与强化</option>
                <option value="custom">个人收录</option>
              </select>
            </div>

            <div>
              <label htmlFor="new-k-status" className="block text-xs font-medium text-slate-300 mb-1">
                状态
              </label>
              <select
                id="new-k-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as LearningStatus })}
                className="w-full px-3 py-2 text-xs bg-[#090B10] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="todo">未学习</option>
                <option value="learning">学习中</option>
                <option value="mastered">已掌握</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="new-k-tags" className="block text-xs font-medium text-slate-300 mb-1">
              技术关键词
            </label>
            <input
              id="new-k-tags"
              type="text"
              value={form.tagsText}
              onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
              placeholder="MoE, MLA, GRPO"
              className="w-full px-3 py-2 text-sm bg-[#090B10] border border-slate-700 rounded-lg text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label htmlFor="new-k-note" className="block text-xs font-medium text-slate-300 mb-1">
              一句话直觉笔记（选填）
            </label>
            <input
              id="new-k-note"
              type="text"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="用一句话记住它的底层突破..."
              className="w-full px-3 py-2 text-sm bg-[#090B10] border border-slate-700 rounded-lg text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors cursor-pointer"
            >
              加入知识星图
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
