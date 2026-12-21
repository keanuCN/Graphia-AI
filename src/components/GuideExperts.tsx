import { Braces, Calculator, CodeXml, Feather, Languages, Network, Sigma, Wrench } from 'lucide-react';
import { computeMoeRouting, MOE_TOKEN_SAMPLES } from '../utils/aiMath';
import type { Guide } from './guide';
import { type Frame, phase, ease, mix } from './motion';

export const expertsGuide: Guide = {
  zh: {
    question: '读一段代码，模型里的八位“专家”都要上场吗？',
    steps: [
      [
        '看看谁擅长',
        '把模型里的八个处理模块想成八位专家。图里的分工是个比喻。',
        '分派员先看这段代码，再给每位专家打一个匹配分。',
      ],
      [
        '比较匹配度',
        '把八个分数换成占比。柱子越高，说明这次越合适。',
        '看最高的两根柱子：代码排第一，逻辑排第二。',
      ],
      [
        '请两位上场',
        '这次只有两个名额。猜猜哪六位可以休息？',
        '只有代码和逻辑接到任务。其余六位不用做这道题，省了计算。',
      ],
      [
        '合成一个结果',
        '按原来的比例分给这两位：代码约七成，逻辑约三成。',
        '两位各自处理同一段代码，模型再按这个比例混合它们的结果。',
      ],
    ],
    quiz: {
      prompt: '为什么给八位都打分，却能省下计算？',
      choices: ['八位都做，再挑两份', '先选两位，只有它们做'],
      answer: 1,
      why: '打分的是分派员。只有入选的两位才做后面更费力的计算。',
    },
  },
  en: {
    question: 'Do all eight experts need to work on one snippet of code?',
    steps: [
      [
        'Meet the team',
        'Imagine eight parts of the model as experts. Their job titles are just an analogy.',
        'A router reads the snippet and scores how well each expert fits.',
      ],
      [
        'Compare the fit',
        'Turn the eight scores into shares. Taller bars mean a closer match.',
        'Look for the two tallest bars. Code comes first, then Logic.',
      ],
      [
        'Pick two',
        'Only two spots are open. Can you tell which six will sit this one out?',
        'Only Code and Logic get the job. Skipping the other six saves work.',
      ],
      [
        'Blend the results',
        'Split the whole vote between the two: about 70% for Code and 30% for Logic.',
        'Both process the same input. The model blends their results using these shares.',
      ],
    ],
    quiz: {
      prompt: 'How does scoring all eight still save work?',
      choices: ['Run all eight, then pick two', 'Pick two, then run only those'],
      answer: 1,
      why: 'The router scores the team. Only the two selected experts do the heavier work.',
    },
  },
};

const names = {
  zh: ['代码', '数学', '逻辑', '公式', '中文', '工具', '修辞', '结构'],
  en: ['Code', 'Math', 'Logic', 'Rules', 'Text', 'Tools', 'Style', 'Form'],
};
const icons = [CodeXml, Calculator, Network, Sigma, Languages, Wrench, Feather, Braces];
const blue = 'var(--accent-primary-ink)';
const mint = 'var(--accent-tertiary)';
const line = 'var(--hairline-strong)';
const input = MOE_TOKEN_SAMPLES[0];
const { probabilities, selectedIndices, weights } = computeMoeRouting(input.logits, 2);
const [first] = selectedIndices;
const percent = (p: number) => (p * 100).toFixed(1) + '%';

function Signal({ path, amount, color }: { path: string; amount: number; color: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={path} stroke={line} strokeWidth={2} />
      <path
        d={path}
        stroke={color}
        strokeWidth={3}
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - amount}
      />
      {amount > 0 && amount < 1 && (
        <path
          d={path}
          stroke={color}
          strokeWidth={10}
          pathLength={1}
          strokeDasharray=".001 1"
          strokeDashoffset={-amount}
        />
      )}
    </g>
  );
}

