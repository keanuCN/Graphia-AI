import { useState } from 'react';
import { MOE_TOKEN_SAMPLES, computeMoeRouting } from '../utils/aiMath';
import { ease, mix, phase, type Frame } from './motion';
import { Calculation, type Beat } from './Calculation';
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

  const token = samples[lang][sample];
  const lead = selectedIndices[0];
  const cutoff = selectedIndices[topK - 1];
  // Direct exponentials are safe for the small preset logits; the utility uses
  // an equivalent max-shifted softmax. Do not round until rendering the labels.
  const positive = input.logits.map((score) => Math.exp(score / 0.85));
  const denominator = positive.reduce((a, b) => a + b, 0);
  const mass = selectedIndices.reduce((sum, i) => sum + probabilities[i], 0);
  const products = weights.map((w, i) => w * values[i]);
  const routed = selectedIndices.reduce((sum, i) => sum + products[i], 0);
  const name = (i: number) => 'E' + (i + 1);
  const a = name(lead);
  const b = name(cutoff);
  const raw = (i: number) => input.logits[i].toFixed(1);
  const power = (i: number) => positive[i].toFixed(2);
  const sumOf = (indices: number[], sequence: number[]) => indices.reduce((sum, i) => sum + sequence[i], 0);
  const incoming = phase(t, 0, 0.34);
  const collecting = phase(t, 1.33, 1.615);
  const ranking = phase(t, 2.24, 2.67);
  const recount = phase(t, 2.7, 2.956) * topK;
  const normalizing = phase(t, 3, 3.26);
  const merge = phase(t, 3.62, shared ? 3.87 : 3.96);
  const rows = probabilities.map((p, i) => {
    const rank = selectedIndices.indexOf(i);
    const seat = rank < 0 ? 0 : phase(ranking * topK, rank, rank + 1);
    const entry = phase(t, 0.32 + i * 0.044, 0.62 + i * 0.044);
    const exp = phase(t, 1 + i * 0.028, 1.132 + i * 0.028);
    const divided = phase(t, 1.66 + i * 0.027, 1.8 + i * 0.027);
    const product = rank < 0 ? 0 : phase(t, 3.29 + (rank / topK) * 0.23, 3.39 + (rank / topK) * 0.23);
    const route = rank < 0 ? 0 : phase(merge, (0.52 * rank) / topK, 0.48 + (0.52 * (rank + 1)) / topK);
    let focus = entry;
    if (step === 1) {
      if (progress < 0.33) focus = exp;
      else if (progress < 0.66) focus = phase(collecting * 8, i, i + 1);
      else focus = divided;
    } else if (step === 2) {
      if (progress < 0.24) focus = i === lead ? phase(progress, 0, 0.24) : 0;
      else if (progress < 0.7) focus = seat;
      else focus = rank < 0 ? 0 : phase(recount, rank, rank + 1);
    } else if (step === 3) {
      if (rank < 0) focus = 0;
      else if (progress < 0.29) focus = normalizing;
      else focus = progress < 0.62 ? product : route;
    }
    return { i, rank, seat, entry, exp, divided, product, route, p, focus, y: 17 + 34 * i };
  });
  const selectedCount = rows.filter((r) => r.seat === 1).length;
  const collectedCount = Math.floor(collecting * rows.length);
  const subtotal = positive.slice(0, collectedCount).reduce((x, y) => x + y, 0);
  const sharedPath = shared ? phase(t, 3.62, 3.97) : 0;
  const sum =
    sumOf(
      selectedIndices.filter((i) => rows[i].route === 1),
      products,
    ) + (sharedPath === 1 ? sharedValue : 0);
  const finished = merge === 1 && (!shared || sharedPath === 1);

  const beats: Beat[][] = [
    [
      {
        at: 0,
        title: en ? 'Read input' : '读入片段',
        note: en
          ? 'The router reads the same input that the experts will process.'
          : '路由器先读入当前片段，再判断更适合交给哪些专家。',
        formula: token,
        result: en ? 'Router' : '路由器',
      },
      {
        at: 0.32,
        title: en ? 'Score slots' : '分配位置',
        note: en
          ? 'One slot per expert, even when only a few will run.'
          : '每个专家都分到一个打分位置，但不一定会被激活。',
        formula: en ? '1 × 8 experts' : '1 个输入 × 8 位专家',
        result: en ? '8 slots' : '8 个分数',
      },
      {
        at: 0.65,
        title: en ? 'Raw score' : '读原始分',
        note: en
          ? 'These are example scores, not percentages. Try a different input.'
          : '这里预设了八个分数，分数可以是负数。换个片段试试。',
        formula: en ? 'Score of E1' : 'E1 的原始分数',
        result: raw(0),
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Exponentiate' : '转成正数',
        note: en
          ? 'Divide each score by the temperature, then apply exp. Follow ' + a + '.'
          : '以 ' + a + ' 为例，先除以温度 0.85，再取指数，把分数变成正数。',
        formula: 'exp(' + raw(lead) + ' ÷ 0.85)',
        result: power(lead),
      },
      {
        at: 0.33,
        title: en ? 'Add all eight' : '累加八份',
        note: en
          ? 'The scan adds all eight positive numbers. The total is the denominator.'
          : '逐行加起八个正数。这个总量，就是下一步计算占比的分母。',
        formula: en ? 'Sum of 8 terms' : '八个指数值之和',
        result: denominator.toFixed(2),
      },
      {
        at: 0.66,
        title: en ? 'Compute share' : '计算占比',
        note: en
          ? 'Divide ' + a + ' by the total. The eight probabilities add up to 100%.'
          : '用 ' + a + ' 的正数除以总量。八个专家的概率合起来正好是 100%。',
        formula: power(lead) + ' ÷ ' + denominator.toFixed(2),
        result: fmt(probabilities[lead]),
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Find first' : '找第一名',
        note: en
          ? 'Compare the bars. The longest is ' + a + ' and it ranks first.'
          : '看每行下方的概率条。最长的是 ' + a + '，它排在第一位。',
        formula: en ? 'Largest probability' : '最高路由概率',
        result: fmt(probabilities[lead]),
      },
      {
        at: 0.24,
        title: en ? 'Pick top K' : '按排名选择',
        note: en
          ? 'Keep the top ' + topK + '. The last seat goes to ' + b + '.'
          : '按概率从高到低点亮 ' + topK + ' 个专家，最后一个名额给了 ' + b + '。',
        formula: en ? 'Rank ' + topK : '第 ' + topK + ' 名',
        result: b + ' ' + fmt(probabilities[cutoff]),
      },
      {
        at: 0.7,
        title: en ? 'Keep mass' : '算入选总量',
        note: shared
          ? en
            ? 'The shared expert runs separately. It takes no slot or probability mass.'
            : '共享专家单独计算，不占名额，也不计入入选概率的总量。'
          : en
            ? 'Only the selected probabilities count. Their sum is usually below 100%.'
            : '只把入选专家的概率加起来。它们的总和通常还不到 100%。',
        formula: en ? 'Top ' + topK + ' probability' : '前 ' + topK + ' 名的概率之和',
        result: fmt(mass),
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Rescale' : '重新分配',
        note: en
          ? 'Divide ' + a + ' by the retained mass. Selected weights now add to 100%.'
          : '用 ' + a + ' 的原概率除以入选总量。新权重合起来正好是 100%。',
        formula: fmt(probabilities[lead]) + ' ÷ ' + fmt(mass),
        result: fmt(weights[lead]),
      },
      {
        at: 0.29,
        title: en ? 'Weight output' : '乘上输出',
        note: en
          ? 'Multiply the example output of ' + a + ' by its new weight. This is its contribution.'
          : '以 ' + a + ' 为例，用新权重乘上它的示例输出，得到这一项的贡献。',
        formula: fmt(weights[lead]) + ' × ' + values[lead],
        result: products[lead].toFixed(3),
      },
      {
        at: 0.62,
        title: en ? 'Add results' : '汇总贡献',
        note: shared
          ? en
            ? 'Sum all routed contributions, then add the shared output directly.'
            : '先加起路由专家的贡献，最后直接加上共享专家的输出。'
          : en
            ? 'Each arriving contribution is added once. We show one output coordinate.'
            : '金色信号每到达一次，加上一项贡献。这里只演示输出的一个分量。',
        formula: shared
          ? routed.toFixed(3) + ' + ' + sharedValue
          : en
            ? 'Sum of ' + topK + ' terms'
            : topK + ' 项贡献之和',
        result: (routed + (shared ? sharedValue : 0)).toFixed(3),
      },
    ],
  ];
  const labels =
    step === 3
      ? en
        ? ['ID', 'Weight', 'Value', 'W×V']
        : ['专家', '新权重', '输出', '贡献']
      : en
        ? ['ID', 'Score', 'Exp', 'Share']
        : ['专家', '分数', '指数值', '概率'];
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

      <Calculation beats={beats[step]} />
      <div className="routing-map">
        <svg viewBox="0 0 720 272" preserveAspectRatio="none" aria-hidden>
          <Wire x1={72} y1={53} x2={72} y2={114} color={mint} amount={incoming} />
          {rows.map(({ i, entry, seat, y, route, rank }) => (
            <g key={i}>
              <g opacity={1 - 0.8 * phase(t, 2, 2.24)}>
                <Wire x1={137} y1={136} x2={190} y2={y} color={mint} amount={entry} />
              </g>
              {seat > 0 && (
                <Wire
                  x1={137}
                  y1={136}
                  x2={190}
                  y2={y}
                  color={mint}
                  amount={seat}
                  width={2 + 3 * weights[i]}
                />
              )}
              <g opacity={rank < 0 ? 1 - phase(t, 2.7, 3) : 1}>
                <Wire
                  x1={530}
                  y1={y}
                  x2={583}
                  y2={136}
                  color={brass}
                  amount={route}
                  width={2 + 4 * weights[i]}
                />
              </g>
            </g>
          ))}
          {shared && (
            <path
              d="M72 54V64L-4 86V273Q-4 284 88 284H632Q648 284 648 273V160"
              fill="none"
              stroke={brass}
              strokeWidth="2.5"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset={1 - sharedPath}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        <div
          className="routing-node routing-input"
          style={{ transform: 'translate(-50%,-50%) scale(' + mix(0.84, 1, ease(phase(t, 0, 0.2))) + ')' }}
        >
          <small>{en ? 'Input' : '输入'}</small>
          <strong>{token}</strong>
        </div>
        <div
          className="routing-node routing-router"
          style={{ borderColor: incoming === 1 ? mint : 'var(--hairline-strong)' }}
        >
          {en ? 'Router' : '路由器'}
          <small>{step < 2 ? 'T = 0.85' : 'Top ' + topK}</small>
        </div>
        <div className="routing-rows">
          <div className="routing-labels">
            {labels.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
          {rows.map(({ i, p, entry, exp, divided, rank, seat, focus, product, route }) => {
            const w = mix(p, weights[i], ease(normalizing));
            const current = focus > 0 && focus < 1;
            const idle = step === 3 && rank < 0;
            return (
              <div
                className="routing-row"
                key={i}
                data-active={seat === 1}
                data-focus={current}
                style={{ opacity: rank < 0 ? 1 - 0.5 * phase(t, 2.4, 2.7) : 1 }}
              >
                <span>
                  {name(i)} <em>{domains[lang][i]}</em>
                </span>
                {step < 3 ? (
                  <>
                    <span style={{ opacity: 0.15 + 0.85 * ease(entry) }}>{entry > 0 ? raw(i) : '—'}</span>
                    <span style={{ opacity: 0.15 + 0.85 * ease(exp) }}>{exp > 0 ? power(i) : '—'}</span>
                    <b style={{ opacity: 0.15 + 0.85 * ease(divided) }}>{divided > 0 ? fmt(p) : '—'}</b>
                  </>
                ) : idle ? (
                  <span className="routing-idle">{en ? 'Idle' : '未选中'}</span>
                ) : (
                  <>
                    <b>{fmt(w)}</b>
                    <span style={{ opacity: ease(product) }}>{values[i]}</span>
                    <b style={{ color: brass, opacity: ease(product) }}>{products[i].toFixed(3)}</b>
                  </>
                )}
                <i style={{ width: fmt(w * ease(divided)) }} />
                {current && <i className="routing-pulse" style={{ transform: 'scaleX(' + focus + ')' }} />}
                {route === 1 && <i className="routing-done" />}
              </div>
            );
          })}
        </div>
        <div className="routing-node routing-sum" data-finished={finished}>
          <small>{finished ? (en ? 'Output' : '输出') : en ? 'Sum' : '加权和'}</small>
          <strong>{sum === 0 ? 'Σ' : sum.toFixed(3)}</strong>
        </div>
        {shared && (
          <div
            className="routing-node routing-shared"
            style={{ color: sharedPath > 0.8 ? brass : 'var(--fg-muted)' }}
          >
            {en ? 'Shared' : '共享专家'}
            <small>+ {sharedValue}</small>
          </div>
        )}
      </div>
      <div className="routing-formula">
        {step === 0 && (
          <span>
            {token} → {en ? 'Router' : '路由器'} → <b>{rows.filter((r) => r.entry === 1).length} / 8</b>{' '}
            {en ? 'scores' : '个分数'}
          </span>
        )}
        {step === 1 &&
          (progress < 0.33 ? (
            <span>
              {a}　exp({raw(lead)} ÷ 0.85) ≈ <b>{power(lead)}</b>
            </span>
          ) : progress < 0.66 ? (
            <span>
              {en ? 'Running total' : '累计'}　{collectedCount} / 8　→　<b>{subtotal.toFixed(2)}</b>
            </span>
          ) : (
            <span>
              {a}　{power(lead)} ÷ {denominator.toFixed(2)} ≈ <b>{fmt(probabilities[lead])}</b>
            </span>
          ))}
        {step === 2 &&
          (progress < 0.24 ? (
            <span>
              {en ? 'Highest probability' : '最高概率'}　{a}　<b>{fmt(probabilities[lead])}</b>
            </span>
          ) : progress >= 0.7 ? (
            <div className="routing-terms">
              {selectedIndices.map((i, k) => (
                <span key={i} style={{ opacity: k < recount ? 1 : 0.45 }}>
                  {k > 0 ? '+ ' : ''}
                  {fmt(probabilities[i])}
                </span>
              ))}
              <b>→ {fmt(sumOf(selectedIndices.slice(0, Math.floor(recount)), probabilities))}</b>
            </div>
          ) : (
            <div className="routing-terms">
              <span>Top {topK}</span>
              {selectedIndices.map((i, k) => (
                <span key={i} style={{ opacity: 0.45 + 0.55 * rows[i].seat }}>
                  {k ? ' + ' : ''}
                  {k < selectedCount ? name(i) : '…'}
                </span>
              ))}
              <span>
                → <b>{fmt(sumOf(selectedIndices.slice(0, selectedCount), probabilities))}</b>
              </span>
            </div>
          ))}
        {step === 3 &&
          (progress < 0.29 ? (
            <span>
              {a}　{fmt(probabilities[lead])} ÷ {fmt(mass)} ≈ <b>{fmt(weights[lead])}</b>
            </span>
          ) : progress < 0.62 ? (
            <span>
              {a}　{fmt(weights[lead])} × {values[lead]} ≈ <b>{products[lead].toFixed(3)}</b>
            </span>
          ) : (
            <div className="routing-terms">
              {selectedIndices.map((i, k) => (
                <span key={i} style={{ color: rows[i].route === 1 ? brass : 'var(--fg-muted)' }}>
                  {k ? '+ ' : ''}
                  {products[i].toFixed(3)}
                </span>
              ))}
              {shared && (
                <span style={{ color: sharedPath === 1 ? brass : 'var(--fg-muted)' }}>+ {sharedValue}</span>
              )}
              {finished && <b>≈ {sum.toFixed(3)}</b>}
            </div>
          ))}
      </div>
    </div>
  );
}
