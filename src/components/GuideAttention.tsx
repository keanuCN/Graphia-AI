import { LockKeyhole } from 'lucide-react';
import { ATTENTION_PRESETS, computeAttentionMatrix, softmax } from '../utils/aiMath';
import type { Guide } from './guide';
import { type Frame, phase, ease, mix } from './motion';

const { qVectors, kVectors, tokens } = ATTENTION_PRESETS[0];
const query = 4;
const scores = computeAttentionMatrix(qVectors, kVectors).rawScores[query].slice(0, query + 1);
const shares = softmax(scores);
const top = Math.max(...scores);
const largestShare = Math.max(...shares);
const percentage = (share: number) => (share * 100).toFixed(1) + '%';
const cat = percentage(shares[0]);

export const attentionGuide: Guide = {
  zh: {
    question: '读到「它」时，模型更关注哪个词？',
    steps: [
      [
        '遮住后文',
        '读到「猫追老鼠，因为它」就停住。后面的「饿了」还不能看。',
        '从「它」出发，沿线往上看。能用的线索有前面四个词，还有「它」自己。',
      ],
      [
        '比较线索',
        '模型给每个能看到的词打分。短条越长，这个词和「它」越匹配。',
        '看最左边，「猫」的条比「老鼠」长。这个例子里，「猫」的分数最高。',
      ],
      [
        '分配注意力',
        '把全部注意力看成 100%。匹配分数越高，分到的份额就越大。',
        '「猫」分到 ' + cat + '，接近一半。它的连线最粗，其他词也有份。',
      ],
      [
        '合并线索',
        '跟着圆点往下看。每个词按自己的份额，把线索送回「它」。',
        '「它」现在带上了多个词的信息。「猫」影响最大，但这不等于认定「它」就是猫。',
      ],
    ],
    quiz: {
      prompt: '「猫」的线最粗，其他词的线索还用吗？',
      choices: ['只用「猫」', '也用，只是占比小'],
      answer: 1,
      why: '注意力像调音台：有的声音响，有的声音轻，最后听到的是它们的合声。',
    },
  },
  en: {
    question: 'At “it”, which word gets the most attention?',
    steps: [
      [
        'Hide later words',
        'Stop at “Cat chased mouse because it”. The model cannot see “starved” yet.',
        'Follow the lines from “it”. The four earlier words and “it” itself can all provide clues.',
      ],
      [
        'Compare clues',
        'The model scores each visible word. A longer bar means a closer match to “it”.',
        'Compare “Cat” with “mouse”. In this example, “Cat” has the highest score.',
      ],
      [
        'Split attention',
        'Imagine dividing 100% of the attention. Higher scores get bigger shares.',
        '“Cat” gets ' + cat + ', nearly half. Its line is thickest, but every visible word gets a share.',
      ],
      [
        'Blend the clues',
        'Follow the dots back to “it”. Each word sends clues in proportion to its share.',
        '“Cat” has the most influence in the mix. That alone does not prove “it” refers to the cat.',
      ],
    ],
    quiz: {
      prompt: '“Cat” has the thickest line. Are other clues still used?',
      choices: ['Only “Cat” counts', 'Yes, with less weight'],
      answer: 1,
      why: 'Think of a sound mixer. Some voices are louder, but you still hear the others in the mix.',
    },
  },
};

const blue = 'var(--accent-primary-ink)';
const mint = 'var(--accent-tertiary)';
const ink = 'var(--fg-primary)';
const muted = 'var(--fg-muted)';
const lane = (i: number) => 60 + i * 104;
const color = (i: number) => (i === 0 ? mint : i === query ? blue : muted);

