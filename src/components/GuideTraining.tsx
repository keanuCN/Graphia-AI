import { Check, LockKeyhole } from 'lucide-react';
import { softmax } from '../utils/aiMath';
import type { Guide } from './guide';
import { type Frame, phase, ease, mix } from './motion';

// Same two choices and default learning rate as the calculation view.
const start = -1;
const initial = softmax([start, 0])[0];
const updated = start + 1.5 * (1 - initial);
const percent = (p: number) => (p * 100).toFixed(1) + '%';
const before = percent(initial);
const after = percent(softmax([updated, 0])[0]);

export const trainingGuide: Guide = {
  zh: {
    question: '猜错了下一个词，模型怎么改？',
    steps: [
      [
        '把原句变成填空',
        '从「春天来了」里拿走「来了」，把它藏起来。',
        '模型只看到「春天」。原文里藏起来的部分，正好可以用来对答案。',
      ],
      [
        '先猜一次',
        '为了看得清，这里只给两个选项。条越长，模型越觉得这个词可能出现。',
        '哪条更长？模型更想接「走了」，猜的是「春天走了」。',
      ],
      [
        '揭开答案',
        '原文接的是「来了」，模型却只给它分了 ' + before + ' 的概率。',
        '给原文那个词的概率越小，猜错的代价越大。这个代价叫「损失」。',
      ],
      [
        '调一调偏好',
        '怎样让「来了」更容易被猜中？把模型给它的分数想成一个能移动的滑块。',
        '这次只调高「来了」的分数。先记住上面两条的长度，等会儿再猜。',
      ],
      [
        '再猜一次',
        '再给模型看「春天」。「来了」的概率从 ' + before + ' 升到了 ' + after + '。',
        '虚线是上次的结果。损失也变小了，但换道新题还得再试。',
      ],
    ],
    quiz: {
      prompt: '模型怎么知道这道题该接「来了」？',
      choices: ['原文里写着「来了」', '一开始就更看好「来了」'],
      answer: 0,
      why: '先藏起原文的下一个词，再拿它对答案。这样就能用现成的文章出很多填空题。',
    },
  },
  en: {
    question: 'How does a model learn from a wrong guess?',
    steps: [
      [
        'Make a blank',
        'Start with “Spring arrives”. Take away “arrives” and hide it.',
        'Show the model only “Spring”. The hidden word will be the answer key.',
      ],
      [
        'Guess once',
        'We use only two choices here. A longer bar means the model sees that word as more likely.',
        'Which bar is longer? The model favors “fades”, predicting “Spring fades”.',
      ],
      [
        'Reveal the answer',
        'The text says “arrives”. The model gave that word only a ' + before + ' chance.',
        'The less likely it thought the actual word was, the bigger the penalty. This is called loss.',
      ],
      [
        'Adjust one score',
        'How can we make “arrives” more likely? Think of its score as a slider we can move.',
        'Raise just the score for “arrives”. Remember the bar lengths before we try again.',
      ],
      [
        'Try again',
        'Show the model “Spring” again. The chance of “arrives” rises from ' + before + ' to ' + after + '.',
        'Dashes mark the last try. Loss fell too, but we still need to test on new text.',
      ],
    ],
    quiz: {
      prompt: 'How do we know “arrives” is the target here?',
      choices: ['It was in the original text', 'It was the first favorite'],
      answer: 0,
      why: 'Hide the next word, then check the guess against it. Ordinary text provides plenty of practice.',
    },
  },
};

const blue = 'var(--accent-primary-ink)';
const mint = 'var(--accent-tertiary)';
const muted = 'var(--fg-muted)';
const line = 'var(--hairline-strong)';
const warn = 'var(--signal-warn)';

