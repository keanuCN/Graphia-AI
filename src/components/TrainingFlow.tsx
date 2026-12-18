import { useState } from 'react';
import { softmax } from '../utils/aiMath';
import { ease, mix, phase, type Frame } from './motion';
import './TrainingFlow.css';

const inputScore = -1;
const p = softmax([inputScore, 0])[0];
const loss = -Math.log(p);
const gradient = p - 1;
const pct = (x: number) => (100 * x).toFixed(1) + '%';
const gold = 'var(--accent-secondary)',
  red = 'var(--accent-primary)',
  mint = 'var(--accent-tertiary)';

function Wire({ path, amount, color }: { path: string; amount: number; color: string }) {
  return (
    <g fill="none" strokeWidth="2.5">
      <path d={path} stroke="var(--fg-dim)" strokeDasharray="4 4" />
      <path d={path} pathLength={1} stroke={color} strokeDasharray="1 1" strokeDashoffset={1 - amount} />
      {amount > 0 && amount < 1 && (
        <path
          d={path}
          pathLength={1}
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray=".001 1"
          strokeDashoffset={-amount}
        />
      )}
    </g>
  );
}

export function TrainingFlow({ step, progress, lang }: Frame) {
  const en = lang === 'en';
  const [rate, setRate] = useState(1.5);
  const t = step + progress;
  const split = ease(phase(t, 0, 0.65));
  const initialPass = phase(t, 1, 1.35);
  const reveal = ease(phase(t, 1.23, 2));
  const logProgress = ease(phase(t, 2.25, 3));
  const adjustment = ease(phase(t, 3.56, 4));
  const z = inputScore * reveal - rate * gradient * adjustment;
  const secondPass = phase(t, 4, 4.34);
  const recompute = ease(phase(t, 4.18, 4.76));
  // Re-evaluate the two-class distribution along the update, not a linear tween of probabilities.
  const prob = softmax([mix(inputScore * reveal, z, recompute), 0])[0];
  const evaluatedP =
    step < 4 ? mix(1, p, logProgress) : softmax([mix(inputScore, z, ease(phase(t, 4.38, 5))), 0])[0];
  const currentLoss = -Math.log(evaluatedP);
  const context = en ? 'Spring' : '春天',
    target = en ? 'arrives' : '来了',
    other = en ? 'fades' : '走了';
  const caption = [
    en ? 'Context → next token' : '上下文 → 下一个词元',
    'P(' + target + ') = eᶻ / (eᶻ + 1)',
    '−ln(' + evaluatedP.toFixed(3) + ') = ' + currentLoss.toFixed(3),
    'z ← −1 + ' + rate.toFixed(1) + ' × ' + (-gradient).toFixed(3),
    (en ? 'Loss' : '损失') + '：' + loss.toFixed(3) + ' → ' + currentLoss.toFixed(3),
  ][step];
  return (
    <div className="flow-lesson">
      <div className="flow-tools">
        <label>
          {en ? 'Learning Rate' : '学习率'}
          <input
            type="range"
            min={0.1}
            max={4}
            step={0.1}
            value={rate}
            aria-label={en ? 'Learning Rate' : '学习率'}
            onChange={(e) => setRate(e.target.valueAsNumber)}
          />
          <b>{rate.toFixed(1)}</b>
        </label>
      </div>
      <div className="tf-flow">
        <div className="tf-circuit">
          <svg viewBox="0 0 600 270" preserveAspectRatio="none" aria-hidden>
            <Wire path="M80 44V85" amount={phase(t, 0.58, 1)} color={red} />
            <Wire path="M520 44V85" amount={phase(t, 0.58, 1)} color={gold} />
            <Wire path="M150 141H190" amount={initialPass} color={red} />
            <Wire path="M410 141H450" amount={phase(t, 2, 2.33)} color={gold} />
            <Wire path="M520 197V246H80V197" amount={phase(t, 3, 3.75)} color={mint} />
            {step === 4 && (
              <>
                <Wire path="M150 141H190" amount={secondPass} color={mint} />
                <Wire path="M410 141H450" amount={phase(t, 4.35, 4.7)} color={mint} />
              </>
            )}
          </svg>
          <div className="tf-chip" style={{ left: mix(36.5, (100 * 80) / 600, split) + '%' }}>
            <small>{en ? 'Context' : '上下文'}</small>
            {context}
          </div>
          <div className="tf-chip tf-target" style={{ left: mix(63.5, (100 * 520) / 600, split) + '%' }}>
            <small>{en ? 'Target' : '目标词'}</small>
            {target}
          </div>
          <div className="tf-readout tf-score">
            <small>{en ? 'Score' : '分数'} z</small>
            <b>{z.toFixed(2)}</b>
            <div className="tf-axis">
              <i style={{ left: (100 * (z + 1.25)) / 3.5 + '%' }} />
            </div>
          </div>
          <div className="tf-distribution">
            {[target, other].map((word, i) => {
              const value = i === 0 ? prob : 1 - prob;
              return (
                <div key={i}>
                  <div className="tf-label">
                    <span>{word}</span>
                    <b>{reveal > 0 ? pct(value) : '—'}</b>
                  </div>
                  <div className="tf-meter">
                    <div
                      style={{
                        width: reveal > 0 ? pct(value) : 0,
                        background: i === 1 ? 'var(--fg-secondary)' : recompute > 0 ? mint : gold,
                      }}
                    />
                    {step === 4 && <i style={{ left: pct(i ? 1 - p : p) }} />}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="tf-readout tf-loss">
            <small>{en ? 'Loss' : '损失'} L</small>
            <b>{step >= 2 ? currentLoss.toFixed(3) : '—'}</b>
            <div className="tf-meter">
              <div style={{ width: pct(currentLoss / 1.6), background: red }} />
              {step === 4 && <i style={{ left: pct(loss / 1.6) }} />}
            </div>
          </div>
          <span className="tf-feedback">
            {step >= 3 ? '∂L/∂z = ' + gradient.toFixed(3) : en ? 'Gradient' : '梯度反馈'}
          </span>
        </div>
        <div className="tf-formula">{caption}</div>
      </div>
    </div>
  );
}
