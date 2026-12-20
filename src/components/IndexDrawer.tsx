import { useEffect, useRef } from 'react';
import { ArrowRight, Check, RotateCcw, X } from 'lucide-react';
import { getLessons, type LessonId } from '../data/courses';
import { UI_COPY, type Lang } from '../data/i18n';
import { AtlasNav } from './AtlasNav';
import { Odometer, PivotMark } from './LabPrimitives';

export type ProgressMap = Record<string, { step: number; done: boolean; seconds?: number; timing?: 2 }>;

export function IndexDrawer({
  lang,
  open,
  onClose,
  progress,
  activeLessonId,
  onResetProgress,
}: {
  lang: Lang;
  open: boolean;
  onClose: () => void;
  progress: ProgressMap;
  activeLessonId?: LessonId;
  onResetProgress: () => void;
}) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const t = UI_COPY[lang];
  const lessons = getLessons(lang);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const doneCount = lessons.filter((l) => progress[l.id]?.done).length;
  const pct = Math.round((doneCount / lessons.length) * 100);
  const nextUnfinished = lessons.find((l) => !progress[l.id]?.done) ?? lessons[0];

  return (
    <>
      <div
        className={`pm-drawer-backdrop ${open ? 'is-open' : ''}`}
        onClick={onClose}
        aria-hidden={!open}
      />
      <aside
        className={`pm-drawer ${open ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={t.drawerTitle}
        aria-hidden={!open}
      >
        <div className="pm-drawer__head">
          <div className="pm-drawer__title-wrap">
            <span className="pm-drawer__emblem" aria-hidden="true">
              <PivotMark size={15} />
            </span>
            <h2 className="pm-drawer__title">{t.drawerTitle}</h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="pm-drawer__close"
            onClick={onClose}
            aria-label={t.drawerCloseAria}
          >
            <span>{t.drawerClose}</span>
            <X size={14} />
          </button>
        </div>

        <div className="drawer-sections" onClick={onClose}>
          <AtlasNav lang={lang} current="courses" />
        </div>
        <div className="pm-drawer__meta-strip">
          <span>{t.drawerModules(lessons.length)}</span>
          <span>
            {t.drawerCompleted}{' '}
            <Odometer
              value={`${doneCount}/${lessons.length}`}
            />
          </span>
        </div>

        <div className="pm-drawer__body">
          {lessons.map((lesson, idx) => {
            const state = progress[lesson.id];
            const isCurrent = activeLessonId === lesson.id;
            const currentStep = state?.step ?? 0;
            const stepLabel = String(currentStep + 1);
            const totalLabel = String(lesson.steps.length);
            return (
              <a
                key={lesson.id}
                href={`#course/${lesson.id}`}
                onClick={onClose}
                className={`pm-drawer__item ${isCurrent ? 'is-current' : ''}`}
              >
                <div className="pm-drawer__item-index">
                  <span>{idx + 1}</span>
                </div>
                <div className="pm-drawer__item-main">
                  <div className="pm-drawer__item-top">
                    <span className="pm-drawer__item-cat">{lesson.category}</span>
                    {state?.done ? (
                      <span className="pm-drawer__badge is-done">
                        <Check size={11} />
                        {t.drawerDoneBadge}
                      </span>
                    ) : state?.step ? (
                      <span className="pm-drawer__badge is-progress">
                        {t.drawerStepBadge(stepLabel, totalLabel)}
                      </span>
                    ) : (
                      <span className="pm-drawer__badge">{t.drawerStepsBadge(lesson.steps.length)}</span>
                    )}
                  </div>
                  <strong className="pm-drawer__item-title">{lesson.title}</strong>
                  <p className="pm-drawer__item-summary">{lesson.summary}</p>
                </div>
                <span className="pm-drawer__item-arrow" aria-hidden="true">
                  <ArrowRight size={15} />
                </span>
              </a>
            );
          })}
        </div>

        <div className="pm-drawer__foot">
          <div className="pm-drawer__progress-row">
            <span>{t.drawerCompletion}</span>
            <Odometer value={`${pct}%`} />
          </div>
          <div className="pm-drawer__progress-track" aria-hidden="true">
            <span className="pm-drawer__progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="pm-drawer__foot-actions">
            <a
              href={`#course/${nextUnfinished.id}`}
              onClick={onClose}
              className="pm-btn-primary pm-drawer__cta"
            >
              <span>
                {doneCount > 0 && doneCount < lessons.length
                  ? t.drawerContinue(nextUnfinished.title)
                  : t.drawerEnter(nextUnfinished.title)}
              </span>
              <ArrowRight size={14} />
            </a>
            {Object.keys(progress).length > 0 && (
              <button
                type="button"
                className="pm-btn-ghost pm-drawer__reset"
                onClick={onResetProgress}
                aria-label={t.drawerReset}
              >
                <RotateCcw size={13} />
                <span>{t.drawerReset}</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
