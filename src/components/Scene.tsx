import { useState } from 'react';
import {
  ATTENTION_PRESETS,
  computeAttentionMatrix,
  computeKvCacheMemoryGB,
  computeMoeRouting,
  computeRopeVectors,
  MOE_TOKEN_SAMPLES,
  MOE_EXPERT_LABELS,
  softmax,
} from '../utils/aiMath';
import type { LessonId } from '../data/courses';
import { ReasoningScene } from './ReasoningScene';
import './experiments.css';

type Frame = { step: number };
const percent = (p: number) => (p * 100).toFixed(1) + '%';

function Slider({
  name,
  value,
  change,
  min,
  max,
  unit = 1,
}: {
  name: string;
  value: number;
  change: (n: number) => void;
  min: number;
  max: number;
  unit?: number;
}) {
  return (
    <label className="slider">
      {name}
      <input
        aria-label={name}
        type="range"
        value={value}
        min={min}
        max={max}
        step={unit}
        onChange={(e) => change(+e.target.value)}
      />
      <b>{value}</b>
    </label>
  );
}

const prompts = [
  {
    input: ['小猫', '喜欢'],
    words: ['吃', '玩', '追'],
    logits: [2.4, 1.6, 0.6],
    follow: [
      ['小鱼', '猫粮', '零食'],
      ['毛线', '纸箱', '玩具'],
      ['光点', '蝴蝶', '尾巴'],
    ],
  },
  {
    input: ['我', '想', '去'],
    words: ['北京', '海边', '公园'],
    logits: [1.8, 1.5, 1.1],
    follow: [
      ['旅游', '上学', '看雪'],
      ['游泳', '散步', '拍照'],
      ['散步', '跑步', '赏花'],
    ],
  },
];
type Story = Frame & { advance: (step: number) => void };
function Generation({ step, advance }: Story) {
  const [example, select] = useState(0);
  const [temp, setTemp] = useState(1);
  const [pointer, draw] = useState(() => Math.random());
  const [first, setFirst] = useState<number | null>(null);
  const prompt = prompts[example];
  const input = first === null ? prompt.input : [...prompt.input, prompt.words[first]];
  const words = first === null ? prompt.words : prompt.follow[first];
  const logits =
    first === null
      ? prompt.logits
      : [
          [2, 0.5, 0.1],
          [1.3, 1.1, 0.3],
          [2.5, 2, 0.5],
        ][first];
  const probs = softmax(logits, temp);
  const choice = pointer < probs[0] ? 0 : pointer < probs[0] + probs[1] ? 1 : 2;
  return (
    <>
      <select
        aria-label="切换提示词"
        value={example}
        onChange={(e) => {
          select(+e.target.value);
          setFirst(null);
          draw(Math.random());
        }}
      >
        {prompts.map(({ input }, i) => (
          <option key={i} value={i}>
            {input.join('')}…
          </option>
        ))}
      </select>
      <div className="tokens">
        {input.map((t, i) => (
          <b key={t} style={{ animationDelay: i * 90 + 'ms' }}>
            {t}
          </b>
        ))}
        <b className="chosen" key={step === 4 ? 'result' : 'pending'}>
          {step === 4 ? words[choice] : '?'}
        </b>
      </div>
      {step === 0 ? (
        <p>输入文本 → {input.length} 个示例 Token</p>
      ) : (
        <div className="chart">
          {words.map((w, i) => (
            <div key={w} className="bar-row">
              {w}
              <div>
                <i style={{ width: percent(step === 1 ? logits[i] / 3 : probs[i]), background: colors[i] }} />
              </div>
              <b>{step === 1 ? logits[i].toFixed(1) : percent(probs[i])}</b>
            </div>
          ))}
        </div>
      )}
      {step === 2 && <Slider name="温度" min={0.2} max={2} unit={0.1} value={temp} change={setTemp} />}
      {step === 3 && (
        <div className="sampling">
          <div className="ruler">
            {probs.map((p, i) => (
              <i key={i} style={{ width: percent(p), background: colors[i] }} />
            ))}
            <b style={{ left: percent(pointer) }}>▼</b>
          </div>
          抽中「{words[choice]}」 <button onClick={() => draw(Math.random())}>再抽一次</button>
        </div>
      )}
      {step === 4 &&
        (first === null ? (
          <button
            onClick={() => {
              setFirst(choice);
              draw(Math.random());
              advance(1);
            }}
          >
            用新输入再生成一个词 →
          </button>
        ) : (
          <p>两轮生成结果：{input.join('') + words[choice]}。</p>
        ))}
    </>
  );
}
const colors = ['#E05A33', '#E8B84B', '#52C49B'];

