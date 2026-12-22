import { useState } from 'react';
import { Footprints, Lightbulb, Moon, Sun } from 'lucide-react';
import { nightLight } from '../data/networkLessons';
import { type Beat, Calculation } from './Calculation';
import type { Guide } from './guide';
import { GuideCanvas } from './GuideCanvas';
import { ease, mix, phase, type Frame } from './motion';

export const neuronGuide: Guide = {
  zh: {
    question: '小夜灯怎么知道该亮多亮？',
    steps: [
      ['收集两条线索', '先看天黑了没有，再听有没有脚步。', '有就记一，没有就记零，给小灯两个数。'],
      ['谁更重要', '这盏灯更在意天黑，给它两倍分量。', '脚步只算一份。神经元把两路分数加起来。'],
      ['试试能否过关', '先扣掉两分，再看还剩多少。', '正数能通过，负数变成零。这叫激活。'],
      ['把神经元连起来', '一路负责底光，另一路决定要不要加亮。', '两路合起来控制灯光。换个场景试试。'],
    ],
    quiz: {
      prompt: '白天有脚步，扣完两分剩下负一。激活后呢？',
      choices: ['变成零', '保留负一'],
      answer: 0,
      why: '这里用的激活规则叫 ReLU。它把负数变成零，所以这条路不会给灯加亮。',
    },
  },
  en: {
    question: 'How bright should a night-light be?',
    steps: [
      [
        'Read two clues',
        'Is it dark? Can you hear footsteps?',
        'Give the lamp a one for yes and a zero for no.',
      ],
      [
        'Weigh the clues',
        'For this lamp, darkness counts twice.',
        'Footsteps count once. A neuron adds the scores.',
      ],
      [
        'Test the gate',
        'Take away two points. What is left?',
        'Keep positive numbers. Turn negatives into zero. This is activation.',
      ],
      [
        'Connect the neurons',
        'One path gives base light. The other adds a boost.',
        'Combine the two. Try switching scenes.',
      ],
    ],
    quiz: {
      prompt: 'Footsteps in daylight give −1 after subtraction. What gets through?',
      choices: ['Zero', 'Minus one'],
      answer: 0,
      why: 'This activation rule, called ReLU, replaces negative numbers with zero. This path adds no light.',
    },
  },
};

const blue = 'var(--guide-blue)';
const mint = 'var(--accent-tertiary)';
const gold = 'var(--signal-warn)';
const muted = 'var(--fg-muted)';
const line = 'var(--hairline-strong)';
const panel = 'var(--bg-elevated)';
const scenes = [
  { zh: '夜里有脚步', en: 'Dark · steps', dark: 1, steps: 1 },
  { zh: '夜里很安静', en: 'Dark · quiet', dark: 1, steps: 0 },
  { zh: '白天有脚步', en: 'Day · steps', dark: 0, steps: 1 },
];

// Path length is one chapter fraction, so packets rewind with the scrubber.
function Signal({
  d,
  color,
  amount,
  weight = 1,
}: {
  d: string;
  color: string;
  amount: number;
  weight?: number;
}) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={line} strokeWidth={2.5 * weight} />
      <path
        d={d}
        pathLength="1"
        stroke={color}
        strokeWidth={2.5 * weight}
        strokeDasharray="1 1"
        strokeDashoffset={1 - amount}
        opacity=".8"
      />
      <path
        d={d}
        pathLength="1"
        stroke={color}
        strokeWidth="12"
        strokeDasharray=".001 1"
        strokeDashoffset={-amount}
        opacity={Math.sin(Math.PI * amount)}
      />
    </g>
  );
}

