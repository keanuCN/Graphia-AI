import { useState } from 'react';
import {
  ATTENTION_PRESETS,
  computeAttentionMatrix,
  computeKvCacheMemoryGB,
  computeMoeRouting,
  computeRopeVectors,
  MOE_TOKEN_SAMPLES,
  softmax,
} from '../utils/aiMath';
import type { LessonId } from '../data/courses';
import type { Lang } from '../data/i18n';
import { ReasoningScene } from './ReasoningScene';
import './experiments.css';

type Frame = { step: number; lang: Lang };
const percent = (p: number) => (p * 100).toFixed(1) + '%';
const colors = ['#E05A33', '#E8B84B', '#52C49B'];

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

const promptsByLang = {
  zh: [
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
  ],
  en: [
    {
      input: ['Cats', 'love'],
      words: ['eating', 'playing', 'chasing'],
      logits: [2.4, 1.6, 0.6],
      follow: [
        ['fish', 'treats', 'snacks'],
        ['yarn', 'boxes', 'toys'],
        ['lasers', 'birds', 'tails'],
      ],
    },
    {
      input: ['I', 'want', 'to'],
      words: ['travel', 'swim', 'walk'],
      logits: [1.8, 1.5, 1.1],
      follow: [
        ['abroad', 'home', 'north'],
        ['daily', 'lakes', 'oceans'],
        ['home', 'slowly', 'outside'],
      ],
    },
  ],
};

type Story = Frame & { advance: (step: number) => void };

