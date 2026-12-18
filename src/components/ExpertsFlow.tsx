import { useState } from 'react';
import { MOE_TOKEN_SAMPLES, computeMoeRouting } from '../utils/aiMath';
import { ease, mix, phase, type Frame } from './motion';
import './routingFlow.css';

// A single, illustrative output coordinate for each expert, not model measurements.
const values = [0.9, 0.25, 0.65, 0.35, 0.55, 0.45, 0.7, 0.2];
const sharedValue = 0.15;
const fmt = (n: number) => (100 * n).toFixed(1) + '%';
const mint = 'var(--accent-tertiary)';
const brass = 'var(--accent-secondary)';
const samples = {
  zh: ['异步函数', '求和公式', '桃花潭水', '工具调用'],
  en: MOE_TOKEN_SAMPLES.map(({ token }) => token),
};
const domains = {
  zh: ['代码语法', '符号数学', '逻辑推理', '公式推导', '中文语境', '工具规划', '文学修辞', '结构输出'],
  en: ['Syntax', 'Math', 'Logic', 'Formulas', 'Semantics', 'Tools', 'Rhetoric', 'Structure'],
};

function Wire({
  x1,
  y1,
  x2,
  y2,
  amount,
  color,
  width = 2,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  amount: number;
  color: string;
  width?: number;
}) {
  // Split the cubic at parameter u so moving dots meet their trail even when stretched.
  const path = (u: number) => {
    const x = mix(x1, x2, u);
    return `M${x1} ${y1} C${mix(x1, x, 1 / 3)} ${y1} ${mix(x1, x, 2 / 3)} ${mix(y1, y2, u * u)} ${x} ${mix(y1, y2, ease(u))}`;
  };
  return (
    <g fill="none">
      <path d={path(1)} stroke="var(--hairline-strong)" strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
      <path d={path(amount)} stroke={color} strokeWidth={width} vectorEffect="non-scaling-stroke" />
      {amount > 0 && amount < 1 && (
        <circle
          cx={mix(x1, x2, amount)}
          cy={mix(y1, y2, ease(amount))}
          r="5"
          stroke="var(--bg-ground)"
          fill={color}
        />
      )}
    </g>
  );
}