export function GuideTraining({ lang, step, progress }: Frame) {
  const en = lang === 'en';
  const words = en ? ['arrives', 'fades'] : ['来了', '走了'];
  const t = step + progress;
  const move = (a: number, b: number) => ease(phase(t, a, b));
  const split = move(0.08, 0.57);
  const cover = move(0.34, 0.64) - move(2.02, 2.32);
  const choices = move(0.68, 0.98);
  const guess = move(1, 1.57);
  const favorite = move(1.48, 1.85) - move(2.35, 2.62);
  const reveal = move(2.21, 2.5);
  const penalty = move(2.51, 2.94) - move(3, 3.13) + move(4, 4.16);
  const adjust = move(3.12, 3.32) - move(3.87, 4.01);
  const turn = move(3.44, 3.86);
  const retry = move(4.04, 4.61);
  const probability = softmax([mix(start, updated, retry), 0])[0];
  const loss = -Math.log(probability);
  const improved = move(4.52, 4.85);

  return (
    <g>
      <text x="320" y="111" opacity={1 - move(0.03, 0.23)} fill={muted}>
        {en ? 'Original text' : '原句'}
      </text>
      <g transform={`translate(0 ${mix(174, 67, split)})`}>
        <g transform={`translate(${mix(242, 114, split)})`}>
          <rect
            x="-74"
            y="-32"
            width="148"
            height="64"
            rx="10"
            fill="var(--bg-elevated)"
            stroke={blue}
            strokeWidth="2"
          />
          <text y="11" fontWeight="700" fontSize="33">
            {en ? 'Spring' : '春天'}
          </text>
        </g>
        <g opacity={move(0.48, 0.68)}>
          <rect
            x="202"
            y="-32"
            width="146"
            height="64"
            rx="10"
            fill="none"
            stroke={line}
            strokeWidth="2"
            strokeDasharray="6 5"
          />
          <text x="275" y="11" fontSize="33" fill={muted} opacity={1 - favorite - improved}>
            ?
          </text>
          <text x="275" y="11" fontSize="33" fontWeight="650" fill={muted} opacity={favorite}>
            {words[1]}
          </text>
          <text x="275" y="11" fontSize="33" fontWeight="650" fill={mint} opacity={improved}>
            {words[0]}
          </text>
        </g>
        <g transform={`translate(${mix(398, 518, split)})`}>
          <text y="-42" opacity={split} fill={muted} fontSize="21">
            {en ? 'Answer key' : '原文答案'}
          </text>
          <rect
            x="-74"
            y="-32"
            width="148"
            height="64"
            rx="10"
            fill="var(--bg-elevated)"
            stroke={cover === 1 ? line : mint}
            strokeWidth="2"
          />
          <text y="11" fontSize="33" fontWeight="700" opacity={1 - phase(cover, 0, 0.5)}>
            {words[0]}
          </text>
          <LockKeyhole x="-15" y="-15" size={30} color={muted} opacity={phase(cover, 0.5, 1)} />
        </g>
      </g>

      {words.map((word, i) => {
        const share = i === 0 ? probability : 1 - probability;
        const previous = i === 0 ? initial : 1 - initial;
        const isTarget = i === 0 && reveal > 0;
        const hue = isTarget ? mint : i === 0 ? blue : muted;
        return (
          <g key={word} transform={`translate(0 ${160 + 65 * i})`} opacity={choices}>
            {i === 0 && <Check x="13" y="-14" size={28} strokeWidth={3} color={mint} opacity={reveal} />}
            <text x="94" y="9" fontWeight="650" fontSize="25" fill={isTarget ? mint : 'var(--fg-primary)'}>
              {word}
            </text>
            <rect x="160" y="-12" width="336" height="24" rx="6" fill="var(--hairline)" />
            <rect x="160" y="-12" width={336 * share * guess} height="24" rx="6" fill={hue} />
            <path
              d={`M${160 + 336 * previous} -19v38`}
              stroke="var(--fg-primary)"
              strokeDasharray="4 3"
              strokeWidth="2.5"
              opacity={retry}
            />
            <text
              x="559"
              y="10"
              fontWeight="700"
              fontSize="28"
              opacity={guess}
              fill={isTarget ? mint : 'var(--fg-primary)'}
            >
              {percent(share)}
            </text>
          </g>
        );
      })}

      <g transform="translate(0 303)">
        <g opacity={penalty}>
          <text x="95" y="9" fontSize="25">
            {en ? 'Loss' : '损失'}
          </text>
          <rect x="160" y="-9" width="336" height="18" rx="5" fill="var(--hairline)" />
          <rect
            x="160"
            y="-9"
            width={198 * loss * penalty}
            height="18"
            rx="5"
            fill={improved > 0 ? mint : warn}
          />
          <path
            d={`M${160 - 198 * Math.log(initial)} -16v32`}
            stroke="var(--fg-primary)"
            strokeDasharray="4 3"
            opacity={retry}
            strokeWidth="2.5"
          />
          <text x="559" y="10" fontSize="28" fontWeight="650" fill={improved > 0 ? mint : warn}>
            {loss.toFixed(2)}
          </text>
        </g>
        <g opacity={adjust}>
          <text x="130" y="9" fontWeight="600" fill={mint}>
            {en ? '“arrives” score' : '「来了」的分数'}
          </text>
          <text x="252" y="8" fontSize="28" fill={muted}>
            −
          </text>
          <text x="596" y="8" fontSize="28" fill={mint}>
            +
          </text>
          <path d="M280 0H565" stroke={line} strokeWidth="6" strokeLinecap="round" />
          <path d={`M315 0h${187 * turn}`} stroke={mint} strokeWidth="6" />
          <circle
            cx={315 + 187 * turn}
            cy="0"
            r="17"
            fill="var(--bg-elevated)"
            stroke={mint}
            strokeWidth="4"
          />
        </g>
      </g>
    </g>
  );
}
