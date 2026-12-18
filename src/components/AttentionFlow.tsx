import { useState } from 'react';
import { ATTENTION_PRESETS, computeAttentionMatrix, softmax } from '../utils/aiMath';
import { ease, mix, phase, type Frame } from './motion';
import './AttentionFlow.css';

const attentionDisplayByLang = {
  en: [
    { label: 'Coreference: Cat & Mouse', tokens: ['Cat', 'chased', 'mouse', 'because', 'it', 'starved'] },
    { label: 'Technical: MLA Compression', tokens: ['DeepSeek', 'uses', 'MLA', 'to', 'shrink', 'VRAM'] },
  ],
  zh: [
    { label: '指代消解：猫追老鼠', tokens: ['猫', '追', '老鼠', '因为', '它', '饿了'] },
    { label: '技术语句：低秩压缩显存', tokens: ['模型', '用', '低秩', '大幅', '压缩', '显存'] },
  ],
};

const examples = ATTENTION_PRESETS.map(({ qVectors, kVectors }) => ({
  qVectors,
  kVectors,
  scores: computeAttentionMatrix(qVectors, kVectors).rawScores,
}));

// A single component of V for each token, so the weighted sum fits on screen.
const values = [0.8, 0.2, 0.5, 0.1, 0.6, 0.3];
const lane = (i: number) => 100 * i + 50;

function Signal({
  from,
  to,
  fraction,
  width,
  hue,
}: {
  from: number;
  to: number;
  fraction: number;
  width: number;
  hue: string;
}) {
  // Parametric point and path are the same cubic Bézier, including during rewind.
  const x = mix(from, to, fraction * fraction * (3 - 2 * fraction));
  const y = 60 * fraction * (1.5 - 1.5 * fraction + fraction * fraction);
  const path = `M${from} 0 C${from} 30 ${to} 30 ${to} 60`;
  return (
    <g fill="none">
      <path d={path} stroke="var(--fg-dim)" strokeWidth="1.5" strokeDasharray="4 4" />
      <path
        d={path}
        stroke={hue}
        strokeWidth={width}
        opacity=".8"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - fraction}
      />
      {fraction > 0 && fraction < 1 && (
        <circle cx={x} cy={y} r={4.5 + width * 0.25} fill={hue} stroke="var(--bg-panel)" strokeWidth="2" />
      )}
    </g>
  );
}