export function GuideExperts({ lang, step, progress }: Frame) {
  const en = lang === 'en';
  const t = step + progress;
  const move = (a: number, b: number) => ease(phase(t, a, b));
  const read = move(0, 0.33);
  const scored = move(1, 1.18);
  const pair = move(2.48, 2.87);
  const rescale = move(3, 3.42);
  const blend = move(3.64, 3.96);

  return (
    <g>
      <rect x={201} y={8} width={238} height={54} rx={10} fill="var(--bg-elevated)" stroke={line} />
      <CodeXml x={228} y={20} size={30} color={mint} />
      <text x={345} y={44} fontWeight={600} fontSize={25}>
        {en ? input.token : '异步函数'}
      </text>
      {scored < 1 && (
        <g opacity={1 - scored}>
          <Signal path="M320 62V115" amount={read} color={mint} />
          <rect
            x={237}
            y={115}
            width={166}
            height={51}
            rx={10}
            fill="var(--bg-elevated)"
            stroke={read === 1 ? mint : line}
            strokeWidth={2}
          />
          <text x={320} y={149}>
            {en ? 'Router' : '分派员'}
          </text>
        </g>
      )}

      {icons.map((Icon, i) => {
        const rank = selectedIndices.indexOf(i);
        const active = rank >= 0;
        const color = active ? (rank === 0 ? mint : blue) : 'var(--fg-muted)';
        const score = move(0.32 + i * 0.06, 0.55 + i * 0.06);
        const pick = active ? move(2 + rank * 0.22, 2.22 + rank * 0.22) : 0;
        const height =
          (probabilities[i] / probabilities[first]) * 118 * move(1.12 + i * 0.03, 1.66 + i * 0.03);
        const x = 54 + 76 * i;
        const seat = rank === 0 ? 174 : 466;
        const width = mix(68, 202, pair);
        const share = mix(probabilities[i], weights[i], rescale);
        const start = rank === 0 ? 86 : 554 - weights[i] * 468;
        const portion = weights[i] * 468 * blend;
        return (
          <g key={i} opacity={active ? 1 : 1 - move(2.32, 2.54)}>
            {scored < 1 && (
              <g opacity={1 - scored}>
                <Signal path={`M320 166 C320 205 ${x} 191 ${x} 239`} amount={score} color={blue} />
              </g>
            )}
            <g opacity={1 - move(2.4, 2.56)}>
              <rect x={x - 21} y={226 - height} width={42} height={height} rx={4} fill={color} />
              {active && (
                <text x={x} y={211 - height} fontSize={21} fontWeight={650} opacity={move(1.48, 1.8)}>
                  {percent(probabilities[i])}
                </text>
              )}
            </g>
            {active && pair > 0 && (
              <g opacity={pair}>
                <Signal
                  path={`M320 62 C320 98 ${seat} 77 ${seat} 114`}
                  amount={move(2.72, 2.98)}
                  color={color}
                />
                <g opacity={move(3.32, 3.42)}>
                  <Signal path={`M${seat} 222 V278`} amount={move(3.42, 3.69)} color={color} />
                </g>
                <rect x={mix(seat, start, blend)} y={278} width={portion} height={25} fill={color} />
              </g>
            )}
            <g transform={`translate(${mix(x, seat, pair)},${mix(239, 114, pair)})`}>
              <rect
                x={-width / 2}
                width={width}
                height={mix(91, 108, pair)}
                rx={10}
                fill="var(--bg-elevated)"
                stroke={line}
              />
              <rect
                x={-width / 2}
                width={width}
                height={mix(91, 108, pair)}
                rx={10}
                fill={color}
                fillOpacity={0.1}
                stroke={color}
                strokeWidth={3}
                opacity={pick}
              />
              <Icon
                x={-15 - 40 * pair}
                y={14}
                size={30}
                color={pick > 0 ? color : blue}
                opacity={0.48 + 0.52 * score}
              />
              <text
                x={20 * pair}
                y={mix(74, 37, move(2.74, 2.85))}
                fontSize={mix(21, 24, pair)}
                fontWeight={550}
              >
                {names[lang][i]}
              </text>
              {active && (
                <text y={85} fontSize={33} fontWeight={650} opacity={move(2.82, 2.94)}>
                  {percent(share)}
                </text>
              )}
            </g>
          </g>
        );
      })}
      <text x={320} y={342} opacity={blend}>
        {en ? 'One blended result' : '合成一份结果'}
      </text>
    </g>
  );
}
