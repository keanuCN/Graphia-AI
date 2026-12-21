import type { Guide } from './guide';
import { computeRopeVectors } from '../utils/aiMath';
import { type Frame, phase, ease, mix } from './motion';

export const rotationGuide: Guide = {
  zh: {
    question: '模型怎么知道“猫”和“鱼”隔了多远？',
    steps: [
      [
        '看两根指针',
        '用蓝针代表“猫”，绿针代表“鱼”。先把它们放在同一起点。',
        '起初两针只差 15°。方向很接近，所以匹配分很高。',
      ],
      [
        '一起走两格',
        '在这个例子里，词每往右走一格，对应的指针就转 18°。',
        '两根针转得一样多，夹角还是 15°。匹配分也没变。',
      ],
      [
        '只移动“鱼”',
        '让“猫”停在第 2 格，把“鱼”向右移到第 6 格。看绿针怎么转。',
        '绿针多转了四次，夹角张开到 87°。这次，两根针不那么匹配了。',
      ],
      [
        '一起往后挪',
        '如果前面再加三个词，“猫”和“鱼”就会一起往右移三格。',
        '它们仍然相隔四格，所以夹角和匹配分都没变。起作用的是相对位置。',
      ],
    ],
    quiz: {
      prompt: '两个词再一起往右移一格，夹角会怎样？',
      choices: ['还是 87°', '再多 18°'],
      answer: 0,
      why: '两根针都会多转 18°，就像把整个表盘转一下，指针之间的夹角不变。',
    },
  },
  en: {
    question: 'How can a model tell how far apart “cat” and “fish” are?',
    steps: [
      [
        'Meet the hands',
        'The blue hand stands for “cat” and the green one for “fish”. Start at the same spot.',
        'The hands start just 15° apart. They point in nearly the same direction, so the match score is high.',
      ],
      [
        'Move both twice',
        'In this example, each step to the right turns the corresponding hand by 18°.',
        'Both hands turn by the same amount. The angle stays at 15°, and the score stays the same.',
      ],
      [
        'Move only “fish”',
        'Keep “cat” at position 2. Move “fish” to position 6 and watch the green hand turn.',
        'Four extra turns open the angle to 87°. The hands no longer line up as well.',
      ],
      [
        'Shift together',
        'Adding three words at the start would shift both “cat” and “fish” three places to the right.',
        'Still four steps apart, the hands keep the same angle and score. Relative position is what matters here.',
      ],
    ],
    quiz: {
      prompt: 'What if both words move one more step to the right?',
      choices: ['Still 87° apart', 'An extra 18° apart'],
      answer: 0,
      why: 'Both hands turn another 18°. Like turning a whole clock, this keeps the angle between the hands fixed.',
    },
  },
};

const blue = 'var(--accent-primary-ink)';
const green = 'var(--accent-tertiary)';
const track = (slot: number) => 56 + slot * 58;

