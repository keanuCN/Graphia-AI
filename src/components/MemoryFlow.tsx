import { useState } from 'react';
import { computeKvCacheMemoryGB } from '../utils/aiMath';
import { phase, mix, ease, type Frame } from './motion';
import './memoryFlow.css';

const slots = Array.from({ length: 8 }, (_, i) => i);
const modes = ['mha', 'gqa', 'mla'] as const;
const colors = ['var(--accent-primary)', 'var(--accent-secondary)', 'var(--accent-tertiary)'];

export function MemoryFlow({ step, progress, lang }: Frame) {
  const [length, change] = useState(16);
  const en = lang === 'en';
  const t = step + progress;
  const heads = 128 * phase(t, 1, 2);
  const latent = 9 * phase(t, 2, 3);
  const target = length * 1024;
  const count = t < 1 ? Math.floor(t * 8) : Math.round(mix(8, target, phase(t, 3, 4)));
  const max = computeKvCacheMemoryGB(length, 'mha');
  // Below 1K positions, scale down the high-precision 128K estimate and display MiB.
  const usage = modes.map((mode) =>
    count < 1024
      ? (computeKvCacheMemoryGB(128, mode) * count) / (128 * 1024)
      : computeKvCacheMemoryGB(count / 1024, mode),
  );
  const size = (n: number) => (count < 1024 ? (n * 1024).toFixed(2) + ' MiB' : n.toFixed(2) + ' GiB');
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
      <div className="cache-flow">
        <div className="cache-tokens">
          {slots.map((i) => {
            const entry = phase(t * 8, i, i + 1);
            return (
              <div key={i}>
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
                          color: colors[k],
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
        <div className="cache-branches">
          <div className="cache-scheme">
            <div className="cache-legend">
              <b>MHA</b>
              <span>
                {Math.floor(heads)} / 128 {en ? 'heads' : '头'}
              </span>
            </div>
            <div className="cache-heads">
              {slots.map((i) => (
                <div key={i}>
                  <i style={{ width: phase(heads, i * 16, (i + 1) * 16) * 100 + '%' }} />
                </div>
              ))}
            </div>
            <strong>
              2 × {Math.floor(heads)} × 128 = {(256 * Math.floor(heads)).toLocaleString('en-US')}
            </strong>
          </div>
          <div className="cache-scheme">
            <div className="cache-legend">
              <b>MLA</b>
              <span>9 × 64</span>
            </div>
            <div className="cache-latent">
              {[...slots, 8].map((i) => {
                const p = phase(latent, i, i + 1);
                return (
                  <div key={i}>
                    <i style={{ background: colors[i === 8 ? 1 : 2], height: p * 100 + '%' }} />
                  </div>
                );
              })}
            </div>
            <strong>
              {Math.min(8, Math.floor(latent)) * 64} + {latent >= 9 ? 64 : 0} = {Math.floor(latent) * 64}
            </strong>
          </div>
        </div>
        <div className="cache-gauge">
          <div className="cache-legend">
            <span>
              {en ? '61 layers' : '61 层'} × {count.toLocaleString('en-US')} {en ? 'tokens' : '个位置'}
            </span>
            <span>0 – {max} GiB</span>
          </div>
          {modes.map((mode, i) => {
            const ratio = usage[i] / max;
            return (
              <div key={mode} className="cache-reading">
                <b>{mode.toUpperCase()}</b>
                <div>
                  <i style={{ width: 100 * ratio + '%', background: colors[i] }} />
                </div>
                <strong style={{ color: colors[i] }}>{size(usage[i])}</strong>
              </div>
            );
          })}
        </div>
        <div className="cache-caption">
          {
            [
              en ? 'Each position writes a K/V pair' : '每个位置写入一组键和值',
              en ? 'One cell = one head · K + V' : '每格代表一个头，包含键与值',
              en ? '8 latent blocks + 1 positional block' : '8 组潜向量 + 1 组位置键',
              en
                ? 'MLA saves ' + size(usage[0] - usage[2]) + ' vs MHA'
                : 'MLA 比 MHA 少用 ' + size(usage[0] - usage[2]),
            ][step]
          }
        </div>
      </div>
    </div>
  );
}
