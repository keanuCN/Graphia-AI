import { createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw, ArrowRight } from 'lucide-react';
import { phase } from './motion';
import './calculation.css';

export type Beat = {
  /** Start, as a fraction of this chapter. Use the same cuts as the drawing. */
  at: number;
  title: string;
  note: string;
  formula: string;
  result: string;
};

type Playback = {
  outlet: HTMLElement | null;
  progress: number;
  heading: string;
  lang: 'zh' | 'en';
  replay: (from: number, to: number) => void;
};

export const CalculationContext = createContext<Playback | null>(null);

// The scene owns its parameters. Render the working in the nearby reader
// without mirroring or polling that state, even when the playhead is paused.
export function Calculation({ beats }: { beats: Beat[] }) {
  const playback = useContext(CalculationContext);
  if (!playback?.outlet) return null;
  const { progress, heading, lang, replay, outlet } = playback;
  const en = lang === 'en';
  const index = beats.reduce((last, beat, i) => (progress + 1e-9 >= beat.at ? i : last), 0);
  const active = beats[index];
  const local = phase(progress, active.at, beats[index + 1]?.at ?? 1);
  // Hold a blank until the operation has had time to play. Reserving the
  // result width prevents a late layout jump, especially on phones.
  const reveal = phase(local, 0.42, 0.61);
  return createPortal(
    <section className="calc-trace" aria-label={en ? 'Follow the calculation' : '跟着算一遍'}>
      <header>
        <h2>{heading}</h2>
        <button type="button" className="lab-once" onClick={() => replay(0, 1)}>
          <RotateCcw size={14} />
          {en ? 'Replay step' : '重看这步'}
        </button>
      </header>
      <div className="calc-parts" role="group" aria-label={en ? 'Replay one operation' : '点选单个运算回放'}>
        {beats.map((beat, i) => (
          <button
            type="button"
            key={i}
            aria-current={i === index ? 'step' : undefined}
            aria-label={(en ? 'Replay: ' : '单独回放：') + beat.title}
            title={(en ? 'Replay: ' : '单独回放：') + beat.title}
            onClick={() => replay(beat.at, beats[i + 1]?.at ?? 1)}
          >
            <span>{beat.title}</span>
            <i style={{ transform: 'scaleX(' + (i < index ? 1 : i === index ? local : 0) + ')' }} />
          </button>
        ))}
      </div>
      <div className="calc-working">
        <div className="calc-equation">
          <span>{active.formula}</span>
          <div aria-hidden="true">
            <ArrowRight size={21} />
            <i
              style={{
                left: phase(local, 0.08, 0.74) * 100 + '%',
                opacity: Math.sin(Math.PI * phase(local, 0.08, 0.74)),
              }}
            />
          </div>
          <strong>
            <span style={{ opacity: reveal, transform: 'translateY(' + (1 - reveal) * 6 + 'px)' }}>
              {active.result}
            </span>
            <i aria-hidden="true" style={{ opacity: 1 - reveal }}>
              ?
            </i>
          </strong>
        </div>
        <p aria-live="polite">{active.note}</p>
      </div>
    </section>,
    outlet,
  );
}
