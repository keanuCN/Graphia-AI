import { useState } from 'react';
import { Car, Cat, Dog } from 'lucide-react';
import { Calculation, type Beat } from './Calculation';
import { GuideCanvas } from './GuideCanvas';
import type { Guide } from './guide';
import { ease, mix, phase, type Frame } from './motion';

export const embeddingGuide: Guide = {
  zh: {
    question: '“猫”在词的地图上，离谁更近？',
    steps: [
      ['查一张表', '编号只是索引。用它找出“猫”这一行。', '右边的一组数叫词向量。这里用两个数示范。'],
      ['放上小猫', '把这两个数当坐标。先向右走两格。', '再向上走五格。蓝点就是“猫”。'],
      ['再放一个词', '选“狗”或“汽车”，猜它离猫有多远。', '还是先往右，再往上，放到同一张图里。'],
      ['量一量', '沿直线量一量，谁离猫更近？', '这里狗离猫更近，虽然它们的编号差得远。'],
    ],
    quiz: {
      prompt: '猫的编号是 24，汽车是 25。它们的意思一定更接近吗？',
      choices: ['是，编号只差一', '不一定，要看向量'],
      answer: 1,
      why: '编号只用来查表。图上“狗”离“猫”更近，尽管“狗”的编号是 7。',
    },
  },
  en: {
    question: 'Which word is closer to “cat” on a map?',
    steps: [
      [
        'Look up a row',
        'An ID tells us where to find “cat” in the table.',
        'Its list of numbers is a vector. We use just two.',
      ],
      [
        'Map the cat',
        'Use the numbers as coordinates. Move two squares right.',
        'Now go five squares up. The blue dot is “cat”.',
      ],
      ['Map another word', 'Choose dog or car. How close will it be?', 'Go right, then up, on the same map.'],
      [
        'Measure the gap',
        'Trace the straight lines. Which word is closer to cat?',
        'Dog is closer here, despite very different IDs.',
      ],
    ],
    quiz: {
      prompt: 'Cat is ID 24, car is ID 25. Must they be similar?',
      choices: ['Yes, the IDs are adjacent', 'No, check the vectors'],
      answer: 1,
      why: 'An ID selects a row. Dog is ID 7, yet its vector is closer to cat here.',
    },
  },
};

// Coordinates are illustrative, not measurements from a language model.
const words = [
  { zh: '猫', en: 'cat', id: 24, x: 2, y: 5, Icon: Cat, color: 'var(--guide-blue)' },
  { zh: '狗', en: 'dog', id: 7, x: 3, y: 4, Icon: Dog, color: 'var(--accent-tertiary)' },
  { zh: '汽车', en: 'car', id: 25, x: 7, y: 1, Icon: Car, color: 'var(--signal-warn)' },
];
const [cat, dog, car] = words;
type Word = typeof cat;
const coords = (w: Word) => '(' + w.x + ', ' + w.y + ')';
const distance = (w: Word) => Math.hypot(w.x - cat.x, w.y - cat.y);
const board = 'var(--bg-elevated)';
const muted = 'var(--fg-muted)';
const grid = 'var(--hairline-strong)';
const px = (x: number) => 48 + 37.5 * x;
const py = (y: number) => 299 - 37.5 * y;
const ticks = Array.from({ length: 9 }, (_, i) => i);

