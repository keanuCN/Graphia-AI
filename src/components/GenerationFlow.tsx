import { useMemo, useState } from 'react';
import { Calculation, type Beat } from './Calculation';
import { Select } from './Select';
import { decode, weights } from './decoder';
import { ease, mix, phase, tokenRounds, type Frame } from './motion';
import { GuideGeneration, generationCue, generationGuide } from './GuideGeneration';
import { GuideCanvas } from './GuideCanvas';
import './generation.css';

const colors = ['var(--accent-secondary)', 'var(--accent-tertiary)', 'var(--gen-sky)'];
const ink = 'var(--fg-primary)';
const hair = 'var(--hairline-strong)';
const mid = 'var(--fg-muted)';
const panel = 'var(--bg-panel)';
const center = (i: number, n: number) => 310 + (i - (n - 1) / 2) * Math.min(130, 584 / n);
const lane = (i: number) => 110 + 200 * i;
const feature = (j: number) => 310 + (j - 1) * 92;
const pct = (x: number) => (100 * x).toFixed(1) + '%';
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const f = (x: number) => x.toFixed(2);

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
      <rect
        x="-45"
        y="-18"
        width="90"
        height="36"
        rx="5"
        fill={panel}
        fillOpacity={border}
        stroke={color}
        strokeOpacity={border}
      />
      <text y="6" fontWeight="650" fontSize={word.length >= 8 ? 15 : word.length > 5 ? 17 : 20} fill={color}>
        {word}
      </text>
    </g>
  );
}

// The travelling label follows the same cubic as the wire. No independent CSS clocks.
function Transfer({
  x,
  y,
  toX,
  toY,
  p,
  color,
  label,
}: {
  x: number;
  y: number;
  toX: number;
  toY: number;
  p: number;
  color: string;
  label?: string;
}) {
  const px = mix(x, toX, ease(p));
  const py = mix(y, toY, p * (1.5 - 1.5 * p + p * p));
  const active = p > 0 && p < 1;
  return (
    <g>
      <path
        d={`M${x} ${y} C${x} ${(y + toY) / 2} ${toX} ${(y + toY) / 2} ${toX} ${toY}`}
        fill="none"
        stroke={active ? color : hair}
        strokeWidth={active ? 2 : 1.3}
        strokeDasharray={p === 0 ? '4 6' : undefined}
      />
      {active && (
        <g transform={`translate(${px} ${py})`} fill={color}>
          {label ? (
            <>
              <rect x="-25" y="-12" width="50" height="24" rx="4" fill="var(--bg-ground)" stroke={color} />
              <text fontSize="16" y="5.5">
                {label}
              </text>
            </>
          ) : (
            <>
              <circle r="10" opacity=".18" />
              <circle r="4" />
            </>
          )}
        </g>
      )}
    </g>
  );
}

const thirds = [0, 1, 2];
function newDraws() {
  return Array.from({ length: tokenRounds }, () => Math.random());
}

