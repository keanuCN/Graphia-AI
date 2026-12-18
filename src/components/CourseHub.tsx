import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { lessons, type Lesson, type LessonId } from '../data/courses';
import { CourseArt } from './CourseArt';
import { HarmonicInterlude } from './HarmonicInterlude';
import type { ProgressMap } from './IndexDrawer';
import {
  Odometer,
  PerimeterTraceCanvas,
  PivotMark,
  ViewfinderBrackets,
} from './LabPrimitives';
import { Scene } from './Scene';
import { TensorHeroCanvas } from './TensorHeroCanvas';

const storageKey = 'pm.lessons.v1';
const all = '全部课程';
const categories = [all, ...new Set(lessons.map((l) => l.category))];

const SPREAD_IDS: { id: LessonId; marker: string; slotClass: string; aspect: string }[] = [
  { id: 'generation', marker: '01', slotClass: 'spread-frame-a', aspect: '16 / 10' },
  { id: 'attention', marker: '02', slotClass: 'spread-frame-b', aspect: '4 / 3' },
  { id: 'moe', marker: '03', slotClass: 'spread-frame-c', aspect: '16 / 10' },
  { id: 'mla', marker: '04', slotClass: 'spread-frame-d', aspect: '4 / 3' },
];

export function readProgress(): ProgressMap {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const valid: ProgressMap = {};
    for (const { id, steps } of lessons) {
      const entry = saved?.[id];
      if (Number.isInteger(entry?.step) && steps[entry.step] && typeof entry.done === 'boolean')
        valid[id] = entry;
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
  lesson,
  progress,
  setProgress,
  paper,
}: {
  lesson?: Lesson;
  progress: ProgressMap;
  setProgress: React.Dispatch<React.SetStateAction<ProgressMap>>;
  paper: boolean;
}) {
  const [category, setCategory] = useState(all);
  const [highlightedSpread, setHighlightedSpread] = useState<number>(-1);
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [bandProgress, setBandProgress] = useState(0.5);
  const bandRef = useRef<HTMLDivElement>(null);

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

  if (lesson) {
    const current = progress[lesson.id];
    return (
      <LabStage
        key={lesson.id}
        lesson={lesson}
        step={current?.step ?? 0}
        move={(step) =>
          setProgress((prev) => ({
            ...prev,
            [lesson.id]: {
              step,
              done: prev[lesson.id]?.done || step === lesson.steps.length - 1,
            },
          }))
        }
      />
    );
  }

  const totalSpreadSteps = SPREAD_IDS.reduce((sum, item) => {
    const found = lessons.find((l) => l.id === item.id);
    return sum + (found?.steps.length ?? 0);
  }, 0);

  const rulerOffset = (bandProgress - 0.5) * 90;

  return (
    <div className="pm-home">
      {/* 1. HERO: Warm Carbon 3D Dual-Nested Tensor Lattice + Editorial Typography */}
      <section className="act-hero" id="act-hero" aria-label="图解大语言模型 · Graphia AI">
        <div className="act-hero__pin">
          <TensorHeroCanvas paper={paper} />

          <div className="act-hero__title">
            <div className="act-hero__top-row">
              <div className="act-hero__headline-block">
                <span className="act-hero__serial">MONOGRAPH // 07 INTERACTIVE LABS</span>
                <h1 className="act-hero__word">图解大语言模型</h1>
              </div>
              <div className="act-hero__kicker">
                <span className="act-hero__kicker-tag">GRAPHIA AI · MECHANISM STUDIO</span>
                <p>通过可实时调节参数的交互实验，直观拆解 Token 采样、注意力路由、KV 压缩与强化推理。</p>
              </div>
            </div>

            <div className="act-hero__bottom-row">
              <div className="act-hero__telemetry">
                <span>AXIS // TENSOR & ATTENTION</span>
                <span>LATENT // 576—32768 DIM</span>
              </div>
            </div>
          </div>

          <div className="act-hero__bar">
            <div className="pm-action-bar">
              <a href="#act-catalog" className="pm-action-bar__title-btn">
                <span className="pm-action-bar__dot" aria-hidden="true" />
                <span className="pm-action-bar__title">浏览全部 7 门可交互原理解析实验</span>
              </a>
              <div className="pm-action-bar__right">
                <span className="pm-action-bar__metric">
                  DONE <Odometer value={`${String(done).padStart(2, '0')}/${String(lessons.length).padStart(2, '0')}`} />
                </span>
                <a href={`#course/${nextLesson.id}`} className="pm-action-bar__cta">
                  开始实验 →
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CHAPTER TELEMETRY BAND: Signal Vermilion Azimuth Ruler */}
      <div
        ref={bandRef}
        className="chapter-band"
        id="curriculum-band"
        aria-label="核心架构脉络"
      >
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
          <span className="chapter-band__code">SECTION 01</span>
          <h2 className="chapter-band__word">核心架构脉络</h2>
          <span className="chapter-band__sub">CORE MECHANISMS</span>
        </div>
      </div>

      {/* 3. CORE SEQUENCE: Basalt Asymmetric Editorial Spread */}
      <section className="act-spread" aria-label="核心学习路径">
        <div className="act-spread__inner">
          <aside className="act-spread__manifest">
            <span className="act-spread__eyebrow">PATHWAY // 01—04</span>
            <h2 className="act-spread__heading">从生成到架构演进</h2>
            <p className="act-spread__sub">
              沿着自回归采样、注意力分配、MoE 稀疏路由与 MLA 潜向量压缩四条主线，建立现代大模型的结构直觉。
            </p>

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
                      <span className="act-spread__row-marker">{item.marker}</span>
                      <span className="act-spread__row-name">{target.title}</span>
                      <span className="act-spread__row-price">
                        {String(target.steps.length).padStart(2, '0')} 步
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>

            <div className="act-spread__total-row">
              <span className="act-spread__total-label">CORE LAB STEPS</span>
              <span className="act-spread__total-value">
                <Odometer value={String(totalSpreadSteps).padStart(2, '0')} /> STEPS
              </span>
            </div>

            <a href={`#course/${nextLesson.id}`} className="pm-btn-primary act-spread__cta">
              <span>{done > 0 ? `继续：${nextLesson.title}` : '从第一课开始'}</span>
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
                    <span className="spread-card__marker">FIG.{item.marker} // {target.category}</span>
                    <span className="spread-card__price">
                      {progress[target.id]?.done ? '已完成 ✓' : `${target.steps.length} 个步骤`}
                    </span>
                  </div>
                  <div className="spread-card__media" style={{ aspectRatio: item.aspect }}>
                    <ViewfinderBrackets variant="subtle" />
                    <CourseArt index={lessonIdx} />
                  </div>
                  <div className="spread-card__caption">
                    <strong>{target.title}</strong>
                    <span>{target.summary}</span>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. HARMONIC PHASE-INTERFERENCE INTERLUDE */}
      <HarmonicInterlude paper={paper} />

      {/* 5. ALL MODULES: Flush 1px Hairline Catalog Matrix */}
      <section className="act-catalog" id="act-catalog" aria-label="全部交互课程">
        <div className="act-catalog__header">
          <div>
            <span className="act-catalog__eyebrow">SECTION 02 // ALL MODULES</span>
            <h2 className="act-catalog__heading">全部交互实验</h2>
          </div>

          <div className="catalog-tools">
            <div role="group" aria-label="筛选课程" className="categories">
              {categories.map((c) => {
                const count =
                  c === all ? lessons.length : lessons.filter((l) => l.category === c).length;
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={category === c}
                    onClick={() => setCategory(c)}
                  >
                    <span>{c}</span>
                    <small>{String(count).padStart(2, '0')}</small>
                  </button>
                );
              })}
            </div>
            <div className="progress-meter">
              <span>进度</span>
              <b>
                <Odometer value={String(done).padStart(2, '0')} /> / {String(lessons.length).padStart(2, '0')}
              </b>
            </div>
          </div>
        </div>

        <div className="act-catalog__grid">
          {lessons.map((l, i) => {
            if (category !== all && category !== l.category) return null;
            const state = progress[l.id];
            const isHover = hoveredCard === l.id;
            const statusText = state?.done
              ? '已完成'
              : state?.step
                ? `第 ${state.step + 1}/${l.steps.length} 步`
                : `${String(l.steps.length).padStart(2, '0')} STEPS`;

            return (
              <a
                className="catalog-card"
                key={l.id}
                href={`#course/${l.id}`}
                onMouseEnter={() => setHoveredCard(l.id)}
                onMouseLeave={() => setHoveredCard(null)}
              >
                <div className="catalog-card__media">
                  <CourseArt index={i} />
                  <div className="catalog-card__overlay-meta">
                    <span>{String(i + 1).padStart(2, '0')} · {l.category}</span>
                    {state?.done && (
                      <span className="catalog-card__done-pill">
                        <Check size={11} /> DONE
                      </span>
                    )}
                  </div>
                  <PerimeterTraceCanvas active={isHover} />
                </div>

                <div className="catalog-card__copy">
                  <h3>{l.title}</h3>
                  <p>{l.summary}</p>
                </div>

                <div className="catalog-card__bar">
                  <span className="catalog-card__title">
                    {state?.done ? '回顾实验' : state?.step ? '继续实验' : '进入实验'}
                  </span>
                  <div className="catalog-card__action-slot">
                    <span className="catalog-card__price">{statusText}</span>
                    <span className="catalog-card__quick-add" aria-hidden="true">
                      LAUNCH →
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
          <span className="pm-footer__brand">GRAPHIA AI // MECHANISM LAB</span>
        </div>
        <div className="pm-footer__right">
          <span className="pm-footer__meta">
            {String(lessons.length).padStart(2, '0')} INTERACTIVE MODULES
          </span>
          <button
            type="button"
            className="pm-footer__top-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <span>TOP</span>
            <ArrowUp size={12} />
          </button>
        </div>
      </footer>
    </div>
  );
}

// The current segment owns its clock: changing step or resetting unmounts it.
function PlaybackFill({
  playing,
  speed,
  duration,
  onFinish,
}: {
  playing: boolean;
  speed: number;
  duration: number;
  onFinish: () => void;
}) {
  const elapsed = useRef(0);
  const [fraction, setFraction] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const start = performance.now();
    const offset = elapsed.current;
    const timer = window.setInterval(() => {
      elapsed.current = offset + (performance.now() - start) * speed;
      if (elapsed.current >= duration) {
        window.clearInterval(timer);
        onFinish();
      } else {
        setFraction(elapsed.current / duration);
      }
    }, 40);
    return () => window.clearInterval(timer);
  }, [playing, speed, duration, onFinish]);

  return <span className="step-fill" style={{ transform: 'scaleX(' + fraction + ')' }} />;
}

