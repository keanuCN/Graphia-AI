import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, Columns2, Pause, Play, RotateCcw, Table2 } from 'lucide-react';
import { Select } from './Select';
import type { Lang } from '../data/i18n';
import { models, type ModelId } from '../data/models';
import { ease, phase } from './motion';
import './models.css';

type Plate = (typeof models)[number];
type Frame = { en: boolean; t: number };
const accent = 'var(--mx-color)',
  ink = 'var(--fg-primary)',
  muted = 'var(--fg-muted)',
  panel = 'var(--bg-panel)';
const series = (n: number) => Array.from({ length: n }, (_, i) => i);
const selected = [35, 107, 155, 168, 216, 253, 332, 391, 461, 492, 532, 563, 659, 760, 824, 877];

function Wire({ d, p }: { d: string; p: number }) {
  return (
    <g fill="none" strokeWidth="1.6">
      <path d={d} stroke="var(--hairline-strong)" strokeDasharray="4 4" />
      <path
        d={d}
        pathLength={1}
        stroke={accent}
        strokeDasharray="1 1"
        strokeDashoffset={1 - p}
        opacity=".8"
      />
      {p > 0 && p < 1 && (
        <path
          d={d}
          pathLength={1}
          stroke={ink}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray=".04 1"
          strokeDashoffset={-p * 0.96}
        />
      )}
    </g>
  );
}

function Routing({ en, t }: Frame) {
  const rank = ease(phase(t, 1, 1.9));
  const mix = phase(t, 2, 3);
  return (
    <>
      <defs>
        <pattern id="mx-experts" width="6" height="4" patternUnits="userSpaceOnUse">
          <rect width="4.4" height="2.6" fill={muted} opacity=".56" />
        </pattern>
      </defs>
      <Wire d="M20 78H96" p={phase(t, 0, 0.35)} />
      <rect x={94} y={58} width={64} height={40} fill={panel} stroke={accent} />
      <text x={126} y={83}>
        {en ? 'Gate' : '路由'}
      </text>
      <g transform="translate(192 22)">
        <rect width="192" height="112" fill="url(#mx-experts)" />
        <rect x={0} width={192 * phase(t, 0.36, 1)} height="112" fill={accent} opacity=".09" />
        {t < 1 && <rect x={192 * phase(t, 0.36, 1)} width="2" height="112" fill={accent} />}
        {selected.map((index, i) => (
          <rect
            key={i}
            x={(index % 32) * 6}
            y={Math.floor(index / 32) * 4}
            height={4}
            width={6}
            fill={accent}
            opacity={0.18 + 0.82 * phase(rank * 16, i, i + 1)}
          />
        ))}
      </g>
      {series(6).map((i) => (
        <g key={i}>
          <Wire d={'M158 78 Q168 ' + (29 + i * 20) + ' 190 ' + (29 + i * 20)} p={phase(t, 0.28, 0.58)} />
          <Wire
            d={'M388 ' + (29 + i * 20) + ' Q425 ' + (29 + i * 20) + ' 444 78'}
            p={phase(mix, i * 0.06, 0.64 + i * 0.06)}
          />
        </g>
      ))}
      <circle cx={466} cy={78} r={22} fill={panel} stroke={mix > 0.6 ? accent : muted} />
      <text x={466} y={85} fontSize="23">
        Σ
      </text>
      <text x={110} y={134} fill={muted}>
        Token
      </text>
      <text x={288} y={157} fill={accent}>
        {Math.floor(rank * 16)} / 896
      </text>
      <text x={466} y={134} fill={muted}>
        {en ? 'Mix' : '加权'}
      </text>
    </>
  );
}