export function GuideRotation({ lang, step, progress }: Frame) {
  const en = lang === 'en';
  const t = step + progress;
  const move = (a: number, b: number) => ease(phase(t, a, b));
  // Use the same starting angles and position changes as the default RoPE experiment.
  const cat = move(1, 1.29) + move(1.32, 1.63) + 3 * move(3, 3.46);
  const gap = 4 * move(2, 2.46);
  const fish = cat + gap;
  const { angleMDeg, angleNDeg, dotScore } = computeRopeVectors(cat, fish);
  const angle = angleNDeg + 15 - angleMDeg;
  const hands = [
    { word: en ? 'cat' : '猫', slot: cat, color: blue, turn: angleMDeg, reveal: move(0, 0.28) },
    { word: en ? 'fish' : '鱼', slot: fish, color: green, turn: angleNDeg + 15, reveal: move(0.24, 0.5) },
  ];
  const rad = (angle * Math.PI) / 180;
  const arc = `M 68 0 A 68 68 0 0 0 ${68 * Math.cos(rad)} ${-68 * Math.sin(rad)}`;
  const sweep = move(0.48, 0.74);
  const score = move(0.69, 0.95);
  const measure = ease(phase(progress, 0.5, 0.88));

  return (
    <g>
      <line x1={track(0)} x2={track(9)} y1={62} y2={62} stroke="var(--hairline-strong)" strokeWidth={3} />
      <line x1={track(cat)} x2={track(fish)} y1={62} y2={62} stroke={green} strokeWidth={5} />
      {Array.from({ length: 10 }, (_, i) => (
        <circle
          key={i}
          cx={track(i)}
          cy={62}
          r={5}
          fill="var(--bg-panel)"
          stroke="var(--fg-muted)"
          strokeWidth={2}
        />
      ))}
      {hands.map(({ word, slot, color, reveal }, i) => (
        <g key={word} transform={`translate(${track(slot)} ${i ? 99 : 25})`}>
          <rect x={-48} y={-19} width={96} height={38} rx={8} fill={color} opacity={0.12 + 0.07 * reveal} />
          <rect x={-48} y={-19} width={96} height={38} rx={8} fill="none" stroke={color} strokeWidth={2} />
          <path d="M-8 19 H8 L0 32Z" transform={i ? 'scale(1 -1)' : undefined} fill={color} />
          <text y={8} fontWeight={650}>
            {word} · {Math.round(slot)}
          </text>
        </g>
      ))}

      <g transform="translate(164 235)">
        <circle r={105} fill="var(--bg-panel)" stroke="var(--hairline-strong)" strokeWidth={2} />
        {Array.from({ length: 20 }, (_, i) => (
          <path
            key={i}
            d="M94 0H104"
            transform={`rotate(${18 * i})`}
            stroke="var(--hairline-strong)"
            strokeWidth={i % 5 ? 2 : 5}
          />
        ))}
        <g transform={`rotate(${-angleMDeg})`} opacity={sweep}>
          <path d={arc + ' L0 0Z'} fill={green} opacity={0.18} />
          <path d={arc} fill="none" stroke={green} strokeWidth={5} />
          <path
            d={arc}
            fill="none"
            stroke="var(--fg-primary)"
            strokeWidth={4}
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1 - measure}
            opacity={1 - measure}
          />
        </g>
        {hands.map(({ color, turn, reveal }) => (
          <g
            key={color}
            transform={`rotate(${-turn}) scale(${mix(0.74, 1, reveal)})`}
            fill={color}
            opacity={mix(0.68, 1, reveal)}
          >
            <path d="M-16 -3 H72 V-8 L92 0 L72 8 V3 H-16Z" />
          </g>
        ))}
        <circle r={8} fill="var(--fg-primary)" stroke="var(--bg-panel)" strokeWidth={3} />
      </g>

      <g fontSize={25} fill="var(--fg-muted)" textAnchor="start">
        <text x={333} y={174}>
          {en ? 'Distance' : '相隔'}
        </text>
        <text x={333} y={233} opacity={sweep}>
          {en ? 'Angle' : '夹角'}
        </text>
        <text x={333} y={292} opacity={score}>
          {en ? 'Match' : '匹配分'}
        </text>
      </g>
      <g fontSize={34} fontWeight={650} textAnchor="end" style={{ fontVariantNumeric: 'tabular-nums' }}>
        <text x={585} y={175}>
          {Math.round(gap)}
          {en ? (Math.round(gap) === 1 ? ' step' : ' steps') : ' 格'}
        </text>
        <text x={585} y={234} opacity={sweep}>
          {Math.round(angle)}°
        </text>
        <text x={585} y={293} opacity={score} fill={green}>
          {dotScore.toFixed(2)}
        </text>
      </g>
      <g transform="translate(333 314)" opacity={score}>
        <rect width={252} height={10} rx={5} fill="var(--hairline)" />
        <rect width={252 * score * dotScore} height={10} rx={5} fill={green} />
      </g>
    </g>
  );
}