export function GuideAttention({ lang, step, progress }: Frame) {
  const en = lang === 'en';
  const words = en ? ['Cat', 'chased', 'mouse', 'because', 'it', 'starved'] : tokens;
  const t = step + progress;
  const move = (a: number, b: number) => ease(phase(t, a, b));
  const mask = move(0.1, 0.46);
  const scoreRoom = move(1, 1.24);
  const highlight = move(1.46, 1.84);
  const split = move(2, 2.55);
  const spread = move(2.44, 2.94);
  const received = move(3.48, 3.94);
  const label = en
    ? ['Look where?', 'Match score', 'Attention', 'Mix clues']
    : ['看哪里？', '匹配分数', '注意力占比', '汇合线索'];

  return (
    <g>
      {scores.map((score, i) => {
        const x = lane(i);
        const connect = i === query ? move(0, 0.4) : move(0.44 + i * 0.07, 0.72 + i * 0.07);
        const grow = move(1.08 + i * 0.05, 1.38 + i * 0.05);
        const flow = move(3.04 + (query - i) * 0.075, 3.53 + (query - i) * 0.075);
        const hue = color(i);
        const share = shares[i];
        const end = 250 + i * 35;
        const wire = `M${end} 246 C${end} 196 ${x} 221 ${x} ${96 + 62 * scoreRoom}`;
        const length = 84 * grow * mix(score / top, share / largestShare, split);
        return (
          <g key={i}>
            {i === query && connect < 1 && (
              <path
                d={wire}
                stroke={blue}
                strokeDasharray="5 6"
                strokeWidth="2"
                fill="none"
                opacity={0.5 * (1 - connect)}
              />
            )}
            <path
              d={wire}
              pathLength={1}
              stroke={i === 0 && !highlight ? muted : hue}
              fill="none"
              strokeWidth={mix(2.5, 25 * share, spread)}
              opacity={mix(0.64, 0.9, highlight)}
              strokeDasharray="1 1"
              strokeDashoffset={1 - connect}
            />
            {flow > 0 && flow < 1 && (
              <path
                d={wire}
                pathLength={1}
                stroke={hue}
                fill="none"
                strokeWidth={40 * Math.sqrt(share)}
                strokeLinecap="round"
                strokeDasharray="0.001 1"
                strokeDashoffset={flow - 1}
              />
            )}
            <g opacity={grow}>
              <text
                x={x}
                y="128"
                fontSize="22"
                fill={i === 0 && highlight ? mint : ink}
                fontWeight="650"
                opacity={Math.abs(2 * split - 1)}
              >
                {split < 0.5 ? score.toFixed(2) : percentage(share)}
              </text>
              <rect x={x - 42} y="141" width="84" height="9" rx="4" fill="var(--hairline)" />
              <rect x={x - 42} y="141" width={length} height="9" rx="4" fill={hue} />
            </g>
          </g>
        );
      })}
      {words.map((word, i) => (
        <g key={word} transform={`translate(${lane(i)} 62)`}>
          <rect
            x="-49"
            y="-32"
            width="98"
            height="64"
            rx="9"
            fill="var(--bg-elevated)"
            stroke={i === query ? blue : 'var(--hairline-strong)'}
            strokeWidth={i === query ? 3 : 1.5}
          />
          {i === 0 && (
            <rect
              x="-49"
              y="-32"
              width="98"
              height="64"
              rx="9"
              stroke={mint}
              opacity={highlight}
              fill={mint}
              fillOpacity={0.12}
              strokeWidth="3"
            />
          )}
          <text
            y="9"
            fontSize={en ? 21 : 28}
            fontWeight="650"
            opacity={i > query ? 1 - phase(mask, 0, 0.5) : 1}
          >
            {word}
          </text>
          {i > query && <LockKeyhole x="-15" y="-15" size={30} color={muted} opacity={phase(mask, 0.5, 1)} />}
        </g>
      ))}
      <g transform="translate(320 286)">
        <rect
          x="-134"
          y="-41"
          width="268"
          height="82"
          rx="12"
          fill="var(--bg-panel)"
          stroke={blue}
          strokeWidth="3"
        />
        <rect x="-123" y="-30" width="60" height="60" rx="7" fill="var(--accent-primary)" />
        <text x="-93" y="10" fontSize="30" fill="white" fontWeight="700">
          {words[query]}
        </text>
        <text x="34" y={8 - 7 * received} fontSize="24" fontWeight="600">
          {label[step]}
        </text>
        <g opacity={received}>
          {shares.map((share, i) => (
            <rect
              key={i}
              x={-44 + 156 * shares.slice(0, i).reduce((a, b) => a + b, 0)}
              y="15"
              width={share * 156 - 2}
              height={9 * received}
              fill={color(i)}
            />
          ))}
        </g>
      </g>
    </g>
  );
}