function Compression({ en, t }: Frame) {
  return (
    <>
      {series(24).map((i) => (
        <rect
          key={i}
          x={28 + (i % 6) * 14}
          y={56 + Math.floor(i / 6) * 13}
          width={10}
          height={9}
          fill={accent}
          opacity={0.22 + phase(t * 27, i, i + 3) * 0.78}
        />
      ))}
      <text x={69} y={134} fill={muted}>
        {en ? 'History' : '历史缓存'}
      </text>
      {[0, 1].map((row) => {
        const y = row ? 121 : 43;
        const count = row ? 4 : 12;
        return (
          <g key={row}>
            <Wire d={'M115 81 C170 81 150 ' + y + ' 214 ' + y} p={phase(t, 0.63, 1.33)} />
            <text x={185} y={y - 14}>
              {' '}
              {row ? 'HCA' : 'CSA'}{' '}
            </text>
            {series(count).map((i) => {
              const item = row || [1, 6, 9].includes(i);
              const level = phase(((t - 1.15) * count) / 0.74, i, i + 1);
              return (
                <rect
                  key={i}
                  x={220 + (i * 144) / count}
                  y={y - 13}
                  width={144 / count - 4}
                  height={26}
                  fill={item && t > 2 ? accent : ink}
                  opacity={(0.16 + 0.7 * level) * (item ? 1 : 1 - 0.84 * phase(t, 2, 2.4))}
                />
              );
            })}
            <Wire d={'M370 ' + y + 'H425'} p={phase(t, 2.2, 2.85)} />
            <text x={464} y={y + 5} fill={t > 2 ? accent : muted}>
              {row ? (en ? 'All' : '全读') : en ? 'Top-k' : '选读'}
            </text>
          </g>
        );
      })}
    </>
  );
}

function Video({ en, t }: Frame) {
  const frames = [0, 10, 20, 30];
  const pass = phase(t, 0.1, 0.92);
  return (
    <>
      {frames.map((second, i) => (
        <g
          key={i}
          transform={'translate(' + (12 + i * 58) + ' 46)'}
          opacity={0.32 + 0.68 * phase(pass * 4, i, i + 1)}
        >
          <rect width={52} height={65} fill={panel} stroke="var(--hairline-strong)" />
          <rect x={19} y={8} width={14} height={32} fill="var(--bg-ground)" />
          {[0, 1].map((l) => (
            <circle
              key={l}
              cx={26}
              cy={17 + 14 * l}
              r={5}
              fill={l ? 'var(--signal-pass)' : 'var(--signal-fail)'}
              opacity={l === Number(second >= 12) ? 1 : 0.16}
            />
          ))}
          <text x={26} y={57} fontSize="13">
            {second}s
          </text>
        </g>
      ))}
      <rect x={8 + pass * 232} y={42} height={73} width={2} fill={accent} />
      <path d="M70 41V32H182V41" stroke={accent} fill="none" opacity={phase(t, 1, 1.8)} />
      <text x={126} y={138} fill={muted}>
        {en ? 'Video frames' : '相邻视频帧'}
      </text>
      <Wire d="M249 79H301" p={phase(t, 0.88, 1.56)} />
      {series(4).map((i) => (
        <rect
          key={i}
          x={290 + i * 8}
          y={48 + 5 * i}
          width={16}
          height={58 - i * 10}
          fill={accent}
          opacity={0.17 + 0.65 * phase((t - 1) * 4, i, i + 1)}
          stroke={panel}
        />
      ))}
      <Wire d="M334 79H394" p={phase(t, 1.72, 2.35)} />
      <circle cx={437} cy={79} r={42} fill={panel} stroke={accent} />
      <path d="M467 109l18 18" stroke={accent} strokeWidth={4} />
      <text x={437} y={86} fontSize="20" fill={t >= 2.64 ? 'var(--signal-pass)' : ink}>
        {t < 2 ? '10–20' : (10 + 2 * ease(phase(t, 2, 2.64))).toFixed(1) + 's'}
      </text>
      <text x={437} y={147} fill={muted}>
        {en ? 'Revisit' : '局部回看'}
      </text>
    </>
  );
}