const attentionExamples = ATTENTION_PRESETS.map(({ tokens, qVectors, kVectors, label }) => ({
  tokens,
  label,
  scores: computeAttentionMatrix(qVectors, kVectors).rawScores,
}));
const values = [0.8, 0.2, 0.5, 0.1, 0.6, 0.3];
function Attention({ step }: Frame) {
  const [example, select] = useState(0);
  const [q, choose] = useState(4);
  const [causal, setCausal] = useState(true);
  const [temp, setTemp] = useState(1);
  const { tokens, scores } = attentionExamples[example];
  // Mask before softmax: future positions must not take any probability mass.
  const visible = causal ? q + 1 : tokens.length;
  const probs = softmax(scores[q].slice(0, visible), temp);
  const output = probs.reduce((sum, p, i) => sum + p * values[i], 0);
  return (
    <>
      <div className="experiment-tools">
        <select
          aria-label="切换语句"
          value={example}
          onChange={(e) => {
            select(+e.target.value);
            choose(+e.target.value === 0 ? 4 : 2);
          }}
        >
          {attentionExamples.map(({ label }, i) => (
            <option value={i} key={label}>
              {label}
            </option>
          ))}
        </select>
        <label>
          <input type="checkbox" checked={causal} onChange={(e) => setCausal(e.target.checked)} />
          因果遮挡
        </label>
      </div>
      <div className="attention-map">
        <svg viewBox="0 0 600 124" aria-hidden>
          {probs.map((p, i) => {
            const start = 50 + q * 100,
              end = 50 + i * 100;
            return (
              <path
                key={example + '-' + q + '-' + i}
                d={
                  i === q
                    ? `M${start - 10} 121c-60 -96 80 -96 20 0`
                    : `M${start} 121 Q${(start + end) / 2} ${90 - Math.abs(q - i) * 40} ${end} 121`
                }
                fill="none"
                stroke={step >= 2 ? 'var(--accent-secondary)' : 'var(--accent-primary)'}
                strokeWidth={step >= 2 ? 2 + p * 16 : 2.5}
                opacity={step >= 2 ? 0.35 + p * 0.65 : 0.72}
              />
            );
          })}
        </svg>
        <div>
          {tokens.map((t, i) => (
            <div key={t}>
              <button
                aria-label={t}
                aria-pressed={q === i}
                onClick={() => choose(i)}
                data-long={t.length > 5 || undefined}
                className={i >= visible ? 'masked' : ''}
              >
                <span>{t.replace(/([a-z])([A-Z])/g, '$1\u200b$2')}</span>
              </button>
              <small>
                {i >= visible
                  ? '遮挡'
                  : step === 0
                    ? 'K' + (i + 1)
                    : step === 1
                      ? scores[q][i].toFixed(2)
                      : percent(probs[i])}
              </small>
              {step === 3 && <small>{i < visible ? 'V ' + values[i] : '—'}</small>}
            </div>
          ))}
        </div>
      </div>
      {step >= 2 && <Slider name="注意力温度" min={0.2} max={2} unit={0.1} value={temp} change={setTemp} />}
      <p>
        {
          [
            `查询「${tokens[q]}」 · 可见位置 ${visible} / ${tokens.length}`,
            '匹配分数 = Q · K / √4',
            '权重总和 = 100%',
            '加权输出 = Σ 权重 × V = ' + output.toFixed(3),
          ][step]
        }
      </p>
    </>
  );
}

