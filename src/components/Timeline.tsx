import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play, RotateCcw } from 'lucide-react';
import { Select } from './Select';
import { milestones } from '../data/history';
import type { Lang } from '../data/i18n';
import { HistorySky } from './HistorySky';
import './timeline.css';

const eras = [
  { end: 1956, zh: '思想的起点', en: 'The origins' },
  { end: 1973, zh: '早期探索', en: 'Early experiments' },
  { end: 1997, zh: '从规则到学习', en: 'From rules to learning' },
  { end: 2016, zh: '深度学习的突破', en: 'Deep learning' },
  { end: 2020, zh: '预训练浪潮', en: 'Pretraining' },
  { end: Infinity, zh: '生成式 AI 时代', en: 'Generative AI' },
];
const last = milestones.length - 1;
const duration = 10500;

export function Timeline({ lang, paper }: { lang: Lang; paper: boolean }) {
  const en = lang === 'en';
  const language = en ? 1 : 0;
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<'idle' | 'playing' | 'paused' | 'done'>('idle');
  const [speed, setSpeed] = useState(1);
  const stage = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const elapsed = useRef(0);
  const item = milestones[index];
  const playing = mode === 'playing';
  const finished = mode === 'done';
  const currentEra = eras.find((era) => item.year <= era.end)!;

  const jump = (next: number) => {
    elapsed.current = 0;
    if (fill.current) fill.current.style.transform = 'scaleX(0)';
    setMode('idle');
    setIndex(Math.max(0, Math.min(last, next)));
  };
  function toggle() {
    if (finished) jump(0);
    setMode(playing ? 'paused' : 'playing');
  }
  useEffect(() => {
    const track = rail.current;
    const selected = track?.querySelector<HTMLButtonElement>('[aria-current]');
    if (!track || !selected) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const center = (behavior: ScrollBehavior) =>
      track.scrollTo({
        left: selected.offsetLeft + (selected.clientWidth - track.clientWidth) / 2,
        behavior,
      });
    center(reduced ? 'auto' : 'smooth');
    let width = track.clientWidth;
    const resize = new ResizeObserver(() => {
      if (width === track.clientWidth) return;
      width = track.clientWidth;
      center('auto');
    });
    resize.observe(track);
    return () => resize.disconnect();
  }, [index]);

  useEffect(() => {
    if (!playing) return;
    let before = performance.now(),
      frame = 0;
    function tick(now: number) {
      elapsed.current += Math.max(0, Math.min(100, now - before)) * speed;
      before = now;
      if (elapsed.current >= duration) {
        if (index === last) {
          setMode('done');
          if (fill.current) fill.current.style.transform = 'scaleX(1)';
          return;
        }
        elapsed.current = 0;
        setIndex(index + 1);
      }
      if (fill.current) fill.current.style.transform = 'scaleX(' + elapsed.current / duration + ')';
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, index]);
  useEffect(() => {
    const pause = () => {
      if (document.hidden) setMode((m) => (m === 'playing' ? 'paused' : m));
    };
    document.addEventListener('visibilitychange', pause);
    return () => document.removeEventListener('visibilitychange', pause);
  }, []);
  const choose = (i: number) => {
    jump(i);
    stage.current?.scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };
  return (
    <div className="chronicle">
      <div
        className="chronicle__stage"
        ref={stage}
        onKeyDown={(e) => {
          if (e.altKey || e.metaKey || e.ctrlKey || (e.target as Element).closest('.pm-select')) return;
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            const n = Math.max(0, Math.min(last, index + (e.key === 'ArrowLeft' ? -1 : 1)));
            jump(n);
            if (rail.current?.contains(e.target as Node))
              rail.current.querySelectorAll('button')[n].focus({ preventScroll: true });
          }
        }}
      >
        <div className="chronicle__scene">
          <div className="chronicle__scene-art">
            <HistorySky year={item.year} paper={paper} paused={mode === 'paused' || finished} />
          </div>
          <span key={`wm-${item.year}`} className="chronicle__watermark" aria-hidden="true">
            {item.year}
          </span>
          <div className="chronicle__scrim" aria-hidden="true" />
          <article className="chronicle__event" aria-live="polite" aria-atomic="true">
            <div className="chronicle__era">
              <span>{currentEra[lang]}</span>
              <i />
              {index + 1} / {milestones.length}
            </div>
            <div key={item.year} className="chronicle__story">
              <time>{item.year}</time>
              <h2>{item.title[language]}</h2>
              <p>{item.story[language]}</p>
              <p className="chronicle__impact">{item.impact[language]}</p>
              <div className="chronicle__links">
                <a href={item.url} target="_blank" rel="noreferrer">
                  {item.source}
                  <ArrowUpRight size={14} />
                </a>
                <a href={'#glossary/' + item.topic}>
                  {en ? 'Related term' : '相关词条'}
                  <ArrowRight size={14} />
                </a>
              </div>
            </div>
          </article>
        </div>
        <div className="chronicle__controls">
          <button className="chronicle__play" onClick={toggle}>
            {playing ? (
              <Pause size={15} />
            ) : finished ? (
              <RotateCcw size={15} />
            ) : (
              <Play size={15} fill="currentColor" />
            )}
            {playing
              ? en
                ? 'Pause'
                : '暂停'
              : finished
                ? en
                  ? 'Replay'
                  : '重播'
                : mode === 'paused'
                  ? en
                    ? 'Resume'
                    : '继续'
                  : en
                    ? 'Play'
                    : '播放历程'}
          </button>
          <button
            className="chronicle__prev"
            disabled={index === 0}
            aria-label={en ? 'Previous event' : '上一事件'}
            onClick={() => jump(index - 1)}
          >
            <ArrowLeft size={17} />
          </button>
          <button
            className="chronicle__next"
            disabled={index === last}
            aria-label={en ? 'Next event' : '下一事件'}
            onClick={() => jump(index + 1)}
          >
            <ArrowRight size={17} />
          </button>
          <div className="chronicle__clock" aria-hidden="true">
            <span ref={fill} />
          </div>
          <span className="chronicle__span">
            {milestones[0].year} — {milestones[last].year}
          </span>
          <Select
            ariaLabel={en ? 'Playback speed' : '播放速度'}
            value={speed}
            placement="up"
            align="right"
            mono
            options={[0.5, 1, 1.5, 2].map((s) => ({ value: s, label: `${s}×` }))}
            onChange={setSpeed}
          />
        </div>
        <div className="chronicle__years" role="group" aria-label={en ? 'Milestones' : '年代导航'} ref={rail}>
          {milestones.map((m, i) => (
            <button
              key={m.year}
              aria-label={m.year + ' · ' + m.title[language]}
              title={m.title[language]}
              aria-current={index === i ? 'step' : undefined}
              className={i < index ? 'past' : ''}
              onClick={() => jump(i)}
            >
              <i />
              {m.year}
            </button>
          ))}
        </div>
      </div>
      <div className="chronicle__directory">
        <h2>{en ? 'Milestone index' : '里程碑索引'}</h2>
        <a href="#models">
          {en ? 'Compare frontier models' : '探索前沿模型'} <ArrowRight size={15} />
        </a>
      </div>
      <div className="chronicle__index">
        {milestones.map((m, i) => (
          <button key={m.year} onClick={() => choose(i)} aria-pressed={i === index}>
            <time>{m.year}</time>
            <span>{m.title[language]}</span>
            <ArrowUpRight size={14} />
          </button>
        ))}
      </div>
    </div>
  );
}
