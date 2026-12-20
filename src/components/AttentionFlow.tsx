import { useState } from 'react';
import { ATTENTION_PRESETS, computeAttentionMatrix, softmax } from '../utils/aiMath';
import { ease, mix, phase, type Frame } from './motion';
import { Calculation, type Beat } from './Calculation';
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

const gold = 'var(--accent-secondary)';
const mint = 'var(--accent-tertiary)';
const sum = (items: number[]) => items.reduce((a, b) => a + b, 0);
const small = (x: number) => (x > 0 && x < 0.001 ? x.toExponential(0) : x.toFixed(3));
const labelWeight = (w: number) =>
  w < 0.001 ? '<0.1%' : w > 0.999 && w < 1 ? '≈100%' : (100 * w).toFixed(1) + '%';

export function AttentionFlow({ step, progress, lang }: Frame) {
  const [picked, setPicked] = useState<number>();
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
  const max = Math.max(...visible);
  const focus = picked !== undefined && picked < count ? picked : visible.indexOf(max);
  const key = kVectors[focus];
  const word = tokens[focus];

  // The four column products land in sequence. Only add a complete product to
  // the running total: partial multiplication is not a dot product.
  const products = q.map((v, d) => v * key[d]);
  const pairs = q.map((_, d) => phase(t, 1 + d * 0.16, 1 + (d + 1) * 0.16));
  const column = pairs.findIndex((x) => x < 1);
  const completed = pairs.filter((x) => x === 1).length;
  const scale = ease(phase(t, 1.64, 1.9));
  // Subtracting the largest score is the stable form used in softmax.
  const units = visible.map((s) => Math.exp((s - max) / temperature));
  const denominator = sum(units);
  const collect = (start: number, end: number) =>
    visible.map((_, i) =>
      phase(t, start + ((end - start) * i) / count, start + ((end - start) * (i + 1)) / count),
    );
  const gathering = collect(2.32, 2.64);
  const weightReveal = ease(phase(t, 2.64, 2.94));
  const contributions = weights.map((w, i) => w * values[i]);
  const arrivals = collect(3.3, 3.84);
  const arrived = (items: number[], flights: number[]) => sum(items.filter((_, i) => flights[i] >= 1));
  const output = arrived(contributions, arrivals);
  const total = sum(contributions);
  const scaled = (visible[focus] - max) / temperature;
  const p = labelWeight(weights[focus]);
  const proportion = weights[focus] < 0.001 ? small(weights[focus]) : (100 * weights[focus]).toFixed(2) + '%';
  const probe = 'Q[' + tokens[query] + ']';
  const product = (d: number) => q[d].toFixed(1) + ' × ' + key[d].toFixed(1);
  const beats: Beat[][] = [
    [
      {
        at: 0,
        title: en ? 'Query' : '选观察点',
        note: en
          ? 'Click a word. Its query Q describes what it looks for.'
          : '点一个词，从它的位置往外看。查询 Q 表示它想找什么。',
        formula: tokens[query] + ' → Q',
        result: en ? '4 values' : '4 个数',
      },
      {
        at: 0.3,
        title: en ? 'Visibility' : '划定范围',
        note: causal
          ? en
            ? 'Masking hides later words. The query can still see itself.'
            : '遮挡打开了。蓝线只能连到自己和前面的词，不能偷看后文。'
          : en
            ? 'With masking off, every position is visible.'
            : '遮挡已关，蓝线可以连向所有位置，包括后面的词。',
        formula: tokens.length + ' − ' + (tokens.length - count),
        result: en ? count + ' visible' : count + ' 个可见',
      },
      {
        at: 0.63,
        title: en ? 'Keys' : '读取键',
        note: en
          ? 'Each visible word offers a key K. Select a column to follow it.'
          : '每个可见词提供一组数，叫键 K。点任意一列，跟着它往下算。',
        formula: word + ' → K' + (focus + 1),
        result: en ? '4 values' : '4 个数',
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Multiply' : '对应相乘',
        note: en
          ? 'Follow ' + word + '. Multiply the first two Q and K pairs, one at a time.'
          : '看「' + word + '」这一列。把 Q 和 K 里同一位置的两个数相乘，先算前两对。',
        formula: product(0),
        result: products[0].toFixed(2),
      },
      {
        at: 0.32,
        title: en ? 'Add up' : '累加乘积',
        note: en
          ? 'Add the last two products to the first two. This sum is the dot product.'
          : '再算后两对。把四个乘积加起来，这个总和就是点积。',
        formula: sum(products.slice(0, 2)).toFixed(2) + ' + ' + sum(products.slice(2)).toFixed(2),
        result: sum(products).toFixed(2),
      },
      {
        at: 0.64,
        title: en ? 'Scale' : '缩放分数',
        note: en
          ? 'Divide all dot products by √4 to keep their scale manageable.'
          : '四维向量的点积除以 √4，也就是 2，得到每个词的匹配分数。',
        formula: sum(products).toFixed(2) + ' ÷ 2',
        result: visible[focus].toFixed(3),
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Exponent' : '转为正数',
        note: en
          ? 'Subtract the top score, divide by temperature, then exponentiate. The largest unit is 1.'
          : '各分数先减最高分，再除以温度，最后取指数。最高分变成 1。',
        formula: 'exp(' + scaled.toFixed(2) + ')',
        result: small(units[focus]),
      },
      {
        at: 0.32,
        title: en ? 'Sum' : '算总量',
        note: en
          ? 'Collect only visible units. Masked words contribute nothing.'
          : '沿着金线，逐个加起可见词的指数值。被遮住的词不参与。',
        formula: en ? 'Sum of ' + count + ' units' : count + ' 个指数值相加',
        result: denominator.toFixed(3),
      },
      {
        at: 0.64,
        title: en ? 'Shares' : '分配占比',
        note: en
          ? 'Divide each unit by the total. All shares together equal 100%.'
          : '各自除以总量，得到注意力权重。所有权重合计为 100%。',
        formula: small(units[focus]) + ' ÷ ' + denominator.toFixed(3),
        result: proportion,
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Weight V' : '乘上权重',
        note: en
          ? 'Each V carries information. Multiply one component by its share.'
          : 'V 代表要传递的信息。取出其中一个数，乘上这个词分到的权重。',
        formula: proportion + ' × ' + values[focus],
        result: small(contributions[focus]),
      },
      {
        at: 0.3,
        title: en ? 'Collect' : '逐项汇入',
        note: en
          ? 'Each green pulse adds one weighted value to the running total.'
          : '每条绿线送来一份贡献。光点到达后，这份贡献才加进总和。',
        formula: en ? 'Sum of ' + count + ' terms' : count + ' 份贡献相加',
        result: total.toFixed(3),
      },
      {
        at: 0.84,
        title: en ? 'Output' : '读出结果',
        note: en
          ? 'This is one output component. Other components use the same weights.'
          : '这只是输出向量的一个数。对 V 的其余列用同一组权重重复即可。',
        formula: 'Σ w × V',
        result: total.toFixed(3),
      },
    ],
  ];

  return (
    <div className="flow-lesson">
      <Calculation beats={beats[step]} />
      <div className="flow-tools">
        <select
          aria-label={en ? 'Switch sentence' : '切换语句'}
          value={example}
          onChange={(e) => {
            setExample(+e.target.value);
            setPicked(undefined);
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
          <input
            type="checkbox"
            checked={causal}
            onChange={(e) => {
              setCausal(e.target.checked);
              setPicked(undefined);
            }}
          />{' '}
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
        <div className="af-query">
          <b>{probe}</b>
          {q.map((v, i) => (
            <span
              key={i}
              data-active={step === 1 && column === i}
              style={{ opacity: 0.18 + 0.82 * phase(t, i * 0.065, i * 0.065 + 0.1) }}
            >
              {v.toFixed(1)}
            </span>
          ))}
          <small>
            {en ? 'Visible' : '可见'} {count}/{tokens.length}
          </small>
        </div>
        <div className="af-lanes">
          {tokens.map((token, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === query}
              data-muted={i >= count}
              onClick={() => {
                setQuery(i);
                setPicked(undefined);
              }}
            >
              {token.replace(/([a-z])([A-Z])/g, '$1\u200b$2')}
            </button>
          ))}
        </div>
        <svg viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden>
          {weights.map((w, i) => (
            <Signal
              key={i}
              from={lane(query)}
              to={lane(i)}
              hue="var(--accent-primary)"
              width={2 + 12 * w * weightReveal}
              fraction={phase(t, 0.3 + (0.14 * i) / count, 0.59 + (0.14 * i) / count)}
            />
          ))}
        </svg>
        <div className="af-lanes af-keys">
          <div className="af-labels" aria-hidden="true">
            <span>{en ? 'Key' : '键'} K</span>
            <span>{step === 1 && scale < 0.5 ? (en ? 'Sum' : '累加') : en ? 'Score' : '分数'}</span>
            <span />
            <span>{en ? 'Weight' : '权重'}</span>
            <span>{en ? 'Value' : '值'} V</span>
            <span>{step === 3 ? (en ? 'Share' : '贡献') : en ? 'Exp' : '指数'}</span>
          </div>
          {kVectors.map((vector, i) => {
            if (i >= count)
              return (
                <div className="af-masked" key={i}>
                  {en ? 'Mask' : '遮挡'}
                </div>
              );
            const subtotal = sum(vector.slice(0, completed).map((k, d) => k * q[d]));
            const unitReveal = phase(t, 2 + (0.12 * i) / count, 2.19 + (0.12 * i) / count);
            const valueReveal = phase(t, 3 + (0.08 * i) / count, 3.22 + (0.08 * i) / count);
            const nextValue =
              valueReveal > 0 ? small(contributions[i]) : unitReveal > 0 ? small(units[i]) : '';
            const flying = step === 2 ? gathering[i] : arrivals[i];
            return (
              <button
                key={i}
                type="button"
                className="af-key"
                aria-pressed={focus === i}
                aria-label={(en ? 'Inspect key ' : '查看键 ') + tokens[i]}
                onClick={() => setPicked(i)}
              >
                <div className="af-dims">
                  {vector.map((k, d) => {
                    const entry = phase(
                      t,
                      0.58 + (0.13 * i) / count + d * 0.04,
                      0.74 + (0.13 * i) / count + d * 0.04,
                    );
                    return (
                      <span
                        key={d}
                        data-active={step === 1 && column === d}
                        style={{ opacity: 0.14 + 0.86 * entry }}
                      >
                        <i style={{ transform: 'scaleX(' + (entry * k) / 2.1 + ')' }} />
                        {k.toFixed(1)}
                        {step === 1 && column === d && (
                          <em style={{ transform: 'scaleX(' + pairs[d] + ')' }} />
                        )}
                      </span>
                    );
                  })}
                </div>
                <b style={{ opacity: 1 - 0.75 * Math.sin(scale * Math.PI) }}>
                  {step === 0 ? 'K' + (i + 1) : scale < 0.5 ? subtotal.toFixed(2) : visible[i].toFixed(3)}
                </b>
                <div className="af-meter">
                  <i style={{ transform: 'scaleX(' + weights[i] * weightReveal + ')' }} />
                </div>
                <strong style={{ opacity: weightReveal || 0.25 }}>
                  {weightReveal ? labelWeight(weights[i]) : '—'}
                </strong>
                <small>V {values[i].toFixed(1)}</small>
                <span
                  className="af-share"
                  data-active={flying > 0 && flying < 1}
                  style={{ opacity: step === 3 ? valueReveal : unitReveal }}
                >
                  {nextValue || '—'}
                </span>
              </button>
            );
          })}
        </div>
        <svg viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden>
          {weights.map((w, i) => (
            <g key={i} opacity={step === 2 ? 1 - weightReveal : 1}>
              <Signal
                from={lane(i)}
                to={300}
                hue={step === 2 ? gold : mint}
                width={step === 2 ? 2 : 2 + 10 * w * values[i]}
                fraction={step === 2 ? gathering[i] : arrivals[i]}
              />
            </g>
          ))}
        </svg>
        <div className="af-output">
          <div className="af-equation">
            <span>
              {probe} → K[{word}]
            </span>
            {step === 0 && (
              <b>
                K{focus + 1} = [{key.map((k) => k.toFixed(1)).join(', ')}]
              </b>
            )}
            {step === 1 && (
              <b>
                {scale > 0
                  ? sum(products).toFixed(2) + ' ÷ 2 = ' + visible[focus].toFixed(3)
                  : 'Σ = ' + sum(products.slice(0, completed)).toFixed(2)}
              </b>
            )}
            {step === 2 && (
              <b>
                {weightReveal
                  ? (en ? 'Weight ' : '权重 ') + p
                  : 'Σ = ' + arrived(units, gathering).toFixed(3)}
              </b>
            )}
            {step === 3 && (
              <b>
                {en ? 'Output ' : '输出 '}Σ = {output.toFixed(3)}
              </b>
            )}
          </div>
          {step === 1 ? (
            <div className="af-pairs">
              {pairs.map((part, d) => (
                <div key={d} data-active={column === d}>
                  <small>{product(d)}</small>
                  <b style={{ opacity: part, transform: 'translateY(' + 4 * (1 - part) + 'px)' }}>
                    {products[d].toFixed(2)}
                  </b>
                  <i style={{ transform: 'scaleX(' + part + ')' }} />
                </div>
              ))}
            </div>
          ) : (
            <div className="af-sum">
              {step === 0 &&
                (en ? 'Click a K column to follow its numbers' : '点击任一键 K 列，追踪它的计算')}
              {step === 2 &&
                (weightReveal
                  ? small(units[focus]) + ' ÷ ' + denominator.toFixed(3) + ' ≈ ' + proportion
                  : 'exp((' +
                    visible[focus].toFixed(3) +
                    ' − ' +
                    max.toFixed(3) +
                    ') / ' +
                    temperature.toFixed(1) +
                    ') ≈ ' +
                    small(units[focus]))}
              {step === 3 && proportion + ' × ' + values[focus] + ' ≈ ' + small(contributions[focus])}
              {step > 1 && (
                <div className="af-tape">
                  {weights.map((w, i) => {
                    const fraction = step === 2 ? gathering[i] : arrivals[i];
                    return (
                      <i
                        key={i}
                        style={{
                          width: 100 * (step === 2 ? w : contributions[i]) + '%',
                          background: step === 2 ? gold : mint,
                          transform: 'scaleX(' + ease(phase(fraction, 0.7, 1)) + ')',
                          opacity: i === focus ? 1 : 0.5,
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