function Training({ step }: Frame) {
  const [rate, change] = useState(1.5);
  const p = softmax([-1, 0])[0];
  const z = -1 + rate * (1 - p);
  const after = softmax([z, 0])[0];
  const prob = step >= 3 ? after : p;
  return (
    <>
      <div className="tokens">
        <b>春天</b> → <b className="chosen">来了</b>
      </div>
      {step === 0 ? (
        <p>上下文　→　目标词</p>
      ) : (
        <div className="chart">
          {['来了', '走了'].map((w, i) => (
            <div className="bar-row" key={w}>
              {w}
              <div>
                <i
                  style={{
                    width: percent(i ? 1 - prob : prob),
                    background: i ? 'var(--fg-dim)' : 'var(--accent-primary)',
                  }}
                />
              </div>
              <b>{percent(i ? 1 - prob : prob)}</b>
            </div>
          ))}
        </div>
      )}
      {step === 2 && (
        <p>
          损失 = −ln({p.toFixed(3)}) ≈ {(-Math.log(p)).toFixed(3)}
        </p>
      )}
      {step === 3 && (
        <>
          <Slider name="学习率" min={0.1} max={4} unit={0.1} value={rate} change={change} />
          <p>分数 z：−1 → {z.toFixed(2)}</p>
        </>
      )}
      {step === 4 && (
        <p>
          损失：{(-Math.log(p)).toFixed(3)} → {(-Math.log(after)).toFixed(3)}
        </p>
      )}
    </>
  );
}

function Experts({ step }: Frame) {
  const [sample, choose] = useState(0);
  const [topK, setTopK] = useState(2);
  const [shared, setShared] = useState(false);
  const {
    probabilities,
    selectedIndices: top,
    weights,
  } = computeMoeRouting(MOE_TOKEN_SAMPLES[sample].logits, topK);
  return (
    <>
      <div className="experiment-tools">
        <select value={sample} aria-label="专家输入" onChange={(e) => choose(+e.target.value)}>
          {MOE_TOKEN_SAMPLES.map(({ token }, i) => (
            <option key={i} value={i}>
              {token}
            </option>
          ))}
        </select>
        {step >= 2 && (
          <label>
            <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />
            共享专家
          </label>
        )}
      </div>
      {step >= 2 ? (
        <Slider name="Top-K" min={1} max={4} value={topK} change={setTopK} />
      ) : (
        <p>↓　路由器　↓</p>
      )}
      <div className="experts">
        {MOE_EXPERT_LABELS.map((label, i) => {
          const selected = top.includes(i);
          const weight = step === 3 ? weights[i] : probabilities[i];
          return (
            <div key={label} className={step >= 2 ? (selected ? 'lit' : 'off') : ''}>
              {label}
              <b>{!step ? '—' : step === 3 && !selected ? '未使用' : percent(weight)}</b>
              {step > 0 && <i className="expert-weight" style={{ width: percent(weight) }} />}
            </div>
          );
        })}
      </div>
      {step === 2 && (
        <p>
          选中 {topK} / {MOE_EXPERT_LABELS.length} 个路由专家{shared && '，另加 1 个共享专家'}
        </p>
      )}
      {step === 3 && (
        <div className="expert-output">
          {top.map((i, j) => (
            <span key={i}>
              {j > 0 && '+ '}
              {percent(weights[i])} × E{i + 1}
            </span>
          ))}
          {shared && <span>+ 共享专家输出</span>}
        </div>
      )}
    </>
  );
}

