import { useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { transformFood } from '../data/networkLessons';
import { Calculation, type Beat } from './Calculation';
import type { Guide } from './guide';
import { GuideCanvas } from './GuideCanvas';
import { type Frame, ease, mix, phase } from './motion';

export { transformFood };

export const transformerGuide: Guide = {
  zh: {
    question: '换掉开头的动物，下一词会变吗？',
    steps: [
      ['读懂顺序', '读到“爱吃”就停下，下一格还空着。', '每块文字换成一组数，再标上位置。'],
      ['回头找线索', '“爱吃”能看见前面的动物和它自己。', '粗线带来更多线索。这就是注意力。'],
      ['加工再合并', '前馈网络像个加工站，算出一份改动。', '弧线把原信号送来，和改动加在一起。'],
      ['选词接回去', '最后，把两个候选词的分数换成概率。', '这里选概率大的词。换个动物再看。'],
    ],
    quiz: {
      prompt: '预测空格时，“爱吃”可以提前看见答案吗？',
      choices: ['可以偷看', '只能看自己和前文'],
      answer: 1,
      why: '这种生成模型使用因果注意力。它根据已经读到的内容来猜，还没生成的词不能当线索。',
    },
  },
  en: {
    question: 'Does a different animal change the next word?',
    steps: [
      [
        'Read in order',
        'Stop at “love”. The next spot is empty.',
        'Turn each piece into numbers and add its position.',
      ],
      [
        'Gather clues',
        '“Love” can see the animal and itself.',
        'The thicker line carries more weight. This is attention.',
      ],
      [
        'Refine and combine',
        'A feed-forward network works out an adjustment.',
        'The curved path brings the original signal back. Add the two.',
      ],
      [
        'Complete the phrase',
        'Turn the two word scores into probabilities.',
        'Here the likelier word wins. Try the other animal.',
      ],
    ],
    quiz: {
      prompt: 'Can “love” look ahead at the missing word?',
      choices: ['Yes, it can peek', 'No, only itself and earlier words'],
      answer: 1,
      why: 'This decoder uses causal attention. It has to predict the next word using only what it has already read.',
    },
  },
};

const blue = 'var(--guide-blue)';
const mint = 'var(--accent-tertiary)';
const muted = 'var(--fg-muted)';
const line = 'var(--hairline-strong)';
const gold = 'var(--signal-warn)';
const panel = 'var(--bg-elevated)';
const fmt = (v: number) => v.toFixed(3).replace('-', '−');
const pct = (p: number) => (p * 100).toFixed(1) + '%';

function Trail({
  d,
  amount,
  color,
  width = 3,
}: {
  d: string;
  amount: number;
  color: string;
  width?: number;
}) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={line} strokeWidth={width} />
      <path
        d={d}
        stroke={color}
        strokeWidth={width}
        pathLength="1"
        strokeDasharray="1 1"
        strokeDashoffset={1 - amount}
      />
      <path
        d={d}
        stroke={color}
        strokeWidth="12"
        pathLength="1"
        strokeDasharray=".001 1"
        strokeDashoffset={-amount}
        opacity={Math.sin(Math.PI * amount)}
      />
    </g>
  );
}

function State({
  x,
  label,
  value,
  color,
  opacity,
}: {
  x: number;
  label: string;
  value: string;
  color: string;
  opacity: number;
}) {
  return (
    <g transform={`translate(${x} 245)`} opacity={opacity}>
      <rect x="-81" y="-42" width="162" height="84" rx="11" fill={panel} stroke={color} strokeWidth="2" />
      <text y="-9" fontSize="19" fill={muted}>
        {label}
      </text>
      <text y="25" fontSize="27" fill={color} fontWeight="700">
        {value}
      </text>
    </g>
  );
}

