import { useEffect, useRef } from 'react';
import { ArrowRight, Check, RotateCcw, X } from 'lucide-react';
import { lessons, type LessonId } from '../data/courses';
import { Odometer, PivotMark } from './LabPrimitives';

export type ProgressMap = Record<string, { step: number; done: boolean }>;

export function IndexDrawer({
  open,
  onClose,
  progress,
  activeLessonId,
  onResetProgress,
}: {
  open: boolean;
  onClose: () => void;
  progress: ProgressMap;
  activeLessonId?: LessonId;
  onResetProgress: () => void;
}) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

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
        aria-label="实验目录与学习进度"
        aria-hidden={!open}
      >
        <div className="pm-drawer__head">
          <div className="pm-drawer__title-wrap">
            <span className="pm-drawer__emblem" aria-hidden="true">
              <PivotMark size={15} />
            </span>
            <h2 className="pm-drawer__title">实验目录 · LAB INDEX</h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="pm-drawer__close"
            onClick={onClose}
            aria-label="关闭实验目录"
          >
            <span>ESC</span>
            <X size={14} />
          </button>
        </div>

        <div className="pm-drawer__meta-strip">
          <span>MODULES // {String(lessons.length).padStart(2, '0')}</span>
          <span>
            COMPLETED <Odometer value={`${String(doneCount).padStart(2, '0')}/${String(lessons.length).padStart(2, '0')}`} />
          </span>
        </div>

        <div className="pm-drawer__body">
          {lessons.map((lesson, idx) => {
            const state = progress[lesson.id];
            const isCurrent = activeLessonId === lesson.id;
            const currentStep = state?.step ?? 0;
            const stepLabel = `${String(currentStep + 1).padStart(2, '0')}/${String(lesson.steps.length).padStart(2, '0')}`;
            return (
              <a
                key={lesson.id}
                href={`#course/${lesson.id}`}
                onClick={onClose}
                className={`pm-drawer__item ${isCurrent ? 'is-current' : ''}`}
              >
                <div className="pm-drawer__item-index">
                  <span>{String(idx + 1).padStart(2, '0')}</span>
                </div>
                <div className="pm-drawer__item-main">
                  <div className="pm-drawer__item-top">
                    <span className="pm-drawer__item-cat">{lesson.category}</span>
                    {state?.done ? (
                      <span className="pm-drawer__badge is-done">
                        <Check size={11} />
                        已完成
                      </span>
                    ) : state?.step ? (
                      <span className="pm-drawer__badge is-progress">STEP {stepLabel}</span>
                    ) : (
                      <span className="pm-drawer__badge">{lesson.steps.length} 步</span>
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
            <span>学习完成度</span>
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
              <span>{doneCount > 0 && doneCount < lessons.length ? `继续：${nextUnfinished.title}` : `进入：${nextUnfinished.title}`}</span>
              <ArrowRight size={14} />
            </a>
            {Object.keys(progress).length > 0 && (
              <button
                type="button"
                className="pm-btn-ghost pm-drawer__reset"
                onClick={onResetProgress}
                aria-label="重置所有课程学习进度"
              >
                <RotateCcw size={13} />
                <span>重置</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
