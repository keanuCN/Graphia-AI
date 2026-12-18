import { useMemo, useState } from 'react';
import { decode, weights } from './decoder';
import { ease, mix, phase, tokenRounds, type Frame } from './motion';
import './generation.css';

const colors = ['var(--accent-secondary)', 'var(--accent-tertiary)', 'var(--accent-primary)'];
const ink = 'var(--fg-primary)';
const hair = 'var(--hairline-strong)';
const mid = 'var(--fg-muted)';
const panel = 'var(--bg-panel)';
const center = (i: number, count: number) => 280 + (i - (count - 1) / 2) * 84;
const lane = (i: number) => 103 + 177 * i;

function Token({
  x,
  y,
  word,
  color,
  opacity = 1,
  border = 1,
}: {
  x: number;
  y: number;
  word: string;
  color: string;
  opacity?: number;
  border?: number;
}) {
  return (
    <g opacity={opacity} transform={`translate(${x} ${y})`}>
      <rect x="-38" y="-16" width="76" height="32" fill={panel} stroke={color} opacity={border} />
      <text y="6" fontWeight="650" fontSize={word.length >= 8 ? 13 : word.length > 5 ? 15 : 18} fill={color}>
        {word}
      </text>
    </g>
  );
}

// Packets move along exactly the same cubic as the wire. Nothing keeps ticking when paused.
function Wire({
  x,
  y,
  toX,
  toY,
  p,
  color,
}: {
  x: number;
  y: number;
  toX: number;
  toY: number;
  p: number;
  color: string;
}) {
  const middle = (y + toY) / 2;
  const px = mix(x, toX, ease(p));
  const py = y * (1 - p) ** 3 + 3 * middle * p * (1 - p) + toY * p ** 3;
  return (
    <g>
      <path
        d={`M${x} ${y} C${x} ${middle} ${toX} ${middle} ${toX} ${toY}`}
        fill="none"
        stroke={p > 0 && p < 1 ? color : hair}
        strokeWidth="1.3"
      />
      {p > 0 && p < 1 && (
        <g fill={color}>
          <circle cx={px} cy={py} r="9" opacity=".2" />
          <circle cx={px} cy={py} r="4" />
        </g>
      )}
    </g>
  );
}