function Generation({ step, advance, lang }: Story) {
  const [example, select] = useState(0);
  const [temp, setTemp] = useState(1);
  const [pointer, draw] = useState(() => Math.random());
  const [first, setFirst] = useState<number | null>(null);

  const prompts = promptsByLang[lang];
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
  const sep = lang === 'en' ? ' ' : '';

  return (
    <>
      <select
        aria-label={lang === 'en' ? 'Switch prompt' : '切换提示词'}
        value={example}
        onChange={(e) => {
          select(+e.target.value);
          setFirst(null);
          draw(Math.random());
        }}
      >
        {prompts.map(({ input: inp }, i) => (
          <option key={i} value={i}>
            {inp.join(sep)}…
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
        <p>{lang === 'en' ? `Input text → ${input.length} tokens` : `输入文本 → ${input.length} 个示例词元`}</p>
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
      {step === 2 && (
        <Slider
          name={lang === 'en' ? 'Temperature' : '温度'}
          min={0.2}
          max={2}
          unit={0.1}
          value={temp}
          change={setTemp}
        />
      )}
      {step === 3 && (
        <div className="sampling">
          <div className="ruler">
            {probs.map((p, i) => (
              <i key={i} style={{ width: percent(p), background: colors[i] }} />
            ))}
            <b style={{ left: percent(pointer) }}>▼</b>
          </div>
          {lang === 'en' ? `Picked "${words[choice]}"` : `抽中「${words[choice]}」`}{' '}
          <button type="button" onClick={() => draw(Math.random())}>
            {lang === 'en' ? 'Sample again' : '再抽一次'}
          </button>
        </div>
      )}
      {step === 4 &&
        (first === null ? (
          <button
            type="button"
            onClick={() => {
              setFirst(choice);
              draw(Math.random());
              advance(1);
            }}
          >
            {lang === 'en' ? 'Generate next token →' : '用新输入再生成一个词 →'}
          </button>
        ) : (
          <p>
            {lang === 'en'
              ? `Two-step output: ${input.join(' ') + ' ' + words[choice]}.`
              : `两轮生成结果：${input.join('') + words[choice]}。`}
          </p>
        ))}
    </>
  );
}

const attentionExamples = ATTENTION_PRESETS.map(({ tokens, qVectors, kVectors, label }) => ({
  tokens,
  label,
  scores: computeAttentionMatrix(qVectors, kVectors).rawScores,
}));

const attentionDisplayByLang = {
  en: [
    { label: 'Coreference: Cat & Mouse', tokens: ['Cat', 'chased', 'mouse', 'because', 'it', 'starved'] },
    { label: 'Technical: MLA Compression', tokens: ['DeepSeek', 'uses', 'MLA', 'to', 'shrink', 'VRAM'] },
  ],
  zh: [
    { label: '指代消解：猫追老鼠', tokens: ['猫', '追', '老鼠', '因为', '它', '饿了'] },
    { label: '技术语句：低秩压缩显存', tokens: ['模型', '用', '低秩', '大幅', '压缩', '显存'] },
  ],
};

const values = [0.8, 0.2, 0.5, 0.1, 0.6, 0.3];

function Attention({ step, lang }: Frame) {
  const [example, select] = useState(0);
  const [q, choose] = useState(4);
  const [causal, setCausal] = useState(true);
  const [temp, setTemp] = useState(1);

  const { scores } = attentionExamples[example];
  const { tokens } = attentionDisplayByLang[lang][example];
  const visible = causal ? q + 1 : tokens.length;
  const probs = softmax(scores[q].slice(0, visible), temp);
  const output = probs.reduce((sum, p, i) => sum + p * values[i], 0);

  return (
    <>
      <div className="experiment-tools">
        <select
          aria-label={lang === 'en' ? 'Switch sentence' : '切换语句'}
          value={example}
          onChange={(e) => {
            select(+e.target.value);
            choose(+e.target.value === 0 ? 4 : 2);
          }}
        >
          {attentionDisplayByLang[lang].map(({ label }, i) => (
            <option value={i} key={label}>
              {label}
            </option>
          ))}
        </select>
        <label>
          <input type="checkbox" checked={causal} onChange={(e) => setCausal(e.target.checked)} />
          {lang === 'en' ? 'Causal Mask' : '因果遮挡'}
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
            <div key={t + i}>
              <button
                type="button"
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
                  ? lang === 'en'
                    ? 'Masked'
                    : '遮挡'
                  : step === 0
                    ? (lang === 'en' ? 'K' : '键') + (i + 1)
                    : step === 1
                      ? scores[q][i].toFixed(2)
                      : percent(probs[i])}
              </small>
              {step === 3 && (
                <small>{i < visible ? (lang === 'en' ? 'V ' : '值 ') + values[i] : '—'}</small>
              )}
            </div>
          ))}
        </div>
      </div>
      {step >= 2 && (
        <Slider
          name={lang === 'en' ? 'Temperature' : '注意力温度'}
          min={0.2}
          max={2}
          unit={0.1}
          value={temp}
          change={setTemp}
        />
      )}
      <p>
        {
          [
            lang === 'en'
              ? `Query "${tokens[q]}" · Visible ${visible} / ${tokens.length}`
              : `当前查询「${tokens[q]}」 · 可见位置 ${visible} / ${tokens.length}`,
            lang === 'en' ? 'Match Score = Q · K / √4' : '匹配分数 = 查询 · 键 / √4',
            lang === 'en' ? 'Weight Sum = 100%' : '权重总和 = 100%',
            (lang === 'en' ? 'Weighted Output = Σ w × V = ' : '加权输出 = Σ 权重 × 值 = ') + output.toFixed(3),
          ][step]
        }
      </p>
    </>
  );
}

