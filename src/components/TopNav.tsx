import { useEffect, useState } from 'react';
import { UI_COPY, type Lang } from '../data/i18n';
import { AtlasNav, type Section } from './AtlasNav';
import { Odometer, PivotMark } from './LabPrimitives';

export function TopNav({
  lang,
  onToggleLang,
  paper,
  onToggleTheme,
  doneCount,
  totalCount,
  inLesson,
  section,
  onOpenDrawer,
}: {
  lang: Lang;
  onToggleLang: () => void;
  paper: boolean;
  onToggleTheme: () => void;
  doneCount: number;
  totalCount: number;
  inLesson: boolean;
  section: Section;
  onOpenDrawer: () => void;
}) {
  const [pastHero, setPastHero] = useState(false);
  const t = UI_COPY[lang];

  useEffect(() => {
    const onScroll = () => {
      setPastHero(window.scrollY > Math.max(180, window.innerHeight * 0.42));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const paddedDone = String(doneCount);
  const paddedTotal = String(totalCount);

  const handleBrandClick = (e: React.MouseEvent) => {
    if (!inLesson && section === 'courses' && location.hash !== '#act-catalog') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`pm-hud ${pastHero || inLesson ? 'is-past-hero' : ''}`}
      data-page={inLesson ? 'lesson' : section}
      aria-label={lang === 'en' ? 'Primary navigation' : '主导航'}
    >
      <div className="pm-hud__top">
        <a
          className="pm-hud__brand"
          href="#courses"
          onClick={handleBrandClick}
          aria-label={inLesson ? t.brandAriaBack : t.brandAriaTop}
        >
          <span className="pm-hud__emblem" aria-hidden="true">
            <PivotMark size={16} />
          </span>
          <span className="pm-hud__brand-text">{t.brandSub}</span>
        </a>

        <AtlasNav lang={lang} current={section} />
        <div className="pm-hud__actions">
          <button
            type="button"
            className="pm-hud__lang-btn"
            onClick={onToggleLang}
            aria-label={t.langAria}
            title={t.langAria}
          >
            <span className={lang === 'zh' ? 'is-active-lang' : ''}>中</span>
            <span className="pm-hud__sep">/</span>
            <span className={lang === 'en' ? 'is-active-lang' : ''}>EN</span>
          </button>

          <button
            type="button"
            className={`pm-theme-switch ${paper ? 'is-paper' : ''}`}
            onClick={onToggleTheme}
            aria-label={paper ? t.themeAriaToDark : t.themeAriaToLight}
            aria-pressed={paper}
          >
            <span className="pm-theme-switch__track" aria-hidden="true">
              <span className="pm-theme-switch__thumb" />
            </span>
            <span className="pm-theme-switch__label">{paper ? t.themeLight : t.themeDark}</span>
          </button>

          <button
            type="button"
            className="pm-hud__index-btn"
            onClick={onOpenDrawer}
            aria-label={t.indexBtnAria(doneCount, totalCount)}
            aria-haspopup="dialog"
          >
            <span>{t.indexBtnPrefix} [</span>
            <Odometer value={paddedDone} />
            <span className="pm-hud__sep">/ {paddedTotal}</span>
            <span>]</span>
          </button>
        </div>
      </div>
    </header>
  );
}