function Team({ en, t }: Frame) {
  const tasks = en ? ['UI', 'Data', 'Tests'] : ['界面检查', '数据检查', '回归测试'];
  return (
    <>
      <rect x={18} y={52} width={103} height={44} fill={panel} stroke={accent} />
      <text x={69} y={79}>
        {en ? 'Lead agent' : '主智能体'}
      </text>
      {tasks.map((task, i) => {
        const y = 28 + i * 46;
        return (
          <g key={task}>
            <Wire d={'M121 74C169 74 163 ' + y + ' 209 ' + y} p={phase(t, i * 0.13, 0.66 + i * 0.13)} />
            <rect x={209} y={y - 18} width={102} height={36} fill={panel} stroke={muted} />
            <rect
              x={209}
              y={y + 14}
              width={102 * phase(t, 1 + 0.12 * i, 1.62 + 0.12 * i)}
              height={4}
              fill={accent}
            />
            <text x={260} y={y + 4}>
              {task}
            </text>
            <Wire
              d={'M311 ' + y + ' C358 ' + y + ' 355 74 406 74'}
              p={phase(t, 1.61 + 0.12 * i, 2.18 + 0.1 * i)}
            />
          </g>
        );
      })}
      <rect x={406} y={52} width={92} height={44} fill={panel} stroke={accent} />
      <text x={452} y={79}>
        {en ? 'Verify' : '验证修改'}
      </text>
      <Wire d="M452 96V152H69V96" p={phase(t, 2.37, 3)} />
    </>
  );
}

function Budget({ en, t }: Frame) {
  const sizes = [800000, 40000, 20000];
  const colors = [accent, 'var(--accent-secondary)', 'var(--accent-tertiary)'];
  const labels = en ? ['Input', 'Thinking', 'Output'] : ['输入', '思考', '回答'];
  const window = 1048576;
  const values = sizes.map((n, i) => Math.round(n * ease(phase(t, i, i + 1))));
  const left = window - values.reduce((a, b) => a + b, 0);
  return (
    <>
      <text x={20} y={33} textAnchor="start" fill={muted}>
        1,048,576 tokens
      </text>
      <text x={500} y={33} textAnchor="end">
        {en ? 'Free: ' : '剩余：'}
        {left.toLocaleString('en-US')}
      </text>
      <rect x={20} y={50} width={480} height={43} stroke="var(--hairline-strong)" fill={panel} />
      {values.map((n, i) => (
        <g key={i} fill={colors[i]}>
          <rect
            x={20 + (480 * values.slice(0, i).reduce((a, b) => a + b, 0)) / window}
            y={50}
            width={(480 * n) / window}
            height={43}
          />
          <rect x={20 + i * 170} y={120} width={9} height={9} />
          <text x={37 + i * 170} y={131} fill={ink} textAnchor="start">
            {labels[i]} {n.toLocaleString('en-US')}
          </text>
        </g>
      ))}
    </>
  );
}

const diagrams = { routing: Routing, compression: Compression, video: Video, team: Team, budget: Budget };
const duration = 18;
function Diagram({ model, lang, t }: { model: Plate; lang: Lang; t: number }) {
  const View = diagrams[model.diagram];
  const step = Math.min(2, Math.floor(t));
  return (
    <div className="model-plate">
      <div className="model-caption">
        <b>{model.technique[lang]}</b>
        <a href={'#glossary/' + model.glossary[0]}>
          <BookOpen size={13} />
          {model.glossary[1][lang]}
        </a>
      </div>
      <h3>{model.question[lang]}</h3>
      <svg
        className="model-figure"
        viewBox="0 0 520 166"
        fill="currentColor"
        fontSize="16"
        textAnchor="middle"
        aria-hidden
      >
        <View t={t} en={lang === 'en'} />
      </svg>
      <p>
        <b>{step + 1}/3</b>
        {model.steps[step][lang]}
      </p>
    </div>
  );
}