export function FoundationEmbedding({ lang, step, progress, guided }: Frame & { guided: boolean }) {
  const [other, choose] = useState(dog);
  const en = lang === 'en';
  const dx = other.x - cat.x;
  const dy = cat.y - other.y;
  const beat = (i: number, title: string, formula: string, result: string, note: string): Beat => ({
    at: i / 3,
    title,
    formula,
    result,
    note,
  });
  const beats =
    !guided &&
    [
      [
        beat(
          0,
          en ? 'Word ID' : '找编号',
          cat[lang],
          String(cat.id),
          en
            ? 'The ID is a row address. It does not measure meaning.'
            : '先找“猫”的编号，它是行号，不表示词义。',
        ),
        beat(
          1,
          en ? 'Lookup' : '读一行',
          'E[' + cat.id + ']',
          coords(cat),
          en
            ? 'Take the whole row from our example embedding table E.'
            : '在示例嵌入表 E 中，用编号取出一整行。',
        ),
        beat(
          2,
          en ? 'Dimensions' : '数维度',
          coords(cat),
          en ? '2 values' : '2 维',
          en
            ? 'Each item in a vector is one dimension. We use two so we can draw them.'
            : '每个数占一个维度。为了方便画图，示例只设两维。',
        ),
      ],
      [
        beat(
          0,
          en ? 'Origin' : '选原点',
          en ? 'Start' : '起点',
          '(0, 0)',
          en
            ? 'The horizontal and vertical axes use the same scale.'
            : '从两个轴的交点出发。横轴和纵轴每一格一样长。',
        ),
        beat(
          1,
          en ? 'Go right' : '向右走',
          coords(cat),
          'x = ' + cat.x,
          en
            ? 'Read the first coordinate and move right by that many squares.'
            : '读取第一个数，向右移动对应的格数。',
        ),
        beat(
          2,
          en ? 'Go up' : '向上走',
          'y = ' + cat.y,
          coords(cat),
          en
            ? 'Read the second coordinate and move up from the end of the horizontal path.'
            : '横坐标不变，再按第二个数向上走。',
        ),
      ],
      [
        beat(
          0,
          en ? 'Look up' : '查编号',
          other[lang] + ' · ' + other.id,
          coords(other),
          en
            ? 'Choose a comparison word. Its ID points to its own row.'
            : '切换比较对象，观察编号对应的坐标怎样变化。',
        ),
        beat(
          1,
          en ? 'Go right' : '横坐标',
          coords(other),
          'x = ' + other.x,
          en ? 'Start at the same origin, not at the cat.' : '还是从原点出发，别从“猫”的位置开始。',
        ),
        beat(
          2,
          en ? 'Go up' : '纵坐标',
          'y = ' + other.y,
          coords(other),
          en
            ? 'Moving up completes the second point on the same map.'
            : '再竖着走，第二个点也落在同一张图上。',
        ),
      ],
      [
        beat(
          0,
          en ? 'Across' : '横向差',
          other.x + ' − ' + cat.x,
          String(dx),
          en
            ? 'Measure the horizontal leg between the two points.'
            : '用较大的横坐标减去较小的，得到横向间隔。',
        ),
        beat(
          1,
          en ? 'Up or down' : '纵向差',
          cat.y + ' − ' + other.y,
          String(dy),
          en ? 'Now find the length of the vertical leg.' : '同样计算纵向间隔。两个直角边的长度都有了。',
        ),
        beat(
          2,
          en ? 'Straight line' : '直线距离',
          '√(' + dx + '² + ' + dy + '²)',
          '≈ ' + distance(other).toFixed(2),
          en
            ? 'The straight path is the hypotenuse. A shorter path means closer vectors in this example.'
            : '用勾股定理求斜边长。在这张示例图里，距离越短，两个词的向量越接近。',
        ),
      ],
    ][step];

  const t = step + progress;
  const move = (a: number, b: number) => ease(phase(t, a, b));
  const map = move(1, 1.3);
  const measure = move(3, 3.25);
  const compare = move(3.66, 3.94);
  const across = move(3, 3.29);
  const down = move(3.33, 3.61);
  const cue = embeddingGuide[lang].steps[step][progress < 0.5 ? 1 : 2];
  return (
    <>
      {beats && <Calculation beats={beats} />}
      <div
        className="foundation-tools"
        role="group"
        aria-label={en ? 'Choose a comparison word' : '选择对比词'}
      >
        <span>{en ? 'Compare cat with' : '用“猫”对比'}</span>
        {[dog, car].map((w) => (
          <button key={w.id} type="button" aria-pressed={other === w} onClick={() => choose(w)}>
            {w[lang]}
          </button>
        ))}
      </div>
      <GuideCanvas label={cue + ' ' + cat[lang] + coords(cat) + ' · ' + other[lang] + coords(other)}>
        <g transform={`translate(${mix(320, 492, map)} 0)`}>
          <text y="31" fontSize="21" fill={muted}>
            {en ? 'Example vectors' : '词向量表 · 示例'}
          </text>
          <g transform={`translate(0 ${69 - 10 * measure})`} fontSize="18" fill={muted}>
            <text x={mix(-104, -58, map)}>{en ? 'Word' : '词'}</text>
            <text x={mix(-13, 1, map)}>{en ? 'ID' : '编号'}</text>
            <text x={mix(103, 69, map)}>{en ? 'Vector' : '向量'}</text>
          </g>
          {words.map((w, i) => {
            const { Icon, color } = w;
            const y = mix(116 + i * 84, 108 + i * 68, map) - measure * (17 + i * 16);
            const width = mix(418, 242, map);
            const focus = w === cat || w === other;
            const light = i === 0 ? move(0, 0.26) : w === other ? move(2, 2.25) : compare;
            const read = i === 0 ? move(0.27, 0.6) : move(0.58, 0.92);
            return (
              <g key={w.id} transform={`translate(0 ${y})`} opacity={focus ? 1 : 0.56 + 0.44 * compare}>
                <rect
                  x={-width / 2}
                  y={-31 + measure * 9}
                  width={width}
                  height={62 - measure * 18}
                  rx="9"
                  fill={board}
                  stroke={focus || compare ? color : grid}
                  strokeWidth="1.7"
                />
                <rect
                  x={-width / 2}
                  y={-31 + measure * 9}
                  width={width * light}
                  height={62 - measure * 18}
                  rx="9"
                  fill={color}
                  fillOpacity=".12"
                />
                <Icon
                  x={mix(-188, -113, map)}
                  y="-13"
                  width="26"
                  height="26"
                  color={color}
                  strokeWidth={1.8}
                />
                <text x={mix(-104, -58, map)} y="8" fontWeight="600" fontSize="22">
                  {w[lang]}
                </text>
                <text x={mix(-13, 1, map)} y="8" fill={muted}>
                  {w.id}
                </text>
                <text
                  x={mix(103, 69, map)}
                  y={8 + (1 - read) * 8}
                  fontWeight="650"
                  fill={color}
                  opacity={read}
                >
                  {coords(w)}
                </text>
                <text x={mix(103, 69, map)} y="8" fill={muted} opacity={1 - read}>
                  ?
                </text>
              </g>
            );
          })}
          <text y="342" fontSize="20" opacity={1 - map} fill={muted}>
            {en ? 'Two numbers for each word' : '每个词对应两个数'}
          </text>
        </g>

        <g opacity={move(1.23, 1.34)}>
          <text x="195" y="31" fill={muted} fontSize="21">
            {en ? 'Word map' : '词向量地图'}
          </text>
          {ticks.map((i) => (
            <g key={i} fill={muted} fontSize="17">
              <path d={`M${px(i)} ${py(0)} V${py(6)}`} stroke={grid} opacity={i ? 0.58 : 1} />
              <text x={px(i)} y="325">
                {i}
              </text>
              {i > 0 && i <= 6 && (
                <>
                  <path d={`M${px(0)} ${py(i)} H${px(8)}`} stroke={grid} opacity=".58" />
                  <text x="28" y={py(i) + 6}>
                    {i}
                  </text>
                </>
              )}
            </g>
          ))}
          <path d={`M${px(0)} ${py(0)} H${px(8)}`} stroke={grid} />
          {[cat, other].map((word, index) => {
            const right = move(index + 1.27, index + 1.61);
            const up = move(index + 1.63, index + 1.94);
            const x = px(word.x * right);
            const y = py(word.y * up);
            const show = index ? move(2.04, 2.26) : map;
            const guide = 1 - move(index + 2, index + 2.18);
            return (
              <g key={index} opacity={show * guide} stroke={word.color} fill="none">
                <path d={`M48 299 H${x} V${y}`} strokeWidth="3" strokeLinecap="round" />
                <path d={`M48 ${y} H${x}`} strokeDasharray="5 6" opacity={up} />
                <circle cx={x} cy={y} r="6" stroke="none" fill={word.color} opacity={1 - up} />
              </g>
            );
          })}
          <g stroke={other.color} strokeDasharray="4 4" strokeWidth="2" fill="none" opacity={1 - compare}>
            <path d={`M${px(cat.x)} ${py(cat.y)} H${px(cat.x + dx * across)} V${py(cat.y - dy * down)}`} />
          </g>
          {[dog, car].map((w) => (
            <line
              key={w.id}
              x1={px(cat.x)}
              y1={py(cat.y)}
              x2={px(w.x)}
              y2={py(w.y)}
              stroke={w.color}
              strokeWidth={w === other ? 4 : 2}
              pathLength="1"
              strokeDasharray="1 1"
              strokeDashoffset={1 - compare}
            />
          ))}
          {words.map((w) => {
            const visible = w === cat ? move(1.82, 1.98) : w === other ? move(2.82, 2.98) : compare;
            return (
              <g key={w.id} transform={`translate(${px(w.x)} ${py(w.y)})`} opacity={visible}>
                <circle r="15" fill={w.color} opacity=".21" />
                <circle r="7" fill={w.color} />
                <text
                  x={w === dog ? -26 : w === car ? 16 : 0}
                  y={w === dog ? 27 : -20}
                  fill={w.color}
                  fontWeight="700"
                  stroke="var(--bg-ground)"
                  strokeWidth="5"
                  paintOrder="stroke"
                >
                  {w[lang]}
                </text>
              </g>
            );
          })}
        </g>
        <g opacity={move(3.25, 3.46)}>
          <text x="492" y="242" fontSize="20" fill={muted}>
            {en ? 'Distance from cat' : '与猫的距离'}
          </text>
          {[dog, car].map((w, i) => (
            <g key={w.id} transform={`translate(0 ${273 + i * 42})`}>
              <text x="396" y="7" fontSize="20">
                {w[lang]}
              </text>
              <rect x="427" y="-8" width="114" height="16" rx="5" fill="var(--hairline)" />
              <rect x="427" y="-8" width={distance(w) * 17 * compare} height="16" rx="5" fill={w.color} />
              <text x="581" y="8" fill={w.color} fontWeight="650" opacity={compare}>
                {distance(w).toFixed(2)}
              </text>
            </g>
          ))}
        </g>
      </GuideCanvas>
    </>
  );
}
