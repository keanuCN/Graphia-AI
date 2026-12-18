import { Plus } from 'lucide-react';
import type { AppView } from '../types';

interface TopNavProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  onOpenAddModal: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'lab', label: '原理画布' },
  { id: 'models', label: '大模型拆解' },
  { id: 'compare', label: '同屏对比' },
  { id: 'vault', label: '知识星图' },
];

export function TopNav({ activeView, onChangeView, onOpenAddModal }: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#090B10]/90 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-13 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Clean single wordmark */}
        <button
          type="button"
          onClick={() => onChangeView('lab')}
          className="text-base font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 cursor-pointer hover:text-sky-400 transition-colors"
        >
          知枢 AI
        </button>

        {/* Zone 2: 4 concise single-line text links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="主导航">
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  active
                    ? 'text-sky-400 border-sky-400 font-semibold'
                    : 'text-slate-400 border-transparent hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            记录新知识
          </button>
        </div>
      </div>

      {/* Mobile compact single-row bar */}
      <nav
        className="flex md:hidden items-center justify-around border-t border-slate-800/70 px-2 py-1 bg-[#090B10]"
        aria-label="移动端导航"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={`m-${item.id}`}
              type="button"
              onClick={() => onChangeView(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'text-sky-400 bg-sky-500/10 font-semibold' : 'text-slate-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
