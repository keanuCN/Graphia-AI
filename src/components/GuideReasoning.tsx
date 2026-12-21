import type { Guide } from './guide';
import { type Frame, phase, ease, mix } from './motion';

export const reasoningGuide: Guide = {
  zh: {
    question: '模型这次选对了，就算学会了吗？',
    steps: [
      [
        '先试一个数',
        '三盒糖，每盒一样多。再加两颗散糖，共 17 颗。先试试每盒装 3 颗。',
        '三盒只有 9 颗，加上散糖也才 11 颗。这个答案不对。',
      ],
      [
        '多猜几个答案',
        '模型又提出几个可能的答案：每盒装 4 颗、5 颗，或者 6 颗。',
        '如果时间只够检查两个答案，就先试排在前面的 4 和 5。',
      ],
      [
        '检查前两个',
        '每盒 4 颗，总共才 14 颗。如果每盒再多放 1 颗呢？',
        '每盒 5 颗，正好凑齐 17 颗！这次选出了答案，但还没训练模型。',
      ],
      [
        '用对错来学习',
        '现在换成训练。三个答案都要检查，答对得 1 分，答错得 0 分。',
        '只有“每盒 5 颗”高于平均分。训练会鼓励模型以后多用这种解法。',
      ],
    ],
    quiz: {
      prompt: '哪一步能让模型从这道题里学习？',
      choices: ['多检查一个答案', '用得分指导训练'],
      answer: 1,
      why: '多检查只能帮这一次选答案。把评分用于训练，才会改变模型下次回答的倾向。',
    },
  },
  en: {
    question: 'Does picking the right answer mean a model has learned?',
    steps: [
      [
        'Try a guess',
        'Three equal boxes plus two loose candies make 17 candies. Try 3 candies per box.',
        'That gives 9 in the boxes and 11 with the two extras. This guess falls short.',
      ],
      [
        'Suggest more',
        'The model suggests a few more answers: 4, 5 or 6 candies per box.',
        'There is only time for two checks. Start with the first two guesses, 4 and 5.',
      ],
      [
        'Check two',
        'Four per box gives only 14 in total. What if we add one more to each box?',
        'Five per box makes exactly 17! We picked an answer, but the model has not been trained.',
      ],
      [
        'Learn from scores',
        'Now switch to training. Check all three answers. Give 1 for a match and 0 for a miss.',
        'Only 5 scores above average. Training encourages the model to use that approach again.',
      ],
    ],
    quiz: {
      prompt: 'What helps the model learn from this problem?',
      choices: ['Check another guess', 'Train using scores'],
      answer: 1,
      why: 'Extra checks help select an answer now. Using the scores in training can change future answers.',
    },
  },
};

const ink = 'var(--accent-primary-ink)';
const mint = 'var(--accent-tertiary)';
const muted = 'var(--fg-muted)';
const miss = 'var(--signal-fail)';
const guesses = [4, 5, 6];
const cardX = (i: number) => 120 + i * 200;

function Candy({ x, y, fill, drop }: { x: number; y: number; fill: string; drop: number }) {
  if (drop <= 0) return null;
  return (
    <g
      transform={`translate(${x} ${y - 34 * (1 - drop)}) rotate(${mix(-65, -24, drop)})`}
      fill={fill}
      opacity={drop}
    >
      <path d="M-14 -6L-6 0L-14 6ZM14 -6L6 0L14 6Z" />
      <circle r={9} />
      <path
        d="M-4 -5Q-1 -7 3 -5"
        fill="none"
        stroke="white"
        strokeWidth={2}
        strokeLinecap="round"
        opacity={0.72}
      />
    </g>
  );
}