export function FoundationTransformer({ lang, step, progress, guided }: Frame & { guided: boolean }) {
  const [subject, select] = useState(0);
  const tr = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  const subjects = [tr('小猫', 'Cats'), tr('小兔', 'Rabbits')];
  const foods = [tr('鱼', 'fish'), tr('草', 'grass')];
  const words = [subjects[subject], tr('爱吃', 'love')];
  const animal = subject === 0 ? 1 : -1;
  const { shares, h, positive, negative, delta, processed, probabilities } = transformFood(animal);
  const chosen = probabilities[0] > probabilities[1] ? 0 : 1;
  const t = step + progress;
  const move = (a: number, b: number) => ease(phase(t, a, b));
  const split = move(0.03, 0.32);
  const vector = move(0.35, 0.65);
  const order = move(0.68, 0.94);
  const gather = move(1, 1.29);
  const weigh = move(1.36, 1.63);
  const collected = move(1.67, 1.96);
  const fan = move(2, 2.3);
  const compute = move(2.33, 2.63);
  const merge = move(2.67, 2.96);
  const clear = move(3, 3.09);
  const score = move(3.09, 3.29);
  const candidates = move(3.24, 3.36);
  const share = move(3.36, 3.61);
  const pick = move(3.68, 3.95);
  const cue = transformerGuide[lang].steps[step][progress < 0.5 ? 1 : 2];
  const beats: Beat[][] = [
    [
      {
        at: 0,
        title: tr('切词', 'Split'),
        formula: words.join(tr('', ' ')),
        result: words.join(' | '),
        note: tr(
          '假设这句提示正好由两个词元组成。空格不作为输入。',
          'Assume this prompt uses exactly two tokens. The blank is not an input.',
        ),
      },
      {
        at: 1 / 3,
        title: tr('查表', 'Look up'),
        formula: words[0],
        result: '[' + animal + ', 0, 0]',
        note: tr(
          '示例中，猫的内容值是 1，兔的是 −1。“爱吃”记为 [0, 0, 1]。',
          'Cats have content 1, rabbits −1. The example vector for “love” is [0, 0, 1].',
        ),
      },
      {
        at: 2 / 3,
        title: tr('加位置', 'Position'),
        formula: tr('首位 + [0,1,0]', 'First + [0,1,0]'),
        result: '[' + animal + ', 1, 0]',
        note: tr(
          '只在第一块的第二列加 1，标明它在前面。',
          'Add one in the first token’s middle column to mark its position.',
        ),
      },
    ],
    [
      {
        at: 0,
        title: tr('匹配', 'Match'),
        formula: '1 × [1, 0]',
        result: '[1, 0]',
        note: tr(
          '取末位第三列作查询，取两块的第二列作键。单维点积就是相乘。',
          'The last query comes from column three. Keys use column two. These scalar dot products are just products.',
        ),
      },
      {
        at: 1 / 3,
        title: tr('分配', 'Weights'),
        formula: 'softmax(1, 0)',
        result: shares.map((x) => Math.round(100 * x) + '%').join(' · '),
        note: tr(
          '注意力给第一块的比重更大。不读取还没有写出的词。',
          'The animal gets a larger share. There is no looking at future words.',
        ),
      },
      {
        at: 2 / 3,
        title: tr('汇合', 'Blend'),
        formula: fmt(shares[0]) + ' × ' + animal + ' + 0',
        result: fmt(h),
        note: tr(
          '用第一列当作值。“爱吃”的内容是 0，混合后再加回这个 0。',
          'Column one supplies the values. “Love” has content zero, so its own value and residual add zero.',
        ),
      },
    ],
    [
      {
        at: 0,
        title: tr('分两路', 'Split'),
        formula: '[h, −h]',
        result: fmt(h) + ' · ' + fmt(-h),
        note: tr(
          '前馈网络用 1 和 −1 两个权重处理同一个数。',
          'Feed the same number to two units with weights 1 and −1.',
        ),
      },
      {
        at: 1 / 3,
        title: tr('算改动', 'Adjust'),
        formula: '(' + fmt(positive) + ' − ' + fmt(negative) + ') ÷ 2',
        result: fmt(delta),
        note: tr(
          '两路先将负数变成零，再取差的一半。',
          'Apply ReLU to both values, then halve the difference.',
        ),
      },
      {
        at: 2 / 3,
        title: tr('加回去', 'Add back'),
        formula: fmt(h) + (delta >= 0 ? ' + ' : ' − ') + fmt(Math.abs(delta)),
        result: fmt(processed),
        note: tr(
          '弧线送来原值，再加上改动，得到新的内容值。',
          'The arc carries the original value. Add the adjustment to it.',
        ),
      },
    ],
    [
      {
        at: 0,
        title: tr('两词打分', 'Score'),
        formula: foods.join(' · '),
        result: fmt(processed) + ' · ' + fmt(-processed),
        note: tr(
          '只演示两个候选。鱼的权重是 1，草的权重是 −1。',
          'For these two example candidates, fish has weight 1 and grass has weight −1.',
        ),
      },
      {
        at: 1 / 3,
        title: tr('算概率', 'Chances'),
        formula: 'softmax',
        result: probabilities.map(pct).join(' · '),
        note: tr('将两个分数转成总和为百分之百的概率。', 'The two probabilities add up to 100%.'),
      },
      {
        at: 2 / 3,
        title: tr('接回句尾', 'Append'),
        formula: pct(probabilities[chosen]),
        result: foods[chosen],
        note: tr(
          '取概率最高的词，接在已有内容之后。下一轮它也会成为输入。',
          'Append the highest-probability token. It becomes part of the next input.',
        ),
      },
    ],
  ];
  const positions = [113, 304];
  const rowY = mix(140, 54, split);
  return (
    <>
      <div className="foundation-tools" role="group" aria-label={tr('切换开头', 'Switch animal')}>
        {subjects.map((s, i) => (
          <button type="button" key={s} aria-pressed={subject === i} onClick={() => select(i)}>
            {s}
          </button>
        ))}
      </div>
      {!guided && <Calculation beats={beats[step]} />}
      <GuideCanvas label={words.join(tr('', ' ')) + ' · ' + cue}>
        {words.map((word, i) => {
          const x = positions[i];
          const color = i ? mint : blue;
          const cells = i ? [0, 0, 1] : [animal, 1, 0];
          return (
            <g key={i} transform={`translate(${x} ${rowY})`}>
              <rect
                x="-81"
                y="-30"
                width="162"
                height="60"
                rx="10"
                fill={panel}
                stroke={color}
                strokeWidth="2"
              />
              <text y="10" fontSize="29" fontWeight="650">
                {word}
              </text>
              <g opacity={vector} transform={`translate(0 ${mix(25, 60, vector)})`}>
                {cells.map((value, j) => (
                  <g key={j} transform={`translate(${(j - 1) * 48} 0)`}>
                    <rect
                      x="-21"
                      y="-17"
                      width="42"
                      height="34"
                      rx="5"
                      fill={panel}
                      stroke={!i && j === 1 && order ? gold : line}
                    />
                    <text y="7" fontSize="21" fontWeight="650" fill={j === 1 ? gold : color}>
                      {!i && j === 1 && order < 0.5 ? 0 : value}
                    </text>
                  </g>
                ))}
                {guided && (
                  <text y="58" fontSize="21" fill={muted} opacity={order * (1 - move(0.93, 1.12))}>
                    {tr('第 ' + (i + 1) + ' 块', 'Piece ' + (i + 1))}
                  </text>
                )}
              </g>
            </g>
          );
        })}
        <g transform={`translate(511 ${rowY})`} opacity={1 - pick}>
          <rect
            x="-81"
            y="-30"
            width="162"
            height="60"
            fill="none"
            stroke={muted}
            strokeWidth="2"
            rx="10"
            strokeDasharray="6 5"
          />
          <text y="10" fontSize="29" fontWeight="650">
            ?
          </text>
          <LockKeyhole x="-14" y="46" size={28} color={muted} opacity={split * (1 - score)} />
        </g>
        <text x="320" y="252" opacity={1 - move(0.91, 1.04)} fill={muted} fontSize="22">
          {vector < 0.5
            ? tr('填空前，只读前文', 'Read only the prompt')
            : tr('内容  ·  位置  ·  查询', 'Content  ·  Position  ·  Query')}
        </text>
        <g opacity={gather * (1 - fan)}>
          {positions.map((x, i) => (
            <g key={i}>
              <Trail
                d={`M${x} 137 V160 Q${x} 186 ${i ? 278 : 139} 186 H${i ? 255 : 166} Q${i ? 241 : 180} 186 ${i ? 241 : 180} 206`}
                amount={collected}
                width={3 + shares[i] * weigh * 10}
                color={i ? mint : blue}
              />
              <text x={i ? 372 : 54} y="184" fontSize="23" fill={i ? mint : blue} opacity={weigh}>
                {pct(shares[i])}
              </text>
            </g>
          ))}
        </g>
        <g opacity={move(2.16, 2.3) * (1 - clear)}>
          <Trail d="M188 245H237" amount={compute} color={blue} />
          <Trail d="M399 245H438" amount={merge} color={gold} />
          <Trail d="M107 203 Q107 165 145 165 H473 Q515 165 515 203" amount={merge} color={blue} />
          <State
            x={318}
            value={compute > 0.5 ? fmt(delta) : '…'}
            label={tr('前馈改动', 'Adjustment')}
            color={gold}
            opacity={1}
          />
        </g>
        <State
          x={mix(210, 107, fan)}
          value={collected > 0.5 ? fmt(h) : '?'}
          label={tr('混合线索', 'Context')}
          color={blue}
          opacity={gather * (1 - clear)}
        />
        <State
          x={mix(515, 111, score)}
          value={merge > 0.5 ? fmt(processed) : '?'}
          label={tr('加工结果', 'New signal')}
          color={mint}
          opacity={fan}
        />
        {foods.map((food, i) => {
          const color = i ? mint : blue;
          const x = 331 + i * 180;
          const flight = i === chosen ? pick : 0;
          return (
            <g key={food} opacity={candidates}>
              <rect x={x - 70} y="228" width="140" height="15" rx="3" fill="var(--hairline)" />
              <rect
                x={x - 70}
                y="228"
                width={140 * probabilities[i] * share}
                height="15"
                rx="3"
                fill={color}
              />
              <text x={x} y="275" fontSize="23" fill={color}>
                {share > 0.5 ? pct(probabilities[i]) : fmt(i ? -processed : processed)}
              </text>
              <text x={x} y="203" fontSize="23" fill={color}>
                {food}
              </text>
              {flight > 0 && (
                <g transform={`translate(${mix(x, 511, move(3.68, 3.82))} ${mix(195, 54, flight)})`}>
                  <rect
                    x="-81"
                    y="-30"
                    width="162"
                    height="60"
                    rx="10"
                    fill={panel}
                    stroke={color}
                    strokeWidth="2"
                  />
                  <text y="10" fontSize="29" fontWeight="700" fill={color}>
                    {food}
                  </text>
                </g>
              )}
            </g>
          );
        })}
        <text x="320" y="335" fontSize="20" fill={muted}>
          {tr('单层示例', 'One-layer example')} ·{' '}
          {
            [
              tr('词元与位置', 'Tokens and positions'),
              tr('因果注意力', 'Causal attention'),
              tr('前馈与残差', 'Feed-forward and residual'),
              tr('预测下一词', 'Next token'),
            ][step]
          }
        </text>
      </GuideCanvas>
    </>
  );
}