const cacheColors = { mha: '#E05A33', gqa: '#E8B84B', mla: '#52C49B' };
const maxCache = computeKvCacheMemoryGB(128, 'mha');
function Memory({ step }: Frame) {
  const [length, change] = useState(16);
  const standard = computeKvCacheMemoryGB(length, 'mha');
  const compressed = computeKvCacheMemoryGB(length, 'mla');
  return (
    <>
      <Slider name="上下文 (K)" min={4} max={128} unit={4} value={length} change={change} />
      {step === 0 ? (
        <div className="tokens">
          {['K₁ V₁', 'K₂ V₂', '…', 'Kₙ Vₙ'].map((t) => (
            <b key={t}>{t}</b>
          ))}
        </div>
      ) : (
        <div className="chart memory">
          {(['mha', 'gqa', 'mla'] as const).map((mode) => {
            if ((mode === 'gqa' && step < 3) || (mode === 'mla' && step < 2)) return null;
            const amount = computeKvCacheMemoryGB(length, mode);
            return (
              <div className="bar-row" key={mode}>
                {mode.toUpperCase()}
                <div>
                  <i
                    style={{
                      width: (100 * amount) / maxCache + '%',
                      minWidth: 1,
                      background: cacheColors[mode],
                    }}
                  />
                </div>
                <b>{amount.toFixed(2)} GiB</b>
              </div>
            );
          })}
          <small>横轴：0 至 {maxCache} GiB</small>
        </div>
      )}
      <p>
        {
          [
            `共 ${(length * 1024).toLocaleString('zh-CN')} 个位置，每个位置缓存一组键和值`,
            '2 × 128 × 128 = 32,768',
            '512 + 64 = 576',
            `MLA 比 MHA 少用约 ${(standard - compressed).toFixed(2)} GiB`,
          ][step]
        }
      </p>
    </>
  );
}

function Rotation({ step }: Frame) {
  const [distance, change] = useState(4);
  const [shift, setShift] = useState(3);
  const [degrees, setDegrees] = useState(18);
  const m = step === 0 ? 0 : step === 3 ? 2 + shift : 2;
  const n = step === 0 ? 0 : m + (step >= 2 ? distance : 4);
  const { angleMDeg, angleNDeg, dotScore } = computeRopeVectors(m, n, degrees);
  return (
    <>
      <svg className="compass" viewBox="-120 -120 240 240" fill="none" aria-label="查询和键的方向">
        <circle r="102" stroke="currentColor" opacity=".4" strokeDasharray="4 5" />
        <path d="M-115 0H115M0-115V115" stroke="currentColor" opacity=".3" />
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d="M94 0H102"
            transform={'rotate(' + i * 30 + ')'}
            stroke="currentColor"
            opacity=".4"
          />
        ))}
        {[angleMDeg, angleNDeg + 15].map((deg, i) => (
          <g
            key={i}
            style={{ transform: 'rotate(-' + deg + 'deg)', transition: 'transform .6s' }}
            fill={i === 0 ? 'var(--accent-secondary)' : 'var(--accent-primary)'}
          >
            <rect width="86" height="4" y="-2" />
            <path d="M82-7 100 0 82 7Z" />
          </g>
        ))}
      </svg>
      <p className="font-mono" style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <b style={{ color: 'var(--accent-secondary)' }}>Q 位置 {m}</b>
        <b style={{ color: 'var(--accent-primary)' }}>K 位置 {n}</b>
        <span>点积 {dotScore.toFixed(3)}</span>
      </p>
      {step >= 1 && (
        <div className="rotation-tools">
          <Slider name="每步转角 (°)" value={degrees} min={3} max={30} change={setDegrees} />
          {step >= 2 && <Slider name="位置间距" value={distance} min={0} max={10} change={change} />}
          {step === 3 && <Slider name="共同平移" value={shift} min={0} max={10} change={setShift} />}
        </div>
      )}
    </>
  );
}

export function Scene({ id, step, advance }: Story & { id: LessonId }) {
  switch (id) {
    case 'generation':
      return <Generation step={step} advance={advance} />;
    case 'attention':
      return <Attention step={step} />;
    case 'training':
      return <Training step={step} />;
    case 'moe':
      return <Experts step={step} />;
    case 'mla':
      return <Memory step={step} />;
    case 'rope':
      return <Rotation step={step} />;
    case 'rl':
      return <ReasoningScene step={step} />;
  }
}
