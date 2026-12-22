import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  BookOpen,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { getLessons, lessons as baseLessons, type Lesson, type LessonId } from '../data/courses';
import { UI_COPY, type Lang } from '../data/i18n';
import { CourseArt } from './CourseArt';
import { HarmonicInterlude } from './HarmonicInterlude';
import type { ProgressMap } from './IndexDrawer';
import { Odometer, PerimeterTraceCanvas, PivotMark, ViewfinderBrackets } from './LabPrimitives';
import { Scene, guides } from './Scene';
import { GuideReader } from './GuideReader';
import { CameraContext, usePresentation } from './Presentation';
import './guide.css';
import { chapterPlay, formatTime, makeTimeline, replayRange, tokenRounds } from './motion';
import { CalculationContext } from './Calculation';
import { Select } from './Select';
import './playhead.css';
import { TensorHeroCanvas } from './TensorHeroCanvas';

const modeKey = 'pm.lesson.view';
const storageKey = 'pm.lessons.v1';
const ALL_CATEGORY = '__all__';

const SPREAD_IDS: { id: LessonId; slotClass: string; aspect: string }[] = [
  { id: 'token', slotClass: 'spread-frame-a', aspect: '16 / 10' },
  { id: 'embedding', slotClass: 'spread-frame-b', aspect: '4 / 3' },
  { id: 'neuron', slotClass: 'spread-frame-c', aspect: '16 / 10' },
  { id: 'transformer', slotClass: 'spread-frame-d', aspect: '4 / 3' },
];

export function readProgress(): ProgressMap {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const valid: ProgressMap = {};
    for (const { id, steps } of baseLessons) {
      const entry = saved?.[id];
      if (Number.isInteger(entry?.step) && steps[entry.step] && typeof entry.done === 'boolean') {
        // Keep the fractional position of bookmarks saved at the original tempo.
        const seconds =
          typeof entry.seconds === 'number'
            ? entry.seconds * (entry.timing === 2 ? 1 : id === 'generation' ? 2.5 : 2)
            : undefined;
        valid[id] = { ...entry, seconds, timing: 2 };
      }
    }
    return valid;
  } catch {
    return {};
  }
}