function Training({ step, lang }: Frame) {
  const [rate, change] = useState(1.5);
  const p = softmax([-1, 0])[0];
  const z = -1 + rate * (1 - p);
  const after = softmax([z, 0])[0];
  const prob = step >= 3 ? after : p;
  const ctxWord = lang === 'en' ? 'Spring' : '春天';
  const targetWord = lang === 'en' ? 'arrives' : '来了';
  const altWord = lang === 'en' ? 'fades' : '走了';

  return (
    <>
      <div className="tokens">
        <b>{ctxWord}</b> → <b className="chosen">{targetWord}</b>
      </div>
      {step === 0 ? (
        <p>{lang === 'en' ? 'Context → Target Token' : '上下文　→　目标词'}</p>
      ) : (
        <div className="chart">
          {[targetWord, altWord].map((w, i) => (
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
          {lang === 'en' ? 'Loss' : '损失'} = −ln({p.toFixed(3)}) ≈ {(-Math.log(p)).toFixed(3)}
        </p>
      )}
      {step === 3 && (
        <>
          <Slider
            name={lang === 'en' ? 'Learning Rate' : '学习率'}
            min={0.1}
            max={4}
            unit={0.1}
            value={rate}
            change={change}
          />
          <p>
            {lang === 'en' ? `Score z: −1 → ${z.toFixed(2)}` : `目标分数：−1 → ${z.toFixed(2)}`}
          </p>
        </>
      )}
      {step === 4 && (
        <p>
          {lang === 'en' ? 'Loss' : '损失'}：{(-Math.log(p)).toFixed(3)} → {(-Math.log(after)).toFixed(3)}
        </p>
      )}
    </>
  );
}

const moeSamplesLocalized = {
  zh: ['异步函数', '求和公式 ∑ αᵢ·Vᵢ', '桃花潭水', '工具调用()'],
  en: MOE_TOKEN_SAMPLES.map((s) => s.token),
};

const moeExpertsLocalized = {
  zh: ['专 1 代码语法', '专 2 符号数学', '专 3 逻辑推理', '专 4 公式推导', '专 5 中文语境', '专 6 工具规划', '专 7 文学修辞', '专 8 结构输出'],
  en: ['E1 Code Syntax', 'E2 Symbolic Math', 'E3 Logic', 'E4 Formulas', 'E5 Semantics', 'E6 Tool Planning', 'E7 Rhetoric', 'E8 Structure'],
};

function Experts({ step, lang }: Frame) {
  const [sample, choose] = useState(0);
  const [topK, setTopK] = useState(2);
  const [shared, setShared] = useState(false);
  const {
    probabilities,
    selectedIndices: top,
    weights,
  } = computeMoeRouting(MOE_TOKEN_SAMPLES[sample].logits, topK);

  const labels = moeExpertsLocalized[lang];
  const sampleNames = moeSamplesLocalized[lang];

  return (
    <>
      <div className="experiment-tools">
        <select
          value={sample}
          aria-label={lang === 'en' ? 'Input token' : '专家输入'}
          onChange={(e) => choose(+e.target.value)}
        >
          {sampleNames.map((token, i) => (
            <option key={i} value={i}>
              {token}
            </option>
          ))}
        </select>
        {step >= 2 && (
          <label>
            <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />
            {lang === 'en' ? 'Shared Expert' : '共享专家'}
          </label>
        )}
      </div>
      {step >= 2 ? (
        <Slider
          name={lang === 'en' ? 'Top-K' : '激活专家数'}
          min={1}
          max={4}
          value={topK}
          change={setTopK}
        />
      ) : (
        <p>{lang === 'en' ? '↓ Router ↓' : '↓　路由器　↓'}</p>
      )}
      <div className="experts">
        {labels.map((label, i) => {
          const selected = top.includes(i);
          const weight = step === 3 ? weights[i] : probabilities[i];
          return (
            <div key={label} className={step >= 2 ? (selected ? 'lit' : 'off') : ''}>
              {label}
              <b>{!step ? '—' : step === 3 && !selected ? (lang === 'en' ? 'Idle' : '未使用') : percent(weight)}</b>
              {step > 0 && <i className="expert-weight" style={{ width: percent(weight) }} />}
            </div>
          );
        })}
      </div>
      {step === 2 && (
        <p>
          {lang === 'en'
            ? `Active ${topK} / ${labels.length} routed experts${shared ? ' + 1 shared expert' : ''}`
            : `选中 ${topK} / ${labels.length} 个路由专家${shared ? '，另加 1 个共享专家' : ''}`}
        </p>
      )}
      {step === 3 && (
        <div className="expert-output">
          {top.map((i, j) => (
            <span key={i}>
              {j > 0 && '+ '}
              {percent(weights[i])} × {lang === 'en' ? `E${i + 1}` : `专家${i + 1}`}
            </span>
          ))}
          {shared && <span>{lang === 'en' ? '+ Shared Expert' : '+ 共享专家输出'}</span>}
        </div>
      )}
    </>
  );
}

const cacheColors = { mha: '#E05A33', gqa: '#E8B84B', mla: '#52C49B' };
const maxCache = computeKvCacheMemoryGB(128, 'mha');

function Memory({ step, lang }: Frame) {
  const [length, change] = useState(16);
  const standard = computeKvCacheMemoryGB(length, 'mha');
  const compressed = computeKvCacheMemoryGB(length, 'mla');

  const modeNames = {
    zh: { mha: '标准多头', gqa: '分组共享', mla: '低秩压缩' },
    en: { mha: 'MHA', gqa: 'GQA', mla: 'MLA' },
  }[lang];

  return (
    <>
      <Slider
        name={lang === 'en' ? 'Context (K)' : '上下文长度 (K)'}
        min={4}
        max={128}
        unit={4}
        value={length}
        change={change}
      />
      {step === 0 ? (
        <div className="tokens">
          {(lang === 'en'
            ? ['K₁ V₁', 'K₂ V₂', '…', 'Kₙ Vₙ']
            : ['键值₁', '键值₂', '…', '键值ₙ']
          ).map((t) => (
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
                {modeNames[mode]}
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
          <small>
            {lang === 'en' ? `Axis: 0 to ${maxCache} GiB` : `横轴：0 至 ${maxCache} GiB`}
          </small>
        </div>
      )}
      <p>
        {
          [
            lang === 'en'
              ? `${(length * 1024).toLocaleString('en-US')} positions, each caching one K/V pair`
              : `共 ${(length * 1024).toLocaleString('zh-CN')} 个位置，每个位置缓存一组键和值`,
            '2 × 128 × 128 = 32,768',
            '512 + 64 = 576',
            lang === 'en'
              ? `MLA saves ~${(standard - compressed).toFixed(2)} GiB vs MHA`
              : `低秩压缩比标准多头少用约 ${(standard - compressed).toFixed(2)} GiB`,
          ][step]
        }
      </p>
    </>
  );
}

function Rotation({ step, lang }: Frame) {
  const [distance, change] = useState(4);
  const [shift, setShift] = useState(3);
  const [degrees, setDegrees] = useState(18);
  const m = step === 0 ? 0 : step === 3 ? 2 + shift : 2;
  const n = step === 0 ? 0 : m + (step >= 2 ? distance : 4);
  const { angleMDeg, angleNDeg, dotScore } = computeRopeVectors(m, n, degrees);

  return (
    <>
      <svg
        className="compass"
        viewBox="-120 -120 240 240"
        fill="none"
        aria-label={lang === 'en' ? 'Query and Key vectors' : '查询和键的方向'}
      >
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
      <p
        className="font-mono"
        style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}
      >
        <b style={{ color: 'var(--accent-secondary)' }}>
          {lang === 'en' ? `Q pos ${m}` : `查询位置 ${m}`}
        </b>
        <b style={{ color: 'var(--accent-primary)' }}>
          {lang === 'en' ? `K pos ${n}` : `键位置 ${n}`}
        </b>
        <span>
          {lang === 'en' ? 'Dot' : '点积'} {dotScore.toFixed(3)}
        </span>
      </p>
      {step >= 1 && (
        <div className="rotation-tools">
          <Slider
            name={lang === 'en' ? 'Step Angle (°)' : '每步转角 (°)'}
            value={degrees}
            min={3}
            max={30}
            change={setDegrees}
          />
          {step >= 2 && (
            <Slider
              name={lang === 'en' ? 'Distance' : '位置间距'}
              value={distance}
              min={0}
              max={10}
              change={change}
            />
          )}
          {step === 3 && (
            <Slider
              name={lang === 'en' ? 'Common Shift' : '共同平移'}
              value={shift}
              min={0}
              max={10}
              change={setShift}
            />
          )}
        </div>
      )}
    </>
  );
}

export function Scene({ id, step, advance, lang }: Story & { id: LessonId }) {
  switch (id) {
    case 'generation':
      return <Generation step={step} advance={advance} lang={lang} />;
    case 'attention':
      return <Attention step={step} lang={lang} />;
    case 'training':
      return <Training step={step} lang={lang} />;
    case 'moe':
      return <Experts step={step} lang={lang} />;
    case 'mla':
      return <Memory step={step} lang={lang} />;
    case 'rope':
      return <Rotation step={step} lang={lang} />;
    case 'rl':
      return <ReasoningScene step={step} lang={lang} />;
  }
}