export function AttentionFlow({ step, progress, lang }: Frame) {
  const [example, setExample] = useState(0);
  const [query, setQuery] = useState(4);
  const [causal, setCausal] = useState(true);
  const [temperature, setTemperature] = useState(1);
  const { qVectors, kVectors, scores } = examples[example];
  const { tokens, label } = attentionDisplayByLang[lang][example];
  const en = lang === 'en';
  const q = qVectors[query];
  const t = step + progress;
  const count = causal ? query + 1 : tokens.length;
  const visible = scores[query].slice(0, count);
  const weights = softmax(visible, temperature);
  const normalized = ease(phase(t, 2, 3));
  // Anneal the scores together so the six displayed weights always form one distribution.
  const displayedWeights = softmax(
    visible.map((score) => score * normalized),
    temperature,
  );
  const terms = q.map((_, d) => phase(t, 1 + d / q.length, 1 + (d + 1) / q.length));
  const arrivals = weights.map((_, i) => {
    const start = 3 + (0.56 * i) / Math.max(1, count - 1);
    return phase(t, start, start + (count === 1 ? 1 : 0.44));
  });
  const output = weights.reduce((sum, w, i) => sum + w * values[i] * ease(phase(arrivals[i], 0.55, 1)), 0);
  const dim = Math.min(q.length, 1 + Math.floor(progress * q.length));

  return (
    <div className="flow-lesson">
      <div className="flow-tools">
        <select
          aria-label={en ? 'Switch sentence' : '切换语句'}
          value={example}
          onChange={(e) => {
            setExample(+e.target.value);
            setQuery(e.target.value === '0' ? 4 : 2);
          }}
        >
          {attentionDisplayByLang[lang].map((item, i) => (
            <option key={item.label} value={i}>
              {item.label}
            </option>
          ))}
        </select>
        <label>
          <input type="checkbox" checked={causal} onChange={(e) => setCausal(e.target.checked)} />{' '}
          {en ? 'Causal Mask' : '因果遮挡'}
        </label>
        <label>
          {en ? 'Temperature' : '温度'}
          <input
            aria-label={en ? 'Temperature' : '注意力温度'}
            type="range"
            min={0.2}
            max={2}
            step={0.1}
            value={temperature}
            onChange={(e) => setTemperature(+e.target.value)}
          />
          <b>{temperature.toFixed(1)}</b>
        </label>
      </div>
      <div className="af-grid" aria-label={label}>
        <div className="af-lanes">
          {tokens.map((token, i) => (
            <button
              key={i}
              type="button"
              aria-label={token}
              aria-pressed={i === query}
              data-muted={i >= count}
              onClick={() => setQuery(i)}
            >
              <span>{token.replace(/([a-z])([A-Z])/g, '$1\u200b$2')}</span>
            </button>
          ))}
        </div>
        <svg viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden>
          {weights.map((_, i) => (
            <Signal
              key={i}
              from={lane(query)}
              to={lane(i)}
              hue="var(--accent-primary)"
              width={2 + 10 * displayedWeights[i] * normalized}
              fraction={phase(t, (0.25 * i) / count, 0.76 + (0.24 * i) / count)}
            />
          ))}
        </svg>
        <div className="af-lanes">
          {kVectors.map((key, i) => {
            if (i >= count)
              return (
                <div key={i} className="af-masked">
                  {en ? 'Mask' : '遮挡'}
                </div>
              );
            const partial = key.reduce((acc, k, d) => acc + k * q[d] * terms[d], 0) / Math.sqrt(q.length);
            const reveal = ease(phase(t, 0.5 + (0.22 * i) / count, 0.78 + (0.22 * i) / count));
            const strength = step < 2 ? 0 : displayedWeights[i];
            return (
              <div
                key={i}
                className="af-key"
                style={{
                  borderColor: `color-mix(in srgb, var(--accent-tertiary) ${strength * 100}%, var(--hairline-strong))`,
                }}
              >
                <div className="af-dims">
                  {key.map((k, d) => (
                    <span
                      key={d}
                      style={{
                        opacity: 0.18 + 0.82 * reveal,
                        background:
                          step === 1 && dim === d + 1 ? 'var(--accent-primary)' : 'var(--accent-secondary)',
                        height: 4 + 11 * k * reveal,
                      }}
                    />
                  ))}
                  {step === 1 && <i className="af-scan" style={{ left: 100 * progress + '%' }} />}
                </div>
                <b>{step === 0 ? 'K' + (i + 1) : partial.toFixed(2)}</b>
                <div className="af-meter">
                  <i style={{ width: 100 * strength + '%' }} />
                </div>
                <strong>{step < 2 ? '—' : (100 * strength).toFixed(1) + '%'}</strong>
                <small>V {values[i].toFixed(1)}</small>
              </div>
            );
          })}
        </div>
        <svg viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden>
          {weights.map((w, i) => (
            <Signal
              key={i}
              from={lane(i)}
              to={300}
              hue="var(--accent-tertiary)"
              width={2 + 12 * w * values[i]}
              fraction={arrivals[i]}
            />
          ))}
        </svg>
        <div className="af-output">
          {step === 0 && (
            <span>
              Q「{tokens[query]}」 → {count} {en ? 'visible keys' : '个可见位置'}
            </span>
          )}
          {step === 1 && (
            <span>
              Q[{dim}] = {q[dim - 1]}　·　Σ Q × K ÷ √4
            </span>
          )}
          {step === 2 && <span>Softmax　·　T = {temperature.toFixed(1)}　·　Σ = 100%</span>}
          {step === 3 && (
            <span>
              Σ {en ? 'w' : '权重'} × V = <b>{output.toFixed(3)}</b>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