export function GuideReasoning({ lang, step, progress }: Frame) {
  const en = lang === 'en';
  const t = step + progress;
  const move = (a: number, b: number) => ease(phase(t, a, b));
  const clearTrial = move(1, 1.18);
  const training = move(3.2, 3.4);
  const feedback = move(3.68, 3.92);
  const checks = [2.29, 2.62, 3.16];
  const showResult = (i: number) => move(checks[i], checks[i] + 0.08);
  const extras = [move(0.43, 0.53), move(0.5, 0.6)];

  // Count the candies as they land. Keep the previous four when adding a fifth,
  // then try six only when training lifts the two-check limit.
  const boxes = Array.from({ length: 3 }, (_, box) =>
    Array.from({ length: 6 }, (_, candy) => {
      const trial = 0.02 + box * 0.11 + candy * 0.035;
      if (t < 2) return candy < 3 ? move(trial, trial + 0.1) * (1 - clearTrial) : 0;
      const start = (candy < 4 ? 2 + candy * 0.034 : candy === 4 ? 2.41 : 3) + 0.04 * box;
      return move(start, start + 0.08);
    }),
  );
  const total = [...boxes.flat(), ...extras].filter((drop) => drop >= 0.85).length;
  const verified = t >= 3.16 || (t >= 2.62 && t < 3) || (t >= 2.29 && t < 2.41) || (t >= 0.65 && t < 1);
  const status = verified ? (total === 17 ? mint : miss) : 'var(--fg-primary)';
  const unknown = clearTrial * (1 - move(2, 2.07));

  return (
    <g>
      <g opacity={1 - training}>
        <text x={206} y={43}>
          {en ? '3 equal boxes' : '三盒一样多'}
        </text>
        <text x={438} y={43} fill={mint}>
          {en ? '2 extra' : '另加两颗'}
        </text>
        {boxes.map((box, i) => (
          <g key={i} transform={`translate(${79 + i * 126} 124)`}>
            <rect x={-54} y={-46} width={108} height={92} rx={12} fill={ink} opacity={0.1} />
            <path d="M-54 -46V34Q-54 46 -42 46H42Q54 46 54 34V-46" stroke={ink} strokeWidth={3} fill="none" />
            {box.map((drop, j) => (
              <Candy key={j} x={((j % 3) - 1) * 31} y={j < 3 ? 21 : -14} fill={ink} drop={drop} />
            ))}
            <text y={14} fontSize={38} opacity={unknown} fill={muted}>
              ?
            </text>
          </g>
        ))}
        {extras.map((drop, i) => (
          <Candy key={i} x={438} y={102 + 44 * i} fill={mint} drop={drop} />
        ))}
        <g transform="translate(559 0)">
          <text y={43} fontWeight={650}>
            {en ? 'Goal: 17' : '目标 17'}
          </text>
          <circle cy={124} r={48} fill="none" stroke="var(--hairline)" strokeWidth={6} />
          <circle
            cy={124}
            r={48}
            fill="none"
            stroke={verified ? status : ink}
            strokeWidth={6}
            pathLength={17}
            strokeDasharray="17"
            strokeDashoffset={17 - Math.min(17, total)}
            transform="rotate(-90 0 124)"
            strokeLinecap="round"
            opacity={1 - unknown}
          />
          <text y={138} fontWeight={700} fontSize={40} fill={status}>
            {unknown > 0.5 ? '?' : total}
          </text>
        </g>

        <g opacity={1 - clearTrial}>
          <text x={320} y={267} fontSize={31} fontWeight={650}>
            {en ? 'Try 3 per box' : '先试每盒 3 颗'}
          </text>
          <text x={320} y={314} fill={miss} opacity={move(0.65, 0.85)}>
            {en ? '6 candies short' : '还差 6 颗'}
          </text>
        </g>
      </g>

      {guesses.map((guess, i) => {
        const x = cardX(i);
        const branch = move(1.08 + i * 0.24, 1.34 + i * 0.24);
        const checked = t >= checks[i];
        const checking = t >= [2, 2.41, 3][i] && !checked;
        const result = 3 * guess + 2;
        const correct = result === 17;
        const color = checked ? (correct ? mint : miss) : checking ? ink : muted;
        const label = checked
          ? en
            ? result + ' total'
            : '共 ' + result + ' 颗'
          : checking
            ? en
              ? 'Testing'
              : '检查中'
            : i === 2
              ? en
                ? 'Skip'
                : '先不查'
              : en
                ? 'Try ' + (i + 1)
                : '第 ' + (i + 1) + ' 次';
        const reward = move(3.33 + i * 0.05, 3.49 + i * 0.05);
        const bar = (correct ? 108 : 0) * reward;
        return (
          <g key={guess}>
            <path
              d={`M320 192 C320 226 ${x} 207 ${x} 250`}
              fill="none"
              stroke={color}
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - branch}
              strokeWidth={checking ? 5 : 2}
              opacity={1 - training}
            />
            <g transform={`translate(${x} ${mix(266, 250, branch)})`} opacity={phase(branch, 0.28, 1)}>
              <rect
                x={-88}
                width={176}
                height={78}
                rx={12}
                fill={color}
                opacity={checking || (checked && correct) ? 0.16 : 0.05}
              />
              <rect
                x={-88}
                width={176}
                height={78}
                rx={12}
                stroke={color}
                strokeWidth={checking || (checked && correct) ? 3 : 1.5}
                fill="none"
              />
              <path d="M-23 17V61" stroke="var(--hairline-strong)" strokeWidth={1.5} />
              <text x={-52} y={53} fontSize={39} fontWeight={700}>
                {guess}
              </text>
              <text
                x={26}
                y={47}
                fontWeight={600}
                fill={color}
                fontSize={22}
                opacity={checked ? 0.4 + 0.6 * showResult(i) : 1}
              >
                {label}
              </text>
            </g>
            <g transform={`translate(${x} 0)`} opacity={reward}>
              <rect x={-44} y={179 - bar} width={88} height={bar + 4} rx={3} fill={color} opacity={0.72} />
              <text y={171 - bar} fill={color} fontSize={27} fontWeight={700}>
                {Number(correct)}
                {en ? (correct ? ' pt' : ' pts') : ' 分'}
              </text>
              <text y={226} fill={color} fontWeight={650} opacity={feedback}>
                {correct ? (en ? '↑ Favor' : '↑ 鼓励') : en ? '↓ Discourage' : '↓ 减少'}
              </text>
            </g>
          </g>
        );
      })}
      <g opacity={move(3.46, 3.64)}>
        <line
          x1={38}
          x2={602}
          y1={143}
          y2={143}
          stroke="var(--fg-muted)"
          strokeDasharray="6 6"
          strokeWidth={2}
        />
        <text x={204} y={127} fill={muted} fontSize={21}>
          {en ? 'Mean' : '平均分'}
        </text>
      </g>
    </g>
  );
}