export function GenerationFlow({
  lang,
  round,
  step,
  progress,
  restart,
}: Frame & { round: number; restart: () => void }) {
  const en = lang === 'en';
  const [example, select] = useState(0);
  const [temps, setTemps] = useState(() => Array<number>(tokenRounds).fill(1));
  const [draws, setDraws] = useState(() => Array.from({ length: tokenRounds }, () => Math.random()));
  const state = useMemo(
    () => decode(lang, example, round, temps, draws),
    [lang, example, round, temps, draws],
  );
  const { tokens, words, embeddings, hidden, logits, probabilities, pointer, choice, promptSize } = state;
  const t = step + progress;
  const temp = temps[round];
  // Start with an unbroken prompt and give each word its own slot. In later
  // rounds the previous result already occupies the correct slot.
  const split = round === 0 ? ease(phase(t, 0, 0.34)) : 1;
  const wordWidths = tokens.map((word) => (en ? (word.length + 1) * 11 : word.length * 18));
  const sentenceStart = 280 - wordWidths.reduce((a, b) => a + b, 0) / 2;
  const entering = round === 0 ? 1 : ease(phase(t, 0, 0.18));
  const flight = ease(phase(t, 4.03, 4.86));
  const returning = round < tokenRounds - 1 ? phase(t, 4.78, 5) : 0;
  const tokenX = (i: number) => mix(center(i, tokens.length + 1), center(i, tokens.length + 2), returning);
  const scoreParts = [0, 1, 2].map((i) => ease(phase(t, 1 + i * 0.28, 1.31 + i * 0.28)));
  const scales = logits.map((z) => Math.exp((z - Math.max(...logits)) / temp));
  const den = scales.reduce((a, b) => a + b, 0);
  const normalize = ease(phase(t, 2.45, 3));
  const scan = ease(phase(t, 3, 3.9));
  const marker = pointer * scan;
  const selected = scan === 1;
  const meanExample =
    'h₁ = (' +
    embeddings.map((row) => row[0]).join(' + ') +
    ') / ' +
    tokens.length +
    ' ≈ ' +
    hidden[0].toFixed(2);
  const scoreExample =
    'z(' +
    words[0] +
    ') ≈ ' +
    weights[0]
      .map((weight, j) => hidden[j].toFixed(2) + ' × ' + weight)
      .slice(0, 1 + Math.floor(phase(t, 1, 1.84) * 3))
      .join(' + ');
  const caption = [
    en ? 'Average the token vectors' : '对输入词向量逐维取平均',
    en ? 'Accumulate each dot product' : '逐维相乘，再把乘积累加',
    en ? 'Softmax · normalize the weights' : 'Softmax · 指数权重归一化',
    en ? 'Locate the random draw' : '在概率区间中定位采样点',
    round === tokenRounds - 1
      ? en
        ? 'Append the last token'
        : '把最后一个词元接回原句'
      : en
        ? 'Feed the result back'
        : '把选中的词元送回输入端',
  ][step];
  return (
    <div className="flow-lesson gen-flow">
      <div className="flow-tools">
        <select
          aria-label={en ? 'Switch prompt' : '切换提示词'}
          value={example}
          onChange={(e) => {
            select(+e.target.value);
            restart();
          }}
        >
          <option value={0}>{en ? 'Cats love…' : '小猫喜欢…'}</option>
          <option value={1}>{en ? 'I want to…' : '我想去…'}</option>
        </select>
        <label>
          {en ? 'Temperature' : '温度'}
          <input
            type="range"
            aria-label={en ? 'Temperature' : '温度'}
            min={0.2}
            max={2}
            step={0.1}
            value={temp}
            onChange={(e) => setTemps(temps.map((v, i) => (i >= round ? e.target.valueAsNumber : v)))}
          />
          <b>{temp.toFixed(1)}</b>
        </label>
        <button
          type="button"
          disabled={!selected}
          onClick={() => setDraws(draws.map((v, i) => (i === round ? Math.random() : v)))}
        >
          {en ? 'Sample again' : '再抽一次'}
        </button>
      </div>
      <div className="gen-line">
        <span>
          {en ? 'Token' : '词元'} {round + 1} / {tokenRounds}
        </span>
        <strong>{caption}</strong>
      </div>
      <svg
        viewBox="0 0 560 390"
        className="decoder"
        textAnchor="middle"
        fill={ink}
        role="img"
        aria-label={
          (en ? 'Context: ' : '输入：') +
          tokens.join(en ? ' ' : '') +
          (flight > 0.98 ? (en ? ' ' + words[choice] : words[choice]) : '')
        }
      >
        {tokens.map((word, i) => {
          const x = tokenX(i);
          const packed =
            sentenceStart + wordWidths.slice(0, i).reduce((a, b) => a + b, 0) + wordWidths[i] / 2;
          const p = phase(t, (round === 0 ? 0.3 : 0.08) + i * 0.08, 0.56 + i * 0.08);
          const feed = phase(t, 0.49 + i * 0.055, 0.77 + i * 0.055);
          const color = i < promptSize ? ink : 'var(--accent-tertiary)';
          return (
            <g key={i}>
              <g opacity={round === 0 ? split : i === tokens.length - 1 ? entering : 1}>
                <Wire x={x} y={42} toX={x} toY={74} p={p} color="var(--accent-secondary)" />
                <Wire x={x} y={90} toX={280} toY={132} p={feed} color="var(--accent-tertiary)" />
              </g>
              <g opacity={entering * (1 - returning)}>
                {embeddings[i].map((v, j) => (
                  <g key={j}>
                    <rect
                      x={x - 33 + j * 22}
                      y={69}
                      width={20}
                      height={22}
                      fill="var(--bg-elevated)"
                      stroke={hair}
                    />
                    <rect
                      x={x - 33 + j * 22}
                      y={91 - 22 * v * ease(p)}
                      width={20}
                      height={22 * v * ease(p)}
                      fill={colors[j]}
                      opacity=".4"
                    />
                    <text x={x - 23 + j * 22} y={84} fontSize="13" opacity={ease(p)}>
                      {v.toFixed(1).slice(1)}
                    </text>
                  </g>
                ))}
              </g>
              <Token
                x={mix(packed, x, split)}
                y={26}
                word={word}
                color={color}
                border={phase(split, 0.82, 1)}
              />
            </g>
          );
        })}
        <g opacity={entering * phase(split, 0.82, 1) * (1 - flight)}>
          <rect
            x={tokenX(tokens.length) - 38}
            y="10"
            width="76"
            height="32"
            stroke="var(--accent-secondary)"
            strokeDasharray="4 3"
            fill={panel}
          />
          <text x={tokenX(tokens.length)} y="32" fill="var(--accent-secondary)" fontSize="18">
            ?
          </text>
        </g>
        <g opacity={entering * (1 - returning)}>
          <text x="161" y="155" fontSize="16" fill={mid}>
            h =
          </text>
          {hidden.map((v, j) => {
            const hiddenValue =
              embeddings.reduce(
                (sum, vec, i) => sum + vec[j] * ease(phase(t, 0.61 + i * 0.055, 0.78 + i * 0.055)),
                0,
              ) / tokens.length;
            const active = t >= 1 && t < 2 && scoreParts[j] > 0 && scoreParts[j] < 1;
            return (
              <g key={j}>
                <rect
                  x={181 + j * 67}
                  y="131"
                  width="64"
                  height="36"
                  fill={active ? 'var(--bg-elevated)' : panel}
                  stroke={active ? colors[j] : hair}
                  strokeWidth={active ? 2 : 1}
                />
                <text x={213 + j * 67} y="155" fill={colors[j]} fontSize="17">
                  {t < 0.61 ? '·' : (t >= 1 ? v : hiddenValue).toFixed(2)}
                </text>
              </g>
            );
          })}
          {words.map((word, i) => {
            const x = lane(i);
            const hit = selected && i === choice;
            const z = weights[i].reduce((sum, k, j) => sum + k * hidden[j] * scoreParts[j], 0);
            const expP = ease(phase(t, 2 + i * 0.07, 2.31 + i * 0.07));
            const prob = probabilities[i];
            const amount = mix(scales[i] * expP, prob, normalize);
            return (
              <g key={i}>
                {scoreParts.map((part, j) => (
                  <Wire
                    key={j}
                    x={213 + j * 67}
                    y={167}
                    toX={x + (j - 1) * 42}
                    toY={207}
                    p={part}
                    color={colors[j]}
                  />
                ))}
                <rect
                  x={x - 82}
                  y="207"
                  width="164"
                  height="111"
                  fill={panel}
                  stroke={hit ? colors[i] : hair}
                  strokeWidth={hit ? 2 : 1}
                />
                {weights[i].map((weight, j) => (
                  <text
                    key={j}
                    x={x + (j - 1) * 48}
                    y={227}
                    fontSize="15"
                    fill={scoreParts[j] > 0 ? colors[j] : mid}
                  >
                    {weight.toFixed(1)}
                  </text>
                ))}
                <line x1={x - 72} x2={x + 72} y1={236} y2={236} stroke={hair} />
                <text x={x} y="258" fontSize="17" fontWeight="600">
                  {word}
                </text>
                <text x={x} y="284" fontSize="17" fill={t >= 2 ? colors[i] : ink}>
                  {t < 1
                    ? '—'
                    : expP < 0.5
                      ? 'z = ' + z.toFixed(2)
                      : t < 2.46
                        ? 'w = ' + scales[i].toFixed(2)
                        : t < 2.92
                          ? scales[i].toFixed(2) + ' / ' + den.toFixed(2)
                          : (100 * prob).toFixed(1) + '%'}
                </text>
                <rect x={x - 68} y="296" width="136" height="8" fill="var(--hairline)" />
                <rect
                  x={x - 68}
                  y="296"
                  width={136 * (t < 2 ? z / 4 : mix(z / 4, amount, expP))}
                  height="8"
                  fill={colors[i]}
                />
              </g>
            );
          })}
          <rect x="21" y="342" width="518" height="13" fill="var(--hairline)" />
          {probabilities.map((p, i) => {
            const start = probabilities.slice(0, i).reduce((a, b) => a + b, 0);
            const collapse = ease(phase(t, 2.7, 3.13));
            return (
              <rect
                key={i}
                x={mix(lane(i) - 68, 21 + start * 518, collapse)}
                y={mix(296, 342, collapse)}
                width={mix(136 * p, 518 * p, collapse)}
                height={mix(8, 13, collapse)}
                fill={colors[i]}
                opacity={collapse * (selected && i !== choice ? 0.35 : 1)}
              />
            );
          })}
          <g opacity={phase(t, 3, 3.16)}>
            <path d={`M ${21 + marker * 518} 341 l -7 -12 h 14 z`} fill={ink} />
            <text x={280} y="380" fontSize="16" fill={ink}>
              {selected ? 'u = ' + pointer.toFixed(3) + '  →  ' + words[choice] : 'u = ' + marker.toFixed(3)}
            </text>
          </g>
          <text x="280" y="381" fontSize="16" fill={mid} opacity={1 - phase(t, 2.92, 3)}>
            {step === 0
              ? t > 0.55
                ? meanExample
                : en
                  ? 'Tokens → vectors → mean'
                  : '词元 → 向量 → 均值'
              : step === 1
                ? scoreExample
                : 'wᵢ = exp((zᵢ − max z) / T)    ·    pᵢ = wᵢ / Σ wⱼ'}
          </text>
        </g>
        {t >= 4 && (
          <Token
            x={
              mix(lane(choice), tokenX(tokens.length), flight) +
              Math.sin(Math.PI * flight) * Math.min(80, 520 - lane(choice))
            }
            y={mix(252, 26, flight)}
            word={words[choice]}
            color="var(--accent-tertiary)"
            opacity={phase(t, 4, 4.12)}
          />
        )}
      </svg>
    </div>
  );
}
