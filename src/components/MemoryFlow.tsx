import { useState } from 'react';
import { computeKvCacheMemoryGB } from '../utils/aiMath';
import { Calculation, type Beat } from './Calculation';
import { phase, mix, ease, type Frame } from './motion';
import './memoryFlow.css';

const slots = Array.from({ length: 8 }, (_, i) => i);
const colors = ['var(--accent-primary)', 'var(--accent-secondary)', 'var(--accent-tertiary)'];
const comma = (n: number) => n.toLocaleString('en-US');
const bytesPerNumber = 2;
const layerCount = 61;
const perHead = 128 + 128;
const full = 128 * perHead;
const compact = 512 + 64;
const perToken = compact * layerCount * bytesPerNumber;
function Feed({ end, amount, color }: { end: number; amount: number; color: string }) {
  // Trace the same route when playing, dragging or rewinding.
  const path = 'M600 0 V5 Q600 14 588 14 H' + (end + 14) + ' Q' + end + ' 14 ' + end + ' 23 V30';
  return (
    <g fill="none">
      <path stroke="var(--hairline-strong)" d={path} strokeDasharray="3 3" />
      <path
        stroke={color}
        strokeWidth="2"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - amount}
        d={path}
      />
      {amount > 0 && amount < 1 && (
        <path
          stroke={color}
          strokeLinecap="round"
          strokeWidth="6"
          pathLength={1}
          strokeDasharray=".001 1"
          strokeDashoffset={-amount}
          d={path}
        />
      )}
    </g>
  );
}