function Sources({ model, lang }: { model: Plate; lang: Lang }) {
  return (
    <div className="model-links">
      {model.sources.map(([label, url]) => (
        <a key={url} href={url} target="_blank" rel="noreferrer">
          {label[lang]}
          <ArrowUpRight size={13} />
        </a>
      ))}
    </div>
  );
}

function PairDemo({ pair, lang }: { pair: Plate[]; lang: Lang }) {
  const en = lang === 'en';
  const [seconds, seek] = useState(0);
  const [running, setRunning] = useState(false);
  const playing = running && seconds < duration;
  useEffect(() => {
    if (!playing) return;
    let last = performance.now(),
      id = 0;
    const frame = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - last)) * 0.001;
      last = now;
      seek((v) => Math.min(duration, v + dt));
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [playing]);
  const ended = seconds >= duration;
  const title = playing
    ? en
      ? 'Pause'
      : '暂停'
    : ended
      ? en
        ? 'Replay'
        : '重播'
      : en
        ? 'Play both'
        : '同步播放';
  return (
    <>
      <div className="model-screen">
        {pair.map((m) => (
          <Diagram key={m.id} model={m} lang={lang} t={(3 * seconds) / duration} />
        ))}
      </div>
      <div className="model-transport">
        <button
          className="model-play"
          type="button"
          onClick={() => {
            if (ended) seek(0);
            setRunning(!playing);
          }}
        >
          {playing ? <Pause size={15} /> : ended ? <RotateCcw size={15} /> : <Play size={15} />}
          {title}
        </button>
        <div className="model-seek-wrap">
          <div className="model-seek-track" aria-hidden="true">
            <span className="model-seek-fill" style={{ width: `${(seconds / duration) * 100}%` }} />
            <i style={{ left: '33.333%' }} />
            <i style={{ left: '66.667%' }} />
          </div>
          <input
            aria-label={en ? 'Demo position' : '对比动画进度'}
            className="model-seek"
            min={0}
            max={duration}
            step={0.05}
            value={seconds}
            type="range"
            onChange={(e) => {
              setRunning(false);
              seek(e.currentTarget.valueAsNumber);
            }}
          />
        </div>
        <span>
          0:{String(Math.floor(seconds)).padStart(2, '0')} / 0:{duration}
        </span>
      </div>
    </>
  );
}