export function GenerationFlow({
  lang,
  round,
  step,
  progress,
  restart,
  guided,
}: Frame & { round: number; restart: () => void; guided: boolean }) {
  const en = lang === 'en';
  const [guess, setGuess] = useState<number>();
  const [example, select] = useState(0);
  const [focus, setFocus] = useState(0);
  const [temps, setTemps] = useState(() => Array<number>(tokenRounds).fill(1));
  const [draws, setDraws] = useState(newDraws);
  const state = useMemo(
    () => decode(lang, example, round, temps, draws),
    [lang, example, round, temps, draws],
  );
  if (guided) {
    const cue = round === 0 ? generationGuide[lang].steps[step] : generationCue(lang, round, step);
    return (
      <GuideCanvas interactive={round === 0 && step === 0} label={cue[progress < .5 ? 1 : 2]}>
        <GuideGeneration guess={guess} onGuess={setGuess} state={state} lang={lang} round={round} step={step} progress={progress} />
      </GuideCanvas>
    );
  }
  const { tokens, words, embeddings, hidden, logits, probabilities, pointer, choice, promptSize } = state;
  const t = step + progress;
  const temp = temps[round];
  const last = round === tokenRounds - 1;
  const split = round === 0 ? ease(phase(t, 0, 0.24)) : 1;
  const entry = round === 0 ? 1 : ease(phase(t, 0, 0.15));
  const flight = ease(phase(t, 4.12, 4.8));
  const returning = last ? 0 : ease(phase(t, 4.8, 5));
  const deck = entry * (1 - returning);
  const tokenX = (i: number) => mix(center(i, tokens.length + 1), center(i, tokens.length + 2), returning);
  const cell = Math.min(39, (tokenX(1) - tokenX(0) - 6) / 3);
  const packedWidths = tokens.map((w) => (en ? (w.length + 1) * 12 : w.length * 20));
  const join = en ? ' ' : '';
  const phrase = tokens.join(join);
  const nextWord = words[choice];

  // A value is posted to the accumulator only when its packet lands.
  const average = thirds.map((j) => phase(t, 0.46 + 0.17 * j, 0.62 + 0.17 * j));
  const travel = thirds.map((j) => phase(t, 1 + j / 3, 1 + (j + 0.6) / 3));
  const posting = thirds.map((j) => ease(phase(t, 1 + (j + 0.6) / 3, 1 + (j + 0.93) / 3)));
  const products = weights.map((row) => row.map((w, j) => w * hidden[j]));
  const column = step < 1 ? 0 : step === 1 ? Math.min(2, Math.floor(progress * 3 + 1e-9)) : 2;
  const meanCol = average.findIndex((a) => a < 1);
  const d = meanCol < 0 ? 2 : meanCol;
  const values = embeddings.map((row) => row[d]);
  const max = Math.max(...logits);
  const scales = logits.map((z) => Math.exp((z - max) / temp));
  const total = sum(scales);
  const spread = ease(phase(t, 2.12, 2.36));
  const divide = ease(phase(t, 2.48, 2.76));
  const ruler = ease(phase(t, 2.76, 3));
  const start = (i: number) => sum(probabilities.slice(0, i));
  const sweep = ease(phase(t, 3.19, 3.77));
  const marker = pointer * sweep;
  const hit = marker < start(1) ? 0 : marker < start(2) ? 1 : 2;
  const confirmation = ease(phase(t, 3.77, 3.96));
  const selected = t >= 3.77;
  const span = (i: number) => pct(start(i)) + ' – ' + pct(start(i + 1));
  const focusWord = words[focus];
  const runTotal = (j: number) => sum(products[focus].slice(0, j + 1));
  const sentence = phrase + join + nextWord;

  const walkthrough: Beat[][] = [
    [
      {
        at: 0,
        title: en ? 'Split' : '切开句子',
        formula: phrase,
        result: tokens.length + (en ? ' tokens' : ' 个词元'),
        note: en
          ? 'Leave a blank at the end. We will predict just one token to fill it.'
          : '句尾空了一格。模型一次只填一格，猜猜接下来会是哪个词？',
      },
      {
        at: 0.23,
        title: en ? 'Look up' : '查向量',
        formula: tokens[0],
        result: embeddings[0].join(' · '),
        note: en
          ? 'Each token has three numbers in this toy model. Follow one color at a time.'
          : '查表把每个词元换成三个数。相同颜色表示同一列，先看最左边一列。',
      },
      {
        at: 0.46,
        title: en ? 'Average' : '按列平均',
        formula: f(sum(values)) + ' ÷ ' + tokens.length,
        result: f(hidden[d]),
        note: en
          ? 'Column ' + (d + 1) + ': add the matching numbers and divide by the token count to get h.'
          : '第 ' + (d + 1) + ' 列的数加起来是 ' + f(sum(values)) + '，除以词元数，填入上下文向量 h。',
      },
    ],
    thirds.map((j) => ({
      at: j / 3,
      title: en
        ? ['First product', 'Add second', 'Finish sum'][j]
        : ['第一个乘积', '加第二项', '合成分数'][j],
      formula: (j ? f(runTotal(j - 1)) + ' + ' : '') + f(hidden[j]) + ' × ' + weights[focus][j].toFixed(1),
      result: f(runTotal(j)),
      note: en
        ? j === 0
          ? 'Follow “' + focusWord + '”. Multiply the first number in h by its matching weight.'
          : j === 1
            ? 'Add the new product to the subtotal. Tap any candidate to follow its calculation.'
            : 'All three products give “' +
              focusWord +
              '” a score of ' +
              f(logits[focus]) +
              '. It is not a probability yet.'
        : j === 0
          ? '跟算「' + focusWord + '」：把 h 的第一项和第一列的权重相乘。'
          : j === 1
            ? '把绿色乘积加到刚才的小计。点其他候选词也能单独跟算。'
            : '三个乘积相加，「' + focusWord + '」得到 ' + f(logits[focus]) + ' 分。分数还不是概率。',
    })),
    [
      {
        at: 0,
        title: en ? 'Scale' : '转为权重',
        formula: 'exp((' + f(logits[focus]) + '−' + f(max) + ')/' + temp.toFixed(1) + ')',
        result: scales[focus].toFixed(3),
        note: en
          ? 'Subtract the largest score, divide by temperature, then exponentiate. The top weight is 1.'
          : '各分数减去最高分，除以温度，再取指数。最高分对应的权重是 1。',
      },
      {
        at: 0.36,
        title: en ? 'Add weights' : '合计权重',
        formula: scales.map((v) => v.toFixed(3)).join(' + '),
        result: total.toFixed(3),
        note: en
          ? 'All three weights share this total. It is the denominator for every candidate.'
          : '把三个权重加起来。下一步每个词都要除以这个总数。',
      },
      {
        at: 0.62,
        title: en ? 'Share' : '算占比',
        formula: scales[focus].toFixed(3) + ' ÷ ' + total.toFixed(3),
        result: pct(probabilities[focus]),
        note: en
          ? 'The share for “' + focusWord + '” becomes its strip of the ruler. All strips total 100%.'
          : '「' + focusWord + '」分到 ' + pct(probabilities[focus]) + '。把三段首尾拼起来，刚好占满 100%。',
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Intervals' : '划区间',
        formula: probabilities.map(pct).join(' + '),
        result: '100%',
        note: en
          ? 'A larger share gets a wider strip. Even the smallest strip can win.'
          : '每段的宽度就是这个词被抽中的概率。区间再短，也有机会被抽中。',
      },
      {
        at: 0.19,
        title: en ? 'Draw' : '移动指针',
        formula: en ? 'Random draw' : '本轮随机数',
        result: pct(pointer),
        note: en
          ? 'The pointer moves to the draw. It passes over candidates without selecting them yet.'
          : '指针正在移向随机数对应的位置。途经的区间不算，停下来的位置才算。',
      },
      {
        at: 0.77,
        title: en ? 'Select' : '读出结果',
        formula: span(choice),
        result: nextWord,
        note: en
          ? 'The draw lands in this range. Draw again without changing the probabilities.'
          : '随机数落在「' + nextWord + '」的区间。点「再抽一次」，概率不变，结果可能不同。',
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Copy' : '取出词元',
        formula: en ? 'Selected' : '本轮选中',
        result: nextWord,
        note: en
          ? 'Only the sampled token returns to the input. Leave the other two candidates behind.'
          : '只把抽中的「' + nextWord + '」带回输入，另外两个候选留在原处。',
      },
      {
        at: 0.31,
        title: en ? 'Append' : '接到句尾',
        formula: tokens[tokens.length - 1] + ' + ' + nextWord,
        result: tokens[tokens.length - 1] + join + nextWord,
        note: en
          ? 'Keep the original tokens in order. Put the winner into the blank on the right.'
          : '原来的词元顺序不动，把选中的词元放到右侧空位。',
      },
      {
        at: 0.76,
        title: last ? (en ? 'Finish' : '完成生成') : en ? 'Loop' : '进入下轮',
        formula: tokens.length + ' + 1',
        result: tokens.length + 1 + (en ? ' tokens' : ' 个词元'),
        note: last
          ? en
            ? 'Three tokens added. This demo stops here; real models may emit a stop token.'
            : '已经生成三个新词元，示例在这里结束。真实模型还可以生成结束标记。'
          : en
            ? 'The new token will contribute its own three numbers to the next average.'
            : '下一轮，新词元也会查出三个数，一起参与计算，改变后面的预测。',
      },
    ],
  ];

  const activeCol = step === 1 ? column : d;
  const tip = [
    t < 0.23
      ? en
        ? 'Leave one blank'
        : '给下一个词留个空位'
      : en
        ? 'Match colors down each column'
        : '同色数字是一列',
    en ? 'Tap a word to follow its score' : '点候选词，切换跟算对象',
    en ? 'Weight ÷ total → probability' : '权重 ÷ 总权重 → 概率',
    en ? 'The pointer picks one interval' : '看指针落在哪一段',
    last
      ? en
        ? 'Finish the sentence'
        : '读出完整句子'
      : en
        ? 'One more input token'
        : '多一个词元，再算一次',
  ][step];
  const terms = products[focus];
  const landed = travel[column] === 1;
  const partial = terms
    .slice(0, column + 1)
    .map((v) => v.toFixed(3))
    .join(' + ');
  const liveFormula =
    (column ? f(runTotal(column - 1)) + ' + ' : '') + f(hidden[column]) + ' × ' + weights[focus][column];
  const gathered = scales.slice(0, Math.min(3, 1 + Math.floor(phase(t, 2.36, 2.61) * 3)));
  const precise = (n: number) => n.toFixed(3);
  const scoreText = f(logits[focus]) + ' − ' + f(max);

  const weightText = 'exp((' + scoreText + ') / ' + temp.toFixed(1) + ') ≈ ' + precise(scales[focus]);
  const stageLine = [
    t < 0.46
      ? en
        ? 'Predict the next token'
        : '下一个词是什么？'
      : 'h' +
        ['₁', '₂', '₃'][d] +
        ' = (' +
        values.map((v) => v.toFixed(1)).join(' + ') +
        ') ÷ ' +
        tokens.length +
        ' ≈ ' +
        f(hidden[d]),
    focusWord + ' : ' + (landed ? partial + ' ≈ ' + f(runTotal(column)) : liveFormula + ' = …'),
    t < 2.36
      ? weightText
      : t < 2.62
        ? gathered.map(precise).join(' + ') + ' ≈ ' + precise(sum(gathered))
        : focusWord +
          ' : ' +
          precise(scales[focus]) +
          ' ÷ ' +
          precise(total) +
          ' ≈ ' +
          pct(probabilities[focus]),
    selected
      ? pct(pointer) + ' → ' + nextWord
      : t < 3.19
        ? span(focus) + ' : ' + focusWord
        : (en ? 'Pointer' : '指针') + ' ' + pct(marker),
    flight >= 0.95 ? sentence : phrase + join + ' ＿',
  ][step];

  return (
    <div className="flow-lesson gen-flow">
      <Calculation beats={walkthrough[step]} />
      <div className="flow-tools">
        <Select
          ariaLabel={en ? 'Switch prompt' : '切换提示词'}
          value={example}
          options={[
            { value: 0, label: en ? 'Cats love…' : '小猫喜欢…' },
            { value: 1, label: en ? 'I want to…' : '我想去…' },
          ]}
          onChange={(next) => {
            select(next);
            setGuess(undefined);
            setFocus(0);
            restart();
          }}
        />
        <label className="gen-temp">
          <span>{en ? 'Temperature' : '温度'}</span>
          <input
            type="range"
            className="gen-temp__input"
            aria-label={en ? 'Temperature' : '温度'}
            min={0.2}
            max={2}
            step={0.1}
            value={temp}
            style={{ '--fill': `${((temp - 0.2) / 1.8) * 100}%` } as React.CSSProperties}
            onChange={(e) => setTemps(temps.map((v, i) => (i >= round ? e.target.valueAsNumber : v)))}
          />
          <b className="gen-temp__val">{temp.toFixed(1)}</b>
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
        <strong>{tip}</strong>
      </div>
      <svg
        viewBox="0 0 620 402"
        className="decoder"
        textAnchor="middle"
        fill={ink}
        role="group"
        aria-label={(en ? 'Context: ' : '输入：') + (flight > 0.98 ? sentence : phrase)}
      >
        <g opacity={deck}>
          {tokens.map((word, i) => {
            const x = tokenX(i);
            const load = phase(t, (round ? 0 : 0.2) + i * 0.035, 0.41 + 0.012 * i);
            return (
              <g key={i}>
                <g opacity={split}>
                  <Transfer x={x} y={47} toX={x} toY={72} p={load} color={colors[0]} />
                </g>
                {embeddings[i].map((v, j) => {
                  const px = x + (j - 1) * cell;
                  const active = step === 0 && j === d;
                  return (
                    <g key={j} opacity={load}>
                      <rect
                        x={px - cell / 2 + 1}
                        y={72}
                        width={cell - 2}
                        height={28}
                        rx={3}
                        fill={colors[j]}
                        fillOpacity={active ? 0.3 : 0.09}
                        stroke={colors[j]}
                        strokeOpacity={active ? 1 : 0.4}
                      />
                      <text x={px} y={92} fontSize={Math.min(18, cell * 0.48)} fill={active ? ink : colors[j]}>
                        {v.toFixed(1)}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
          {embeddings.map((row, i) => (
            <g key={i} opacity={phase(t, 0.39, 0.46) * (1 - phase(t, 0.98, 1.05))}>
              {row.map((v, j) => {
                if (j !== d) return null;
                return (
                  <Transfer
                    key={j}
                    x={tokenX(i) + (j - 1) * cell}
                    y={101}
                    toX={feature(j)}
                    toY={148}
                    p={average[j]}
                    color={colors[j]}
                    label={i === 0 ? v.toFixed(1) : undefined}
                  />
                );
              })}
            </g>
          ))}
          <text x="162" y="172" textAnchor="end" fill={mid} fontSize={17}>
            {en ? 'Context h' : '上下文 h'}
          </text>
          {hidden.map((v, j) => {
            const x = feature(j);
            const active = activeCol === j && step <= 1 && t >= 0.45;
            return (
              <g key={j}>
                <rect
                  x={x - 43}
                  y={148}
                  width={86}
                  height={36}
                  rx={5}
                  fill={panel}
                  stroke={active ? colors[j] : hair}
                  strokeWidth={active ? 2 : 1}
                />
                <rect
                  x={x - 42}
                  y={149}
                  width={84 * average[j]}
                  height={34}
                  rx={4}
                  fill={colors[j]}
                  opacity={active ? 0.22 : 0.05}
                />
                <text x={x} y={173} fontSize="21" fill={colors[j]}>
                  {average[j] === 1 ? f(v) : '·'}
                </text>
              </g>
            );
          })}
          {words.map((_, i) => (
            <g
              key={i}
              opacity={
                (step === 0 ? phase(t, 0.72, 1) : 1) *
                (1 - 0.75 * phase(t, 2, 2.35)) *
                (i === focus ? 1 : 0.5)
              }
            >
              <Transfer
                x={feature(column)}
                y={184}
                toX={lane(i) + (column - 1) * 53}
                toY={244}
                p={travel[column]}
                label={i === focus ? f(hidden[column]) : undefined}
                color={colors[column]}
              />
            </g>
          ))}
          {words.map((word, i) => {
            const x = lane(i);
            const chosen = selected && i === choice;
            const inspect = (step === 1 || step === 2) && i === focus;
            const scale = probabilities[i];
            const known = products[i].filter((_, j) => travel[j] === 1);
            const subtotal = sum(known);
            const bar = sum(products[i].map((p, j) => p * posting[j]));
            const length = mix(mix(bar / 4, scales[i], spread), scale, divide);
            const showPercent = t >= 2.73;
            const readout =
              step === 0
                ? en
                  ? 'Candidate ' + (i + 1)
                  : '候选 ' + (i + 1)
                : t < 2.2
                  ? 'z ≈ ' + f(subtotal)
                  : t < 2.5
                    ? 'w ≈ ' + precise(scales[i])
                    : !showPercent
                      ? precise(scales[i]) + ' ÷ ' + precise(total)
                      : pct(scale);
            return (
              <g
                key={i}
                className="gen-choice"
                role="button"
                tabIndex={0}
                aria-pressed={focus === i}
                aria-label={(en ? 'Trace ' : '跟算') + word}
                onClick={() => setFocus(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    setFocus(i);
                  }
                }}
                opacity={selected && !chosen ? 1 - 0.55 * confirmation : 1}
              >
                <rect
                  className="gen-board"
                  x={x - 92}
                  y={244}
                  width={184}
                  height={106}
                  rx={6}
                  fill={panel}
                  stroke={chosen ? colors[i] : inspect ? colors[0] : hair}
                  strokeWidth={chosen || inspect ? 2 : 1}
                />
                <g opacity={phase(t, 0.75, 1)}>
                  {weights[i].map((w, j) => {
                    const active = step === 1 && column === j;
                    const px = x + (j - 1) * 53;
                    return (
                      <g key={j}>
                        <rect
                          x={px - 25}
                          y={250}
                          width={50}
                          height={24}
                          rx={3}
                          fill={colors[j]}
                          opacity={active ? 0.23 : 0.04}
                        />
                        <text x={px} y={268} fontSize="17" fill={active ? ink : colors[j]}>
                          {active ? '×' : ''}
                          {w.toFixed(1)}
                        </text>
                      </g>
                    );
                  })}
                </g>
                <text
                  x={x}
                  y={step === 0 ? mix(290, 297, phase(t, 0.65, 1)) : 297}
                  fontSize="21"
                  fontWeight="650"
                >
                  {word}
                </text>
                <text
                  x={x}
                  y={323}
                  fontSize={step === 0 ? 15 : t >= 2.5 && !showPercent ? 17 : 19}
                  fill={t >= 2 ? colors[i] : step === 0 ? mid : ink}
                >
                  {readout}
                </text>
                <rect x={x - 78} y={334} width={156} height={7} rx={3.5} fill={hair} />
                <rect x={x - 78} y={334} width={156 * length} height={7} rx={3.5} fill={colors[i]} />
              </g>
            );
          })}
          <g opacity={phase(t, 2.68, 2.92)}>
            <rect x={18} y={377} width={584} height={16} rx={2} fill={hair} />
            {probabilities.map((v, i) => (
              <rect
                key={i}
                x={mix(lane(i) - 78, 18 + start(i) * 584, ruler)}
                y={mix(334, 377, ruler)}
                width={mix(156 * v, 584 * v, ruler)}
                height={mix(7, 16, ruler)}
                fill={colors[i]}
                opacity={step >= 3 && i !== hit ? 0.43 : 1}
              />
            ))}
          </g>
          <g opacity={phase(t, 3, 3.13)}>
            <path d={`M${18 + marker * 584} 376l-8 -15h16Z`} fill={ink} />
            <path d={`M${18 + marker * 584} 376v19`} stroke={ink} strokeWidth="2" />
          </g>
        </g>
        {tokens.map((word, i) => {
          const packed = 310 - sum(packedWidths) / 2 + sum(packedWidths.slice(0, i)) + packedWidths[i] / 2;
          return (
            <Token
              key={i}
              x={mix(packed, tokenX(i), split)}
              y={28}
              word={word}
              color={i < promptSize ? ink : colors[1]}
              border={phase(split, 0.76, 1)}
            />
          );
        })}
        <g opacity={entry * (1 - flight)}>
          <g
            transform={`translate(${mix(310 + sum(packedWidths) / 2 + 54, tokenX(tokens.length), split) - tokenX(tokens.length)},0)`}
          >
            <rect
              x={tokenX(tokens.length) - 45}
              y="10"
              width="90"
              height="36"
              rx={5}
              fill={panel}
              stroke={colors[0]}
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <text x={tokenX(tokens.length)} y="35" fill={colors[0]} fontSize="21">
              ?
            </text>
          </g>
        </g>
        {step === 4 && (
          <Token
            x={mix(lane(choice), tokenX(tokens.length), flight) + Math.sin(Math.PI * flight) * 65}
            y={mix(293, 28, flight)}
            word={nextWord}
            color={colors[1]}
            opacity={phase(t, 4, 4.1)}
          />
        )}
      </svg>
      <div className="gen-work">{stageLine}</div>
    </div>
  );
}
