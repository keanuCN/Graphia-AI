import { useEffect, useState } from 'react';
import { Odometer, PivotMark } from './LabPrimitives';

export function TopNav({
  paper,
  onToggleTheme,
  doneCount,
  totalCount,
  inLesson,
  onOpenDrawer,
}: {
  paper: boolean;
  onToggleTheme: () => void;
  doneCount: number;
  totalCount: number;
  inLesson: boolean;
  onOpenDrawer: () => void;
}) {
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setPastHero(window.scrollY > Math.max(180, window.innerHeight * 0.42));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const paddedDone = String(doneCount).padStart(2, '0');
  const paddedTotal = String(totalCount).padStart(2, '0');

  const handleBrandClick = (e: React.MouseEvent) => {
    if (!inLesson) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header className={`pm-hud ${pastHero || inLesson ? 'is-past-hero' : ''}`} aria-label="主导航">
      <div className="pm-hud__top">
        <a
          className="pm-hud__brand"
          href="#courses"
          onClick={handleBrandClick}
          aria-label={inLesson ? '返回课程目录' : 'Graphia AI · 返回顶部'}
        >
          <span className="pm-hud__emblem" aria-hidden="true">
            <PivotMark size={16} />
          </span>
          <span className="pm-hud__brand-text">GRAPHIA AI</span>
        </a>

        <div className="pm-hud__actions">
          <button
            type="button"
            className={`pm-theme-switch ${paper ? 'is-paper' : ''}`}
            onClick={onToggleTheme}
            aria-label={paper ? '切换至深炭暗色主题' : '切换至纸墨浅色主题'}
            aria-pressed={paper}
            title={paper ? 'Carbon Dark' : 'Monograph Paper'}
          >
            <span className="pm-theme-switch__track" aria-hidden="true">
              <span className="pm-theme-switch__thumb" />
            </span>
            <span className="pm-theme-switch__label">{paper ? 'PAPER' : 'CARBON'}</span>
          </button>

          <button
            type="button"
            className="pm-hud__index-btn"
            onClick={onOpenDrawer}
            aria-label={`打开实验目录，已完成 ${doneCount} / ${totalCount} 门课程`}
            aria-haspopup="dialog"
          >
            <span>LABS [</span>
            <Odometer value={paddedDone} />
            <span className="pm-hud__sep">/ {paddedTotal}</span>
            <span>]</span>
          </button>
        </div>
      </div>
    </header>
  );
}