export function Models({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  const [all, setAll] = useState(false);
  const [pair, setPair] = useState([models[0], models[1]]);
  const pick = (slot: number, id: ModelId) => {
    const next = models.find((m) => m.id === id);
    if (!next) return;
    if (pair[1 - slot] === next) setPair([pair[1], pair[0]]);
    else setPair(slot === 0 ? [next, pair[1]] : [pair[0], next]);
    if (all) setAll(false);
  };
  const unknown = en ? 'Not specified' : '资料未列出';
  const context = en ? 'Context · tokens' : '上下文 · 词元';
  const params = en ? 'Parameters · total / active' : '参数量 · 总量 / 激活';
  const sources = en ? 'Primary sources' : '官方资料';
  const rows: [string, (m: Plate) => React.ReactNode][] = [
    [en ? 'Inputs' : '输入类型', (m) => m.inputs[lang]],
    [en ? 'Release · effort' : '发布日期 · 推理档位', (m) => `${m.released} · ${m.effort}`],
    [context, (m) => m.context],
    [params, (m) => m.parameters ?? unknown],
    [en ? 'Experts · selected / routed' : '路由专家 · 选中 / 总数', (m) => m.experts ?? unknown],
    [en ? 'Technical notes' : '技术解析', (m) => m.details[lang]],
    [en ? 'Version notes' : '版本与边界', (m) => m.scope[lang]],
    [sources, (m) => <Sources lang={lang} model={m} />],
  ];
  return (
    <div className="models">
      <div className="model-toolbar">
        <div>
          <button type="button" aria-pressed={!all} className="model-view-pair" onClick={() => setAll(false)}>
            <Columns2 size={16} />
            {en ? 'Compare two' : '双模型图解'}
          </button>
          <button type="button" aria-pressed={all} className="model-view-all" onClick={() => setAll(true)}>
            <Table2 size={16} />
            {en ? `All ${models.length}` : `${models.length} 款总览`}
          </button>
        </div>
        <span>{en ? 'Source snapshot' : '资料快照'} · 2026.12</span>
      </div>
      {all ? (
        <>
          <p className="model-note">
            {en
              ? 'Choose A or B to load a model into the side-by-side demonstration.'
              : '点击 A 或 B，将该模型放入对应的图解栏。'}
          </p>
          <table className="model-matrix">
            <thead>
              <tr>
                {[
                  en ? 'Model' : '模型',
                  en ? 'Inputs' : '输入类型',
                  context,
                  params,
                  en ? 'Mechanism' : '解析主题',
                  en ? 'Compare' : '加入对比',
                ].map((s) => (
                  <th key={s} scope="col">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {models.map((m) => (
                <tr key={m.id}>
                  <th scope="row">
                    {m.name}
                    <small>
                      #{m.rank} · {m.maker} · {m.effort} · {m.released}
                    </small>
                  </th>
                  <td data-col={en ? 'Inputs' : '输入类型'}>{m.inputs[lang]}</td>
                  <td data-col={context}>{m.context}</td>
                  <td data-col={params}>{m.parameters ?? unknown}</td>
                  <td data-col={en ? 'Mechanism' : '解析主题'}>{m.technique[lang]}</td>
                  <td data-col={en ? 'Compare' : '加入对比'}>
                    {['A', 'B'].map((slot, i) => (
                      <button
                        key={slot}
                        type="button"
                        aria-label={m.name + ' → ' + slot}
                        aria-pressed={pair[i] === m}
                        onClick={() => pick(i, m.id)}
                      >
                        {slot}
                      </button>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <>
          <div className="model-deck">
            <div className="model-picker">
              {pair.map((m, i) => (
                <div className="model-pick" key={i}>
                  <b>{i ? 'B' : 'A'}</b>
                  <span>
                    <small>
                      #{m.rank} · {m.maker} · {m.effort} · {m.released}
                    </small>
                    <Select
                      ariaLabel={(en ? 'Model ' : '模型 ') + (i ? 'B' : 'A')}
                      className="pm-select--display"
                      value={m.id}
                      options={models.map((model) => ({ value: model.id, label: model.name }))}
                      onChange={(next) => pick(i, next as ModelId)}
                    />
                  </span>
                </div>
              ))}
            </div>
            <PairDemo pair={pair} lang={lang} key={pair.map((m) => m.id).join('-')} />
          </div>
          <div className="model-notes">
            <h2>{en ? 'What the sources disclose' : '公开技术对照'}</h2>
            <p>
              {en
                ? 'The diagrams simplify different mechanisms. Playback time does not measure inference speed.'
                : '两侧展示不同机制的教学示意，动画时长不代表模型推理速度。'}
            </p>
          </div>
          <table className="model-compare">
            <thead>
              <tr>
                <th scope="col">{en ? 'Field' : '对照项'}</th>
                {pair.map((m) => (
                  <th key={m.id} scope="col">
                    {m.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, value]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {pair.map((m) => (
                    <td key={m.id}>{value(m)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      <p className="model-note">
        {en
          ? 'B = billion, T = trillion. Figures refer to the named checkpoints or APIs, not app quotas. Missing figures are not zeros.'
          : 'B 表示十亿，T 表示万亿。数字来自对应版本的模型卡或 API 文档，不代表应用配额。资料未列出不等于零。'}
      </p>
    </div>
  );
}