export function FoundationNeuron({ lang, step, progress, guided }: Frame & { guided: boolean }) {
  const [sample, choose] = useState(0);
  const { dark, steps } = scenes[sample];
  const { sum, biased, boost, base, brightness } = nightLight(dark, steps);
  const tr = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  const t = step + progress;
  const move = (a: number, b: number) => ease(phase(t, a, b));
  const readDark = move(0.05, 0.28);
  const readSteps = move(0.36, 0.62);
  const collect = move(0.69, 0.98);
  const darkIn = move(1.02, 1.31);
  const stepsIn = move(1.35, 1.64);
  const add = move(1.69, 1.95);
  const subtract = move(2.04, 2.28);
  const open = move(2.37, 2.63);
  const settled = move(2.68, 2.95);
  const expand = move(3, 3.23);
  const baseIn = move(3.08, 3.32);
  const toLamp = move(3.36, 3.65);
  const light = move(3.68, 3.96);
  const level = brightness * light;
  const y = mix(172, 237, expand);
  const current = add < 0.5 ? '?' : subtract < 0.5 ? sum : open < 0.5 ? biased : boost;
  const boostColor = open < 0.5 ? blue : boost ? mint : muted;
  const cue = neuronGuide[lang].steps[step][progress < 0.5 ? 1 : 2];
  const beats: Beat[][] = [
    [
      {
        at: 0,
        title: tr('看光线', 'Light'),
        formula: tr('天黑？', 'Dark?'),
        result: 'D = ' + dark,
        note: tr('蓝色输入表示有没有天黑。', 'The blue input tells us if it is dark.'),
      },
      {
        at: 1 / 3,
        title: tr('听脚步', 'Sound'),
        formula: tr('脚步？', 'Steps?'),
        result: 'F = ' + steps,
        note: tr('绿色输入表示有没有脚步声。', 'The green input tells us if there are footsteps.'),
      },
      {
        at: 2 / 3,
        title: tr('排成一组', 'Pair'),
        formula: '[D, F]',
        result: '[' + dark + ', ' + steps + ']',
        note: tr(
          '先是光线，再是脚步，不能随意交换顺序。',
          'Light comes first, then footsteps. Order matters.',
        ),
      },
    ],
    [
      {
        at: 0,
        title: tr('光线', 'Darkness'),
        formula: dark + ' × 2',
        result: String(2 * dark),
        note: tr('天黑这条线的权重是 2。', 'Darkness has a weight of two.'),
      },
      {
        at: 1 / 3,
        title: tr('脚步', 'Steps'),
        formula: steps + ' × 1',
        result: String(steps),
        note: tr('脚步这条线的权重是 1。', 'Footsteps have a weight of one.'),
      },
      {
        at: 2 / 3,
        title: tr('加权和', 'Sum'),
        formula: 2 * dark + ' + ' + steps,
        result: String(sum),
        note: tr('两路信号到达神经元后，加在一起。', 'Add the two signals at the neuron.'),
      },
    ],
    [
      {
        at: 0,
        title: tr('加偏置', 'Bias'),
        formula: sum + ' − 2',
        result: String(biased),
        note: tr('加上负二，等于扣掉两分。', 'A bias of minus two subtracts two points.'),
      },
      {
        at: 1 / 3,
        title: tr('过激活', 'Activate'),
        formula: 'max(0, ' + biased + ')',
        result: String(boost),
        note: tr('在零和当前数之间选较大的那个。', 'Keep whichever is greater: zero or this number.'),
      },
      {
        at: 2 / 3,
        title: tr('读输出', 'Output'),
        formula: 'ReLU(' + biased + ')',
        result: 'h = ' + boost,
        note: boost
          ? tr('加亮信号通过了。', 'The boost signal passes through.')
          : tr('这次不加亮。底光由另一条路决定。', 'No boost. A separate path sets the base light.'),
      },
    ],
    [
      {
        at: 0,
        title: tr('底光', 'Base'),
        formula: '25 × ReLU(' + dark + ')',
        result: 25 * base + '%',
        note: tr('另一个神经元只看天黑这条线索。', 'Another neuron uses darkness alone.'),
      },
      {
        at: 1 / 3,
        title: tr('加亮', 'Boost'),
        formula: '75 × ' + boost,
        result: 75 * boost + '%',
        note: tr('下层给加亮信号的权重是 75。', 'The output layer weights the boost by 75.'),
      },
      {
        at: 2 / 3,
        title: tr('总亮度', 'Light'),
        formula: 25 * base + ' + ' + 75 * boost,
        result: brightness + '%',
        note: tr('把两路相加。试着只换一条线索。', 'Add both contributions. Try changing just one clue.'),
      },
    ],
  ];
  const summary = [
    tr('有记 1，没有记 0', 'Yes = 1, no = 0'),
    tr('两路信号相加', 'Add both signals'),
    tr('扣掉 2，负数变 0', 'Subtract 2, clip at zero'),
    tr('底光 + 加亮', 'Base + boost'),
  ][step];
  return (
    <>
      <div className="foundation-tools" role="group" aria-label={tr('切换场景', 'Choose scene')}>
        {scenes.map((s, i) => (
          <button type="button" key={i} aria-pressed={sample === i} onClick={() => choose(i)}>
            {s[lang]}
          </button>
        ))}
      </div>
      {!guided && <Calculation beats={beats[step]} />}
      <GuideCanvas label={scenes[sample][lang] + ' · ' + cue}>
        <g fontSize="19" fill={muted}>
          <text x="92" y="31">
            {tr('两条线索', 'Clues')}
          </text>
          <text x="318" y="31">
            {tr('神经元', 'Neurons')}
          </text>
          <text x="545" y="31">
            {tr('夜灯', 'Lamp')}
          </text>
        </g>
        <g opacity={collect}>
          <Signal
            d={`M166 102 C224 102 225 ${y - 18} 270 ${y - 18}`}
            color={blue}
            amount={darkIn}
            weight={2}
          />
          <Signal d={`M166 238 C218 238 232 ${y + 18} 270 ${y + 18}`} color={mint} amount={stepsIn} />
          <text
            x={mix(215, 252, expand)}
            y={mix(93, 143, expand)}
            fill={blue}
            fontWeight="700"
            opacity={darkIn}
          >
            ×2
          </text>
          <text x="215" y={mix(262, 278, expand)} fill={mint} fontWeight="700" opacity={stepsIn}>
            ×1
          </text>
        </g>
        <g opacity={expand}>
          <Signal d="M166 102H280" color={blue} amount={baseIn} />
          <Signal d="M358 102 C420 102 410 150 486 150" color={blue} amount={toLamp} />
          <Signal d="M363 226 C431 226 411 190 486 190" color={boostColor} amount={toLamp} />
          <text x="417" y="96" fill={blue} opacity={toLamp} fontWeight="650">
            {25 * base}%
          </text>
          <text x="420" y="255" fill={boostColor} opacity={toLamp} fontWeight="650">
            {75 * boost}%
          </text>
          <circle cx="318" cy="102" r="40" fill={panel} stroke={blue} strokeWidth="2" />
          <text x="318" y="96" fontSize="18" fill={muted}>
            {tr('底光', 'Base')}
          </text>
          <text x="318" y="127" fontSize="28" fontWeight="650" opacity={baseIn}>
            {base}
          </text>
        </g>
        {[dark, steps].map((value, i) => {
          const color = i ? mint : blue;
          const read = i ? readSteps : readDark;
          const Icon = i ? Footprints : dark ? Moon : Sun;
          return (
            <g key={i} transform={`translate(92 ${i ? 238 : 102})`}>
              <rect
                x="-74"
                y="-47"
                width="148"
                height="94"
                fill={panel}
                stroke={color}
                strokeOpacity={0.48 + 0.52 * read}
                strokeWidth="2"
                rx="12"
              />
              <text y="-14" fontSize="21">
                {i ? tr('有脚步？', 'Footsteps?') : tr('天黑？', 'Dark?')}
              </text>
              <Icon
                x={-15 - 13 * read}
                y="0"
                size={30}
                color={value ? color : muted}
                opacity={value ? 1 : 0.46}
              />
              <text x="20" y="26" fontSize="31" fontWeight="700" fill={color} opacity={read}>
                {value}
              </text>
            </g>
          );
        })}
        <g transform={`translate(318 ${y})`} opacity={0.24 + 0.76 * collect}>
          <circle r={47 + 8 * (1 - expand)} stroke={line} fill={panel} strokeWidth="2" />
          <circle
            r={47 + 8 * (1 - expand)}
            stroke={boostColor}
            strokeWidth="3"
            fill="none"
            pathLength="1"
            strokeDasharray="1 1"
            strokeDashoffset={1 - (add + subtract + open) / 3}
            transform="rotate(-90)"
          />
          <text y="-9" fontSize="18" fill={muted}>
            {open > 0.5 ? tr('加亮', 'Boost') : subtract > 0.5 ? tr('扣分', 'Bias') : tr('相加', 'Sum')}
          </text>
          <text y="29" fill={boostColor} fontSize="34" fontWeight="700">
            {current}
          </text>
          <path
            d="M-32 -73 H32"
            stroke={gold}
            strokeWidth="4"
            strokeLinecap="round"
            opacity={settled * (1 - move(3, 3.05))}
          />
          <text y="-87" fill={gold} opacity={subtract * (1 - move(3, 3.05))} fontSize="24">
            {tr('扣 2', '− 2')}
          </text>
        </g>
        <g transform="translate(545 171)">
          <circle r="62" fill={panel} stroke={line} strokeWidth="2" />
          <circle
            r="62"
            fill={gold}
            fillOpacity={level * 0.0018}
            stroke={gold}
            strokeWidth="5"
            pathLength="1"
            strokeDasharray="1 1"
            strokeDashoffset={1 - level / 100}
            transform="rotate(-90)"
          />
          <Lightbulb x="-32" y="-32" size={64} strokeWidth={1.5} color={level > 0 ? gold : muted} />
          <text y="111" fontSize="31" fontWeight="700" fill={level ? gold : muted}>
            {light ? Math.round(level) + '%' : '?'}
          </text>
        </g>
        <text x="320" y="336" fill={muted} fontSize="20">
          {tr('示例', 'Example')} · {summary}
        </text>
      </GuideCanvas>
    </>
  );
}