export function saveProgress(progress: ProgressMap): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function CourseHub({
  lang,
  lesson,
  progress,
  setProgress,
  paper,
}: {
  lang: Lang;
  lesson?: Lesson;
  progress: ProgressMap;
  setProgress: React.Dispatch<React.SetStateAction<ProgressMap>>;
  paper: boolean;
}) {
  const [categoryKey, setCategoryKey] = useState(ALL_CATEGORY);
  const [highlightedSpread, setHighlightedSpread] = useState<number>(-1);
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [bandProgress, setBandProgress] = useState(0.5);
  const bandRef = useRef<HTMLDivElement>(null);

  const t = UI_COPY[lang];
  const lessons = getLessons(lang);
  const categories = [ALL_CATEGORY, ...new Set(lessons.map((l) => l.category))];
  const activeCategory = categories.includes(categoryKey) ? categoryKey : ALL_CATEGORY;

  const done = lessons.filter((l) => progress[l.id]?.done).length;
  const nextLesson = lessons.find((l) => !progress[l.id]?.done) ?? lessons[0];

  useEffect(() => {
    if (lesson) return;
    const onScroll = () => {
      const el = bandRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const p = Math.max(0, Math.min(1, (vh - rect.top) / (vh * 0.9)));
      setBandProgress(p);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [lesson]);

  const remember = useCallback(
    (id: LessonId, step: number, seconds: number, done: boolean) => {
      setProgress((prev) => ({
        ...prev,
        [id]: { step, seconds, timing: 2, done: done || !!prev[id]?.done },
      }));
    },
    [setProgress],
  );

  if (lesson) {
    return (
      <LabStage key={lesson.id} lang={lang} lesson={lesson} saved={progress[lesson.id]} remember={remember} />
    );
  }

  const totalSpreadSteps = SPREAD_IDS.reduce((sum, item) => {
    const found = lessons.find((l) => l.id === item.id);
    return sum + (found?.steps.length ?? 0);
  }, 0);

  const rulerOffset = (bandProgress - 0.5) * 90;

  return (
    <div className="pm-home">
      {/* 1. HERO: Flowing light sculpture + editorial typography */}
      <section className="act-hero" id="act-hero" aria-label={t.heroTitle}>
        <div className="act-hero__pin">
          <TensorHeroCanvas paper={paper} />

          <div className="act-hero__title">
            <div className="act-hero__top-row">
              <div className="act-hero__headline-block">
                <h1 className="act-hero__word">{t.heroTitle}</h1>
              </div>
              <div className="act-hero__kicker">
                <span className="act-hero__kicker-tag">{t.heroStudio}</span>
                <p>{t.heroDesc}</p>
              </div>
            </div>
          </div>

          <div className="act-hero__bar">
            <div className="pm-action-bar">
              <a href="#act-catalog" className="pm-action-bar__title-btn">
                <span className="pm-action-bar__dot" aria-hidden="true" />
                <span className="pm-action-bar__title">{t.heroBarDesc}</span>
              </a>
              <div className="pm-action-bar__right">
                <span className="pm-action-bar__metric">
                  {t.heroDonePrefix} <Odometer value={`${done}/${lessons.length}`} />
                </span>
                <a href={`#course/${nextLesson.id}`} className="pm-action-bar__cta">
                  <span>{t.heroStartCta}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CHAPTER TELEMETRY BAND */}
      <div ref={bandRef} className="chapter-band" id="curriculum-band" aria-label={t.bandTitle}>
        <div
          className="chapter-band__ruler"
          style={{ transform: `translateX(${rulerOffset.toFixed(1)}px)` }}
          aria-hidden="true"
        >
          <span>000°</span>
          <span>045°</span>
          <span>090°</span>
          <span>135°</span>
          <span>180°</span>
          <span>225°</span>
          <span>270°</span>
          <span>315°</span>
          <span>360°</span>
        </div>
        <div className="chapter-band__lockup">
          <span className="chapter-band__code">{t.bandCode}</span>
          <h2 className="chapter-band__word">{t.bandTitle}</h2>
          <span className="chapter-band__sub">{t.bandSub}</span>
        </div>
      </div>

      {/* 3. CORE SEQUENCE: Asymmetric Editorial Spread */}
      <section className="act-spread" aria-label={t.spreadHeading}>
        <div className="act-spread__inner">
          <aside className="act-spread__manifest">
            <span className="act-spread__eyebrow">{t.spreadEyebrow}</span>
            <h2 className="act-spread__heading">{t.spreadHeading}</h2>
            <p className="act-spread__sub">{t.spreadSub}</p>

            <ul className="act-spread__list">
              {SPREAD_IDS.map((item, idx) => {
                const target = lessons.find((l) => l.id === item.id);
                if (!target) return null;
                return (
                  <li key={item.id}>
                    <a
                      href={`#course/${target.id}`}
                      className={`act-spread__row ${highlightedSpread === idx ? 'is-highlighted' : ''}`}
                      onMouseEnter={() => setHighlightedSpread(idx)}
                      onMouseLeave={() => setHighlightedSpread(-1)}
                      onFocus={() => setHighlightedSpread(idx)}
                      onBlur={() => setHighlightedSpread(-1)}
                    >
                      <span className="act-spread__row-name">{target.title}</span>
                      <span className="act-spread__row-price">
                        {target.steps.length} {t.spreadStepsUnit}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>

            <div className="act-spread__total-row">
              <span className="act-spread__total-label">{t.spreadTotalLabel}</span>
              <span className="act-spread__total-value">
                <Odometer value={String(totalSpreadSteps)} /> {t.spreadTotalUnit}
              </span>
            </div>

            <a href={`#course/${nextLesson.id}`} className="pm-btn-primary act-spread__cta">
              <span>{done > 0 ? t.spreadContinue(nextLesson.title) : t.spreadStartFirst}</span>
              <ArrowRight size={15} />
            </a>
          </aside>

          <div className="act-spread__gallery">
            {SPREAD_IDS.map((item, idx) => {
              const target = lessons.find((l) => l.id === item.id);
              const lessonIdx = lessons.findIndex((l) => l.id === item.id);
              if (!target || lessonIdx < 0) return null;
              const isHighlighted = highlightedSpread === idx;
              return (
                <a
                  key={item.id}
                  href={`#course/${target.id}`}
                  className={`spread-card ${item.slotClass} ${isHighlighted ? 'is-highlighted' : ''}`}
                  onMouseEnter={() => setHighlightedSpread(idx)}
                  onMouseLeave={() => setHighlightedSpread(-1)}
                >
                  <div className="spread-card__meta-top">
                    <span className="spread-card__marker">{target.category}</span>
                    <span className="spread-card__price">
                      {progress[target.id]?.done ? t.spreadDone : t.spreadStepsCount(target.steps.length)}
                    </span>
                  </div>
                  <div className="spread-card__media" style={{ aspectRatio: item.aspect }}>
                    <ViewfinderBrackets variant="subtle" />
                    <CourseArt id={target.id} lang={lang} />
                  </div>
                  <div className="spread-card__caption">
                    <strong>{target.title}</strong>
                    <span>{guides[target.id][lang].question}</span>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. PARTICLE PRISM INTERLUDE */}
      <HarmonicInterlude paper={paper} lang={lang} />

      {/* 5. ALL MODULES: Flush 1px Hairline Catalog Matrix */}
      <section className="act-catalog" id="act-catalog" aria-label={t.catalogHeading}>
        <div className="act-catalog__header">
          <div>
            <span className="act-catalog__eyebrow">{t.catalogEyebrow}</span>
            <h2 className="act-catalog__heading">{t.catalogHeading}</h2>
          </div>

          <div className="catalog-tools">
            <div role="group" aria-label={t.catalogFilterAria} className="categories">
              {categories.map((c) => {
                const isAll = c === ALL_CATEGORY;
                const label = isAll ? t.catalogAll : c;
                const count = isAll ? lessons.length : lessons.filter((l) => l.category === c).length;
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={activeCategory === c}
                    onClick={() => setCategoryKey(c)}
                  >
                    <span>{label}</span>
                    <small>{count}</small>
                  </button>
                );
              })}
            </div>
            <div className="progress-meter">
              <span>{t.catalogProgress}</span>
              <b>
                <Odometer value={String(done)} /> / {lessons.length}
              </b>
            </div>
          </div>
        </div>

        <div className="act-catalog__grid">
          {lessons.map((l) => {
            if (activeCategory !== ALL_CATEGORY && activeCategory !== l.category) return null;
            const state = progress[l.id];
            const isHover = hoveredCard === l.id;
            const statusText = state?.done
              ? t.catalogCardDone
              : state?.step
                ? t.catalogCardStep(state.step + 1, l.steps.length)
                : t.catalogCardSteps(l.steps.length);

            return (
              <a
                className="catalog-card"
                key={l.id}
                href={`#course/${l.id}`}
                onMouseEnter={() => setHoveredCard(l.id)}
                onMouseLeave={() => setHoveredCard(null)}
              >
                <div className="catalog-card__media">
                  <CourseArt id={l.id} lang={lang} />
                  <div className="catalog-card__overlay-meta">
                    <span>{l.category}</span>
                    {state?.done && (
                      <span className="catalog-card__done-pill">
                        <Check size={11} /> {t.catalogCardDone}
                      </span>
                    )}
                  </div>
                  <PerimeterTraceCanvas active={isHover} />
                </div>

                <div className="catalog-card__copy">
                  <h3>{l.title}</h3>
                  <p>{guides[l.id][lang].question}</p>
                </div>

                <div className="catalog-card__bar">
                  <span className="catalog-card__title">
                    {state?.done ? t.catalogReview : state?.step ? t.catalogContinue : t.catalogEnter}
                  </span>
                  <div className="catalog-card__action-slot">
                    <span className="catalog-card__price">{statusText}</span>
                    <span className="catalog-card__quick-add" aria-hidden="true">
                      {t.catalogHoverCta}
                    </span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* 6. MINIMALIST FOOTER */}
      <footer className="pm-footer">
        <div className="pm-footer__left">
          <span className="pm-footer__emblem" aria-hidden="true">
            <PivotMark size={15} />
          </span>
          <span className="pm-footer__brand">{t.footerBrand}</span>
        </div>
        <div className="pm-footer__right">
          <span className="pm-footer__meta">{t.footerModules(lessons.length)}</span>
          <button
            type="button"
            className="pm-footer__top-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <span>{t.footerTop}</span>
            <ArrowUp size={12} />
          </button>
        </div>
      </footer>
    </div>
  );
}

const lessonTerms: Record<LessonId, [string, string, string]> = {
  token: ['token', '词元', 'Token'],
  embedding: ['embedding', '嵌入向量', 'Embedding'],
  neuron: ['neural-network', '神经网络', 'Neural network'],
  transformer: ['transformer', 'Transformer', 'Transformer'],
  generation: ['token', '词元', 'Token'],
  attention: ['attention', '注意力', 'Attention'],
  training: ['pretraining', '预训练', 'Pretraining'],
  moe: ['moe', '混合专家', 'MoE'],
  mla: ['mla', '多头潜在注意力', 'MLA'],
  rope: ['rope', '旋转位置编码', 'RoPE'],
  rl: ['rl', '强化学习', 'Reinforcement learning'],
};

function LabStage({
  lang,
  lesson,
  saved,
  remember,
}: {
  lang: Lang;
  lesson: Lesson;
  saved?: ProgressMap[string];
  remember: (id: LessonId, step: number, seconds: number, done: boolean) => void;
}) {
  const term = lessonTerms[lesson.id];
  const en = lang === 'en';
  const guide = guides[lesson.id][lang];
  const [guided, setGuided] = useState(() => {
    try {
      return localStorage.getItem(modeKey) !== 'calculation';
    } catch {
      return true;
    }
  });
  const [paced, setPaced] = useState(false);
  const viewSteps = guided ? guide.steps : lesson.steps;
  const changeView = (simple: boolean) => {
    if (!simple && reviewing) seek(reviewing.origin);
    setGuided(simple);
    try {
      localStorage.setItem(modeKey, simple ? 'guide' : 'calculation');
    } catch {
      /* Preference is optional in private browsing. */
    }
  };
  const clock = useMemo(() => makeTimeline(lesson.steps.length, lesson.id === 'generation'), [lesson]);
  const [time, setTime] = useState(() => {
    if (!saved) return 0;
    if (typeof saved.seconds === 'number' && saved.seconds >= 0 && saved.seconds < clock.duration)
      return saved.seconds;
    return saved.done ? 0 : clock.boundaries[saved.step];
  });
  const [stopAt, setStopAt] = useState(0);
  const [reviewing, setReviewing] = useState<{ origin: number; stop: number } | null>(null);
  const [outlet, setOutlet] = useState<HTMLDivElement | null>(null);
  const [speed, setSpeed] = useState(1);
  const [reset, setReset] = useState(0);
  const { step, progress, round, index } = clock.read(time);
  const ended = time >= clock.duration;
  const playing = time < stopAt && !ended;
  const replay = (from: number, to: number) => {
    setReviewing(null);
    const range = replayRange(clock.boundaries, index, from, to);
    setTime(range.start);
    setStopAt(range.stop);
  };
  const { camera, track, toolbar, caption } = usePresentation({
    id: lesson.id,
    lang,
    index,
    progress,
    playing,
    time,
    speed,
    guided,
  });
  const review = (target: number) => {
    // Always use the slow first pass, including for questions at the end of generation.
    const range = replayRange(clock.boundaries, target, 0, 1);
    setReviewing({ origin: reviewing?.origin ?? time, stop: range.stop });
    setTime(range.start);
    setStopAt(range.stop);
  };
  const t = UI_COPY[lang];
  const lessons = getLessons(lang);
  const lessonIdx = lessons.findIndex((l) => l.id === lesson.id);
  const last = lesson.steps.length - 1;
  const next = lessons[lessonIdx + 1];

  // A single playhead drives every calculation, the narration and both transports.
  useEffect(() => {
    if (!playing) return;
    let previous = performance.now();
    let frame: number;
    function tick(now: number) {
      const delta = (Math.min(120, Math.max(0, now - previous)) * speed) / 1000;
      previous = now;
      if (!document.hidden) setTime((t) => Math.min(stopAt, t + delta));
      frame = requestAnimationFrame(tick);
    }
    const resync = () => {
      previous = performance.now();
    };
    document.addEventListener('visibilitychange', resync);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', resync);
    };
  }, [playing, speed, stopAt]);

  // Avoid storage writes on every frame. Bookmark chapter crossings and exact pauses.
  const bookmark = playing ? clock.boundaries[index] : time;
  useEffect(() => {
    // A wrong-answer detour is not a new bookmark or a lesson completion.
    if (!reviewing) remember(lesson.id, step, bookmark, ended);
  }, [lesson.id, step, bookmark, ended, remember, reviewing]);

  const seek = useCallback(
    (seconds: number) => {
      setReviewing(null);
      setStopAt(0);
      setTime(Math.max(0, Math.min(clock.duration, seconds)));
    },
    [clock],
  );
  const jump = (chapter: number) => {
    seek(clock.boundaries[round * lesson.steps.length + chapter]);
    if (outlet?.parentElement) outlet.parentElement.scrollTop = 0;
    if (window.scrollY > 0) window.scrollTo(0, 0);
  };
  const nudge = useCallback(
    (delta: number) => {
      const target = Math.max(0, Math.min(clock.count, (ended ? clock.count : index) + delta));
      seek(clock.boundaries[target]);
    },
    [clock, ended, index, seek],
  );
  const toggle = useCallback(() => {
    if (playing) {
      setStopAt(0);
      return;
    }
    if (reviewing && time < reviewing.stop) {
      setStopAt(reviewing.stop);
      return;
    }
    setReviewing(null);
    if (paced) {
      const range = chapterPlay(clock, time);
      setTime(range.start);
      setStopAt(range.stop);
      return;
    }
    if (ended) setTime(0);
    setStopAt(clock.duration);
  }, [ended, playing, clock, paced, time, reviewing]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey || document.body.classList.contains('is-scroll-locked')) return;
      const target = e.target as HTMLElement;
      if (target?.closest('.practice-panel')) return;
      if (e.code === 'Space' && target?.closest('.lab-scrub input')) toggle();
      else if (target?.closest('input,textarea,select,[contenteditable]')) return;
      else if (e.key === 'ArrowLeft') nudge(-1);
      else if (e.key === 'ArrowRight') nudge(1);
      else if (e.code === 'Space' && !target?.closest('button,a')) toggle();
      else if (e.key === 'Escape') location.hash = '#courses';
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, nudge]);

  const paddedStep = String(step + 1);
  const paddedLast = String(last + 1);
  const playLabel = playing
    ? t.ctrlPause
    : ended
      ? t.ctrlReplay
      : paced
        ? en
          ? 'Play step'
          : '逐步播放'
        : t.ctrlPlay;

  return (
    <section className="lab-stage" data-view={guided ? 'guide' : 'calculation'} aria-label={lesson.title}>
      <div className="lab-stage__panel">
        {/* LEFT 60%: Interactive Experiment Viewport + Flush Bottom Step Strip */}
        <div className="lab-stage__media">
          <div className="lab-stage__viewport">
            <ViewfinderBrackets variant="accent" />
            <div className="lab-stage__hud-strip">
              <h1 className="lab-stage__tag">
                <span className={`lab-stage__pulse ${playing ? 'is-live' : ''}`} aria-hidden="true" />
                {lesson.title}
              </h1>
              {toolbar}
              {track}
              <label className="guide-pace">
                <input
                  type="checkbox"
                  checked={paced}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    setPaced(enabled);
                    if (playing && !reviewing)
                      setStopAt(enabled ? chapterPlay(clock, time).stop : clock.duration);
                  }}
                />
                {en ? 'Pause each step' : '每步暂停'}
              </label>
              <span className="lab-stage__counter">
                {t.stageStepLabel} <Odometer value={paddedStep} /> / {paddedLast}
              </span>
            </div>

            <div className="stage">
              {guided && (
                <div className="guide-heading">
                  {reviewing ? (
                    <button type="button" className="review-return" onClick={() => seek(reviewing.origin)}>
                      <ArrowLeft size={14} />
                      {en ? 'Back to ' : '回到原进度 '}
                      {formatTime(reviewing.origin)}
                    </button>
                  ) : (
                    <span>
                      {lesson.id === 'generation'
                        ? (en ? 'Word ' : '第 ') +
                          (round + 1) +
                          (en ? ' / ' + tokenRounds : ' 个词 / 共 ' + tokenRounds + ' 个')
                        : en
                          ? 'Worked example'
                          : '跟着例子看'}
                    </span>
                  )}
                  <h2>{guide.question}</h2>
                </div>
              )}
              <CalculationContext.Provider
                value={guided ? null : { outlet, progress, lang, heading: lesson.steps[step][0], replay }}
              >
                <CameraContext.Provider value={camera}>
                  <Scene
                    key={reset}
                    guided={guided}
                    id={lesson.id}
                    lang={lang}
                    step={step}
                    progress={progress}
                    round={round}
                    restart={() => {
                      setReviewing(null);
                      setTime(0);
                      setStopAt(playing ? (paced ? chapterPlay(clock, 0).stop : clock.duration) : 0);
                    }}
                  />
                </CameraContext.Provider>
              </CalculationContext.Provider>
              {caption}
            </div>
          </div>

          <div className="lab-scrub">
            <time>{formatTime(time)}</time>
            <div className="lab-scrub__track">
              <span style={{ width: (time / clock.duration) * 100 + '%' }} />
              {clock.boundaries.slice(1, -1).map((at, i) => (
                <i
                  key={i}
                  className={(i + 1) % lesson.steps.length === 0 ? 'is-round' : ''}
                  style={{ left: (at / clock.duration) * 100 + '%' }}
                />
              ))}
              <input
                type="range"
                min={0}
                max={clock.duration}
                step={0.01}
                value={time}
                aria-label={lang === 'en' ? 'Playback position' : '播放进度'}
                aria-valuetext={formatTime(time) + ' ' + viewSteps[step][0]}
                onChange={(e) => seek(e.target.valueAsNumber)}
              />
            </div>
            <time>{formatTime(clock.duration)}</time>
          </div>

          {/* Flush Bottom Step Selector Strip */}
          <div
            className="lab-stage__steps"
            role="group"
            aria-label={lang === 'en' ? 'Jump to step' : '跳转到课程步骤'}
            style={{ '--step-count': lesson.steps.length } as React.CSSProperties}
          >
            {viewSteps.map(([title], i) => {
              const active = i === step;
              const reached = i <= step;
              return (
                <button
                  key={title}
                  type="button"
                  title={title}
                  aria-label={`${t.stageStepLabel} ${i + 1}: ${title}`}
                  aria-current={active ? 'step' : undefined}
                  className={`lab-stage__step-btn ${active ? 'is-active' : ''} ${reached ? 'is-reached' : ''}`}
                  onClick={() => jump(i)}
                >
                  <span className="lab-stage__step-idx">{i + 1}</span>
                  <span className="lab-stage__step-label">{title}</span>
                  {active && <span className="step-fill" style={{ transform: 'scaleX(' + progress + ')' }} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT 40%: Calculation, Narrative & Transport Controls */}
        <div className="lab-stage__details">
          <div className="lab-stage__topbar">
            <div className="guide-modes" role="group" aria-label={en ? 'Lesson view' : '讲解方式'}>
              <button type="button" aria-pressed={guided} onClick={() => changeView(true)}>
                <BookOpen size={15} /> {en ? 'Guided' : '通俗讲解'}
              </button>
              <button type="button" aria-pressed={!guided} onClick={() => changeView(false)}>
                <Calculator size={15} /> {en ? 'Calculations' : '看计算'}
              </button>
            </div>
            <a href="#courses" className="lab-stage__close">
              <ArrowLeft size={13} />
              <span>{t.stageBack}</span>
            </a>
          </div>

          <div className="lab-stage__body">
            {guided ? (
              <GuideReader
                key={reset}
                id={lesson.id}
                lang={lang}
                lessonGuide={guide}
                review={review}
                finishReview={() => {
                  if (reviewing) seek(reviewing.origin);
                }}
                step={step}
                progress={progress}
                round={round}
                ended={ended}
                term={term}
                replay={replay}
                pause={() => setStopAt(0)}
              />
            ) : (
              <>
                <div className="lab-focus" ref={setOutlet} />
                <div className="script">
                  <div className="script__step-kicker">{lang === 'en' ? 'Key idea' : '这一步的原理'}</div>
                  <p>{lesson.steps[step][1]}</p>
                  <a className="lesson-term" href={'#glossary/' + term[0]}>
                    {lang === 'zh' ? '查词典 · ' + term[1] : 'Glossary · ' + term[2]} ↗
                  </a>
                </div>

                {/* Step Sequence Manifest */}
                <div className="lab-stage__manifest">
                  <div className="lab-stage__manifest-head">{t.manifestHead}</div>
                  <ul>
                    {lesson.steps.map(([title], i) => (
                      <li key={title}>
                        <button
                          type="button"
                          className={`lab-stage__manifest-row ${i === step ? 'is-current' : ''} ${i < step ? 'is-done' : ''}`}
                          onClick={() => jump(i)}
                        >
                          <span className="lab-stage__manifest-num">{i + 1}</span>
                          <span className="lab-stage__manifest-title">{title}</span>
                          <span className="lab-stage__manifest-state">
                            {i === step ? t.manifestActive : i < step ? '✓' : '—'}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>

          <div className="lab-stage__actions">
            <div className="controls">
              <button
                type="button"
                className="reset"
                title={t.ctrlReset}
                aria-label={t.ctrlReset}
                onClick={() => {
                  seek(0);
                  setReset((r) => r + 1);
                }}
              >
                <RotateCcw size={16} />
              </button>
              <button type="button" disabled={time === 0} onClick={() => nudge(-1)} aria-label={t.ctrlPrev}>
                <ChevronLeft size={18} />
                <span>{t.ctrlPrev}</span>
              </button>
              <button type="button" className="play" onClick={toggle} aria-label={playLabel}>
                {playing ? <Pause size={15} /> : <Play size={15} />}
                <span>{playLabel}</span>
              </button>
              <button type="button" disabled={ended} onClick={() => nudge(1)} aria-label={t.ctrlNext}>
                <span>{t.ctrlNext}</span>
                <ChevronRight size={18} />
              </button>
              <Select
                ariaLabel={t.ctrlSpeedAria}
                value={speed}
                placement="up"
                align="right"
                mono
                options={[0.5, 1, 1.5, 2].map((s) => ({ value: s, label: `${s}×` }))}
                onChange={setSpeed}
              />
            </div>

            <div className="after">
              <span>{t.kbdHint}</span>
              {ended && !reviewing && (
                <a href={next ? '#course/' + next.id : '#courses'} className="after__next">
                  <span>{next ? t.nextLesson(next.title) : t.backCatalog}</span>
                  <ArrowRight size={14} />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