export function ExpertsFlow({ step, progress, lang }: Frame) {
  const en = lang === 'en';
  const [sample, choose] = useState(0);
  const [topK, setTopK] = useState(2);
  const [shared, setShared] = useState(false);
  const input = MOE_TOKEN_SAMPLES[sample];
  const { probabilities, selectedIndices, weights } = computeMoeRouting(input.logits, topK);
  const t = step + progress;
  const incoming = phase(t, 0, 0.65);
  const normalize = ease(phase(t, 3, 3.27));
  const total = selectedIndices.reduce((sum, i) => sum + probabilities[i], 0);
  const rows = probabilities.map((p, i) => {
    const rank = selectedIndices.indexOf(i);
    const select = rank < 0 ? 0 : phase((t - 2) * topK, rank, rank + 1);
    const score = phase(t, 0.59 + i * 0.123, 1.12 + i * 0.123);
    const route = rank < 0 ? 0 : phase(t, 3.23 + rank * 0.11, 3.89 - (topK - 1 - rank) * 0.11);
    return { i, rank, select, score, route, p, weight: weights[i], y: 17 + 34 * i };
  });
  const sharedDone = shared && t >= 3.91;
  const sum = rows.reduce(
    (v, row) => v + (row.route === 1 ? values[row.i] * row.weight : 0),
    sharedDone ? sharedValue : 0,
  );
  const selectedCount = rows.filter((r) => r.select === 1).length;

  return (
    <div className="flow-lesson routing-flow">
      <div className="flow-tools">
        <select
          value={sample}
          aria-label={en ? 'Input token' : '专家输入'}
          onChange={(e) => choose(+e.target.value)}
        >
          {samples[lang].map((token, i) => (
            <option key={token} value={i}>
              {token}
            </option>
          ))}
        </select>
        <label>
          {en ? 'Top-K' : '激活专家数'}{' '}
          <input
            aria-label={en ? 'Top-K' : '激活专家数'}
            type="range"
            min={1}
            max={4}
            value={topK}
            onChange={(e) => setTopK(e.target.valueAsNumber)}
          />{' '}
          <b>{topK}</b>
        </label>
        <label>
          <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />{' '}
          {en ? 'Shared Expert' : '共享专家'}
        </label>
      </div>
      <div className="routing-map">
        <svg viewBox="0 0 720 272" preserveAspectRatio="none" aria-hidden>
          <Wire x1={72} y1={53} x2={72} y2={114} color={mint} amount={incoming} />
          {rows.map(({ i, score, select, y, route, weight }) => (
            <g key={i}>
              <Wire
                x1={138}
                y1={136}
                x2={228}
                y2={y}
                color={mint}
                amount={phase(score, 0, 0.67) * (1 - phase(t, 2, 2.25))}
              />
              {select > 0 && (
                <Wire x1={138} y1={136} x2={228} y2={y} color={mint} amount={select} width={2 + 3 * weight} />
              )}
              <Wire x1={492} y1={y} x2={582} y2={136} color={brass} amount={route} width={2 + 4 * weight} />
            </g>
          ))}
          {shared && (
            <path
              d="M72 54V64L-4 86V273Q-4 284 88 284H632Q648 284 648 273V165"
              fill="none"
              stroke={brass}
              strokeWidth="2.5"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset={1 - phase(t, 3.18, 3.91)}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        <div
          className="routing-node routing-input"
          style={{ transform: 'translate(-50%,-50%) scale(' + mix(0.84, 1, ease(phase(t, 0, 0.2))) + ')' }}
        >
          <small>{en ? 'INPUT' : '输入'}</small>
          <strong>{samples[lang][sample]}</strong>
        </div>
        <div
          className="routing-node routing-router"
          style={{ borderColor: incoming === 1 ? mint : 'var(--hairline-strong)' }}
        >
          {en ? 'Router' : '路由器'}
          <small>Softmax</small>
        </div>
        <div className="routing-rows">
          {rows.map(({ i, p, score, rank, select, weight }) => {
            const w = mix(p, weight, normalize);
            return (
              <div
                className="routing-row"
                key={i}
                data-active={select === 1}
                style={{ opacity: rank < 0 ? 1 - 0.43 * phase(t, 2, 2.45) : 1 }}
              >
                <span>
                  E{i + 1} <em>{domains[lang][i]}</em>
                </span>
                <b>
                  {score < 0.72
                    ? '—'
                    : rank < 0 && t >= 3.27
                      ? en
                        ? 'Idle'
                        : '未选'
                      : fmt(t >= 3.27 ? weight : p)}
                </b>
                <i style={{ width: fmt(w * ease(phase(score, 0.67, 1))) }} />
              </div>
            );
          })}
        </div>
        <div className="routing-node routing-sum">
          <small>{en ? 'SUM' : '加权和'}</small>
          <strong>{sum === 0 ? 'Σ' : sum.toFixed(3)}</strong>
        </div>
        {shared && (
          <div className="routing-node routing-shared">
            {en ? 'Shared' : '共享专家'}
            <small>+ {sharedValue}</small>
          </div>
        )}
      </div>
      <div className="routing-formula">
        {step === 0 && <span>{en ? 'Token → Router → 8 experts' : '输入片段 → 路由器 → 8 个专家'}</span>}
        {step === 1 && (
          <span>
            {en ? 'Routing probabilities · ' : '已算出路由概率 · '}{' '}
            {rows.filter((row) => row.score >= 0.72).length} / {rows.length}
          </span>
        )}
        {step === 2 && (
          <span>
            {en ? 'Selected' : '已选'} {selectedCount} / {topK} {en ? 'experts' : '个路由专家'}
            {shared && (en ? ' + 1 shared' : '，另加共享专家')}
          </span>
        )}
        {step === 3 &&
          (t < 3.27 ? (
            <span>
              {en ? 'Renormalize: probability ÷ ' : '重新归一化：入选概率 ÷ '}
              {fmt(total)}
            </span>
          ) : (
            <div className="routing-terms">
              {selectedIndices.map((i, k) => (
                <span key={i} style={{ color: rows[i].route === 1 ? brass : 'var(--fg-muted)' }}>
                  {k > 0 ? '+ ' : ''}
                  {fmt(weights[i])} × {values[i]}
                </span>
              ))}
              {shared && <span>+ {sharedValue}</span>}
            </div>
          ))}
      </div>
    </div>
  );
}