export function MemoryFlow({ step, progress, lang }: Frame) {
  const [length, change] = useState(16);
  const en = lang === 'en';
  const t = step + progress;
  const target = length * 1024;
  // Zoom from one pair to one row, then all heads at this one position.
  const pair = phase(t, 0, 0.25) + 3 * phase(t, 0.29, 0.6) + 4 * phase(t, 0.64, 0.96);
  const heads = phase(t, 1.13, 1.28) + 15 * phase(t, 1.31, 1.62) + 112 * phase(t, 1.66, 1.97);
  const features = Math.floor(heads * 128);
  const latent = phase(t, 2.13, 2.28) + 7 * phase(t, 2.31, 2.62) + phase(t, 2.66, 2.97);
  const content = Math.min(512, Math.floor(latent * 64));
  const position = Math.max(0, Math.floor(latent * 64) - 512);
  const groups = 8 * phase(t, 3, 3.28);
  const layers = Math.round(mix(1, layerCount, phase(t, 3.31, 3.62)));
  const count = Math.round(mix(8, target, ease(phase(t, 3.66, 3.97))));
  const bytes = layers * bytesPerNumber * count;
  // Use one unit for all three bars; never rescale rows independently.
  const size = (n: number) => {
    if (count >= 1024) return (n / 1024 ** 3).toFixed(2) + ' GiB';
    if (bytes * full >= 1024 ** 2) return (n / 1024 ** 2).toFixed(2) + ' MiB';
    return (n / 1024).toFixed(2) + ' KiB';
  };
  const units = [full, Math.floor(groups) * perHead, compact];
  const values = [
    [Math.floor(pair + 0.15), Math.floor(pair), Math.floor(pair)],
    [features, features, 2 * features],
    [content, position, content + position],
    units.map((x) => x * bytes),
  ][step];
  const labels = [
    en ? ['Keys', 'Values', 'Pairs'] : ['键 K', '值 V', '已缓存'],
    en ? ['Key', 'Value', 'Total'] : ['键 K', '值 V', '总计'],
    en ? ['Latent', 'Pos.', 'Total'] : ['潜向量', '位置键', '总计'],
    ['MHA', 'GQA', 'MLA'],
  ][step];
  const max = [8, full, compact, full * bytes][step];
  const scale = [
    en ? 'First 8 positions' : '前 8 个位置',
    en ? 'MHA · values per token, per layer' : 'MHA · 每层每个词元存多少个数',
    en ? 'MLA · values per token, per layer' : 'MLA · 每层每个词元存多少个数',
    layers + (en ? ' layers' : ' 层') + ' × 2 B × ' + comma(count) + (en ? ' tokens' : ' 个词元'),
  ][step];
  const caption = [
    en ? 'Write K to match a query, V to retrieve information.' : '存下键 K 供匹配，存下值 V 供读取。',
    en ? 'Each head: 128 key and 128 value coordinates.' : '每格代表一个头：键与值各有 128 个数。',
    en ? '8 latent blocks + 1 positional key block' : '8 组潜向量 + 1 组位置键，每组 64 个数。',
    progress < 0.31
      ? en
        ? 'Every 16 heads now share one K/V pair.'
        : '每行 16 个头共用一组键和值。'
      : (en ? 'MLA saves ' : 'MLA 比 MHA 少用 ') + size(values[0] - values[2]) + (en ? ' vs MHA' : ''),
  ][step];

  const beats: Beat[][] = [
    [
      {
        at: 0,
        title: en ? 'Store a pair' : '存一对',
        note: en
          ? 'A key locates the token; a value carries its information. Cache both.'
          : '键像索引，值像内容。每读一个词元，就把这两份信息一起存下来。',
        formula: 'K₁ + V₁',
        result: en ? '1 pair' : '1 组',
      },
      {
        at: 0.29,
        title: en ? 'Append' : '接着写入',
        note: en
          ? 'Reading three more tokens adds three pairs. The first pair stays.'
          : '再读三个词元，右边多出三组键和值。第一组还在，不用重算。',
        formula: en ? '1 + 3 pairs' : '1 组 + 3 组',
        result: en ? '4 pairs' : '4 组',
      },
      {
        at: 0.64,
        title: en ? 'Reuse' : '复用前文',
        note: en
          ? 'At eight tokens there are eight pairs. Inspect just the last position next.'
          : '八个位置已各存一组。接下来只放大最后一个位置，看看它需要存多少数。',
        formula: en ? '4 + 4 pairs' : '4 组 + 4 组',
        result: en ? '8 pairs' : '8 组',
      },
    ],
    [
      {
        at: 0,
        title: en ? 'One head' : '看一个头',
        note: en
          ? 'One head stores two vectors, each with 128 numbers, at this position.'
          : '先看一个注意力头。蓝色的键和金色的值，各有 128 个数。',
        formula: '128 + 128',
        result: '256',
      },
      {
        at: 0.31,
        title: en ? 'One row' : '填满一行',
        note: en
          ? 'Each cell is one head. Sixteen cells make a row.'
          : '每个小格代表一个头。填满第一行的 16 个格子，就要存 4,096 个数。',
        formula: '256 × 16',
        result: '4,096',
      },
      {
        at: 0.66,
        title: en ? 'All heads' : '算完八行',
        note: en
          ? 'Eight rows represent 128 heads in one layer at one position.'
          : '八行一共 128 个头。这还只是一个词元在一层的缓存。',
        formula: '4,096 × 8',
        result: comma(full),
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Project' : '换种存法',
        note: en
          ? 'A learned projection maps the same input to a compact vector. Zoom in on 64 coordinates.'
          : '同一个输入经学到的投影变成紧凑向量。先看其中的 64 个数。',
        formula: en ? '1 block × 64' : '1 组 × 64',
        result: '64',
      },
      {
        at: 0.31,
        title: en ? 'Share' : '共享表示',
        note: en
          ? 'All heads can use this latent vector. We group its coordinates in blocks of 64.'
          : '各个头可以共用这份潜向量。为了方便计数，图中每 64 个数画成一组。',
        formula: '8 × 64',
        result: '512',
      },
      {
        at: 0.66,
        title: en ? 'Add position' : '加位置键',
        note: en
          ? 'Add 64 numbers for position. Now compare 576 with 32,768.'
          : '另存 64 个与位置相关的数。对比左侧，同一位置从 32,768 个数减到 576 个。',
        formula: '512 + 64',
        result: comma(compact),
      },
    ],
    [
      {
        at: 0,
        title: en ? 'Group heads' : '分组共享',
        note: en
          ? 'GQA shares one K/V pair among 16 heads. Eight groups cover 128 heads.'
          : 'GQA 让每行 16 个头共用一组键和值，八行只需存八组。',
        formula: '8 × 256',
        result: '2,048',
      },
      {
        at: 0.31,
        title: en ? 'Count bytes' : '换算字节',
        note: en
          ? 'MLA stores 576 numbers per layer. Each needs 2 bytes, across 61 layers.'
          : '以 MLA 为例，每个数占 2 字节。乘以 61 层，得到一个词元的总开销。',
        formula: '576 × 2 × 61',
        result: comma(perToken) + ' B',
      },
      {
        at: 0.66,
        title: en ? 'Scale up' : '扩展长度',
        note: en
          ? 'Multiply by the token count, then divide by 1,024³ for GiB. Drag the slider to compare.'
          : '再乘以词元数，除以 1,024³ 换成 GiB。拖动上方滑块，比较三种方案。',
        formula: comma(perToken) + ' B × ' + comma(target),
        result: computeKvCacheMemoryGB(length, 'mla').toFixed(2) + ' GiB',
      },
    ],
  ];
  return (
    <div className="flow-lesson memory-flow">
      <div className="flow-tools">
        <label>
          {en ? 'Context (K)' : '上下文长度 (K)'}
          <input
            type="range"
            name="context"
            aria-label={en ? 'Context (K)' : '上下文长度 (K)'}
            min={4}
            max={128}
            step={4}
            value={length}
            onChange={(e) => change(e.target.valueAsNumber)}
          />
          <b>{length}K</b>
        </label>
      </div>

      <Calculation beats={beats[step]} />
      <div className="cache-flow">
        <div className="cache-tokens">
          {slots.map((i) => {
            const entry = phase(pair, i, i + 1);
            return (
              <div key={i} data-focus={i === 7 ? entry > 0 : entry > 0 && entry < 1}>
                <span style={{ color: entry > 0 ? 'var(--fg-primary)' : 'var(--fg-secondary)' }}>
                  x{i + 1}
                </span>
                <div className="cache-pair">
                  {['K', 'V'].map((v, k) => {
                    const p = ease(phase(entry, k * 0.15, 0.85 + k * 0.15));
                    return (
                      <b
                        key={v}
                        style={{
                          color: 'color-mix(in srgb, ' + colors[k] + ' 76%, var(--fg-primary))',
                          opacity: p,
                          transform: 'translateY(' + mix(-18, 0, p) + 'px)',
                        }}
                      >
                        {v}
                      </b>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <svg className="cache-feed" viewBox="0 0 640 30" preserveAspectRatio="none" aria-hidden>
          <Feed end={182} amount={phase(t, 1, 1.13)} color={colors[0]} />
          <Feed end={512} amount={phase(t, 2, 2.13)} color={colors[2]} />
        </svg>
        <div className="cache-branches">
          <div className="cache-scheme" data-focus={step === 1 || (step === 3 && progress < 0.31)}>
            <div className="cache-legend">
              <b>{step === 3 ? 'MHA → GQA' : 'MHA'}</b>
              <span>
                {step === 3
                  ? Math.floor(groups) + ' / 8 ' + (en ? 'groups' : '组')
                  : Math.floor(heads) + ' / 128 ' + (en ? 'heads' : '头')}
              </span>
            </div>
            <div className="cache-heads">
              {slots.map((i) => (
                <div key={i}>
                  <i
                    style={{
                      width:
                        phase(heads, i * 16, (i + 1) * 16) * mix(100, 6.25, ease(phase(groups, i, i + 1))) +
                        '%',
                    }}
                  />
                  {step === 3 && (
                    <i className="cache-group" style={{ width: '6.25%', opacity: phase(groups, i, i + 1) }} />
                  )}
                </div>
              ))}
            </div>
            {step === 3 ? (
              <strong>
                {Math.floor(groups)} × 256 = {comma(units[1])}
              </strong>
            ) : (
              <strong>
                {features % 128 === 0
                  ? '256 × ' + Math.floor(heads)
                  : comma(features) + ' + ' + comma(features)}{' '}
                = {comma(2 * features)}
              </strong>
            )}
          </div>
          <div className="cache-scheme" data-focus={step === 2}>
            <div className="cache-legend">
              <b>MLA</b>
              <span>
                {Math.floor(latent)} / 9 {en ? 'blocks' : '组'}
              </span>
            </div>
            <div className="cache-latent">
              {[...slots, 8].map((i) => (
                <div key={i}>
                  <i
                    style={{
                      background: colors[i === 8 ? 1 : 2],
                      height: phase(latent, i, i + 1) * 100 + '%',
                    }}
                  />
                </div>
              ))}
            </div>
            <strong>
              {content} + {position} = {content + position}
            </strong>
          </div>
        </div>
        <div className="cache-gauge">
          <div className="cache-legend">
            <span>{scale}</span>
            <span>0 – {step === 3 ? size(max) : comma(max)}</span>
          </div>
          {labels.map((label, i) => (
            <div key={i} className="cache-reading">
              <b>{label}</b>
              <div>
                <i style={{ width: (100 * values[i]) / max + '%', background: colors[i] }} />
              </div>
              <strong style={{ color: colors[i] }}>{step === 3 ? size(values[i]) : comma(values[i])}</strong>
            </div>
          ))}
        </div>
        <div className="cache-caption">{caption}</div>
      </div>
    </div>
  );
}