/**
 * Full-Viewport 60/40 Interactive Lab Stage
 */
function LabStage({
  lesson,
  step,
  move,
}: {
  lesson: Lesson;
  step: number;
  move: (step: number) => void;
}) {
  const [mode, setMode] = useState<'idle' | 'playing' | 'paused'>('idle');
  const playing = mode === 'playing';
  const [startStep, setStartStep] = useState(step);
  const [speed, setSpeed] = useState(1);
  const [reset, setReset] = useState(0);

  const lessonIdx = lessons.indexOf(lesson);
  const last = lesson.steps.length - 1;
  const next = lessons[lessonIdx + 1];

  const jump = (n: number) => {
    setMode('idle');
    move(Math.max(0, Math.min(n, last)));
  };

  const toggle = () => {
    if (mode === 'idle') {
      setStartStep(step === last ? 0 : step);
      if (step === last) {
        setReset((r) => r + 1);
        move(0);
      }
    }
    setMode(playing ? 'paused' : 'playing');
  };

  const advance = () => {
    if (step + 1 === last) setMode('idle');
    move(step + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        (e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]')
      )
        return;
      if (e.key === 'ArrowLeft') jump(step - 1);
      else if (e.key === 'ArrowRight') jump(step + 1);
      else if (e.code === 'Space' && !(e.target as HTMLElement).closest('button,a')) toggle();
      else if (e.key === 'Escape' && !document.body.classList.contains('is-scroll-locked')) {
        location.hash = '#courses';
      } else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const paddedStep = String(step + 1).padStart(2, '0');
  const paddedLast = String(last + 1).padStart(2, '0');
  const moduleCode = `LAB_0${lessonIdx + 1} // ${lesson.id.toUpperCase()}`;

  return (
    <section className="lab-stage" aria-label={lesson.title}>
      <div className="lab-stage__panel">
        {/* LEFT 60%: Interactive Experiment Viewport + Flush Bottom Step Strip */}
        <div className="lab-stage__media">
          <div className="lab-stage__viewport">
            <ViewfinderBrackets variant="accent" />
            <div className="lab-stage__hud-strip">
              <span className="lab-stage__tag">
                <span className={`lab-stage__pulse ${playing ? 'is-live' : ''}`} aria-hidden="true" />
                {playing ? 'AUTOPLAY' : 'INTERACTIVE BENCH'}
              </span>
              <span className="lab-stage__counter">
                STEP <Odometer value={paddedStep} /> / {paddedLast}
              </span>
            </div>

            <div className="stage">
              <Scene advance={jump} key={reset} id={lesson.id} step={step} />
            </div>
          </div>

          {/* Flush Bottom Step Selector Strip */}
          <div
            className="lab-stage__steps"
            role="group"
            aria-label="跳转到课程步骤"
            style={{ '--step-count': lesson.steps.length } as React.CSSProperties}
          >
            {lesson.steps.map(([title], i) => {
              const active = i === step;
              const reached = i <= step;
              return (
                <button
                  key={title}
                  type="button"
                  title={title}
                  aria-label={`步骤 ${i + 1}: ${title}`}
                  aria-current={active ? 'step' : undefined}
                  className={`lab-stage__step-btn ${active ? 'is-active' : ''} ${reached ? 'is-reached' : ''}`}
                  onClick={() => jump(i)}
                >
                  <span className="lab-stage__step-idx">{String(i + 1).padStart(2, '0')}</span>
                  <span className="lab-stage__step-label">{title}</span>
                  {active && mode !== 'idle' && (
                    <PlaybackFill
                      playing={playing}
                      speed={speed}
                      duration={step === startStep ? 1100 : 4000}
                      onFinish={advance}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT 40%: Narrative, Spec Telemetry & Transport Controls */}
        <div className="lab-stage__details">
          <div className="lab-stage__topbar">
            <div className="lab-stage__sku-group">
              <span className="lab-stage__emblem" aria-hidden="true">
                <PivotMark size={15} />
              </span>
              <span className="lab-stage__sku">{moduleCode}</span>
            </div>
            <a href="#courses" className="lab-stage__close">
              <ArrowLeft size={13} />
              <span>返回目录 [ESC]</span>
            </a>
          </div>

          <div className="lab-stage__body">
            <div className="lab-stage__heading-group">
              <span className="lab-stage__category">{lesson.category}</span>
              <h1 className="lab-stage__title">{lesson.title}</h1>
            </div>

            <div className="script" aria-live="polite">
              <div className="script__step-kicker">
                STEP {paddedStep} — {lesson.steps[step][0]}
              </div>
              <h2>{lesson.steps[step][0]}</h2>
              <p>{lesson.steps[step][1]}</p>
            </div>

            {/* 2x2 Telemetry Grid */}
            <div className="lab-stage__spec-grid">
              <div className="lab-stage__spec-cell">
                <span>MODULE</span>
                <strong>{String(lessonIdx + 1).padStart(2, '0')} / {String(lessons.length).padStart(2, '0')}</strong>
              </div>
              <div className="lab-stage__spec-cell">
                <span>CURRENT STEP</span>
                <strong>
                  <Odometer value={paddedStep} /> / {paddedLast}
                </strong>
              </div>
              <div className="lab-stage__spec-cell">
                <span>STATUS</span>
                <strong>{step === last ? '已完成 ✓' : '进行中'}</strong>
              </div>
              <div className="lab-stage__spec-cell">
                <span>PLAYBACK</span>
                <strong>{speed}× 速率</strong>
              </div>
            </div>

            {/* Step Sequence Manifest */}
            <div className="lab-stage__manifest">
              <div className="lab-stage__manifest-head">STEP SEQUENCE</div>
              <ul>
                {lesson.steps.map(([title], i) => (
                  <li key={title}>
                    <button
                      type="button"
                      className={`lab-stage__manifest-row ${i === step ? 'is-current' : ''} ${i < step ? 'is-done' : ''}`}
                      onClick={() => jump(i)}
                    >
                      <span className="lab-stage__manifest-num">{String(i + 1).padStart(2, '0')}</span>
                      <span className="lab-stage__manifest-title">{title}</span>
                      <span className="lab-stage__manifest-state">
                        {i === step ? 'ACTIVE' : i < step ? '✓' : '—'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lab-stage__actions">
            <div className="controls">
              <button
                type="button"
                className="reset"
                title="重置实验"
                aria-label="重置"
                onClick={() => {
                  jump(0);
                  setReset((r) => r + 1);
                }}
              >
                <RotateCcw size={16} />
              </button>
              <button
                type="button"
                disabled={step === 0}
                onClick={() => jump(step - 1)}
                aria-label="上一步"
              >
                <ChevronLeft size={18} />
                <span>上一步</span>
              </button>
              <button
                type="button"
                className="play"
                onClick={toggle}
                aria-label={playing ? '暂停' : step === last ? '重播' : '播放'}
              >
                {playing ? <Pause size={15} /> : <Play size={15} />}
                <span>{playing ? '暂停' : step === last ? '重播' : '播放'}</span>
              </button>
              <button
                type="button"
                disabled={step === last}
                onClick={() => jump(step + 1)}
                aria-label="下一步"
              >
                <span>下一步</span>
                <ChevronRight size={18} />
              </button>
              <select
                value={speed}
                aria-label="播放速度"
                onChange={(e) => setSpeed(+e.target.value)}
              >
                {[0.5, 1, 1.5, 2].map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>
            </div>

            <div className="after">
              <span>SPACE 播放/暂停 · ← → 切换 · ESC 目录</span>
              {step === last && (
                <a href={next ? '#course/' + next.id : '#courses'} className="after__next">
                  <span>{next ? '下一课：' + next.title : '返回课程目录'}</span>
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
