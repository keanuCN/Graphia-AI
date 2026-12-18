import { useEffect, useMemo, useState } from 'react';
import './themeDebug.css';

type Scheme = {
  id: string;
  name: string;
  primary: [number, number];
  secondary: [number, number];
  tertiary: [number, number];
};

const SCHEMES: Scheme[] = [
  { id: 'deepblue', name: '深蓝', primary: [220, 72], secondary: [38, 80], tertiary: [165, 55] },
  { id: 'orange', name: '橙', primary: [14, 75], secondary: [42, 77], tertiary: [158, 49] },
  { id: 'jade', name: '青绿', primary: [165, 60], secondary: [42, 72], tertiary: [210, 60] },
  { id: 'violet', name: '紫罗兰', primary: [268, 65], secondary: [320, 60], tertiary: [42, 72] },
  { id: 'rose', name: '玫红', primary: [340, 70], secondary: [20, 75], tertiary: [160, 45] },
];

const hsl = (h: number, s: number, l: number, a?: number) =>
  a === undefined
    ? `hsl(${((h % 360) + 360) % 360}, ${s}%, ${l}%)`
    : `hsla(${((h % 360) + 360) % 360}, ${s}%, ${l}%, ${a})`;

function buildOverrides(scheme: Scheme, paper: boolean): Record<string, string> {
  const { primary, secondary, tertiary } = scheme;
  const [h, s] = primary;
  const [h2, s2] = secondary;
  const [h3, s3] = tertiary;
  if (!paper) {
    return {
      '--accent-primary': hsl(h, s, 56),
      '--accent-primary-deep': hsl(h, s, 43),
      '--bg-chapter': hsl(h, s, 48),
      '--accent-secondary': hsl(h2, s2, 60),
      '--accent-tertiary': hsl(h3, s3, 54),
      '--accent-pale': hsl(h2, Math.min(100, s2 + 10), 82),
      '--hairline-accent': hsl(h2, s2, 60, 0.48),
    };
  }
  return {
    '--accent-primary': hsl(h, s, 46),
    '--accent-primary-deep': hsl(h, s, 35),
    '--bg-chapter': hsl(h, s, 46),
    '--accent-secondary': hsl(h2, s2, 34),
    '--accent-tertiary': hsl(h3, s3, 32),
    '--accent-pale': hsl(h2, s2, 26),
    '--hairline-accent': hsl(h, s, 46, 0.45),
  };
}

function hexToHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}

function buildCustom(hex: string, paper: boolean): Record<string, string> {
  const [h, rawS] = hexToHsl(hex);
  const s = Math.max(45, Math.min(85, rawS));
  return buildOverrides(
    {
      id: 'custom',
      name: '自定义',
      primary: [h, s],
      secondary: [h + 32, Math.min(85, s + 5)],
      tertiary: [h + 150, Math.max(40, s - 20)],
    },
    paper,
  );
}

const SWATCH: Record<string, [string, string]> = {
  deepblue: ['#3D6FE8', '#E6D2A8'],
  orange: ['#E05A33', '#E8B84B'],
  jade: ['#3BC4A4', '#E8B84B'],
  violet: ['#9B6BF0', '#E06BC0'],
  rose: ['#EE4A78', '#F08A4B'],
};

export function ThemeDebug({ paper }: { paper: boolean }) {
  const enabled = import.meta.env.DEV || new URLSearchParams(location.search).has('theme-debug');
  const [open, setOpen] = useState(false);
  const [schemeId, setSchemeId] = useState('deepblue');
  const [customHex, setCustomHex] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const overrides = useMemo(() => {
    if (customHex) return buildCustom(customHex, paper);
    if (schemeId === 'deepblue') return {};
    const scheme = SCHEMES.find((item) => item.id === schemeId);
    return scheme ? buildOverrides(scheme, paper) : {};
  }, [customHex, schemeId, paper]);

  useEffect(() => {
    if (!enabled) return;
    const root = document.querySelector<HTMLElement>('.campus');
    if (!root) return;
    const entries = Object.entries(overrides);
    for (const [token, value] of entries) root.style.setProperty(token, value);
    return () => {
      for (const [token] of entries) root.style.removeProperty(token);
    };
  }, [enabled, overrides]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (!enabled) return null;

  const dirty = Boolean(customHex) || schemeId !== 'deepblue';

  const copyCss = () => {
    const selector = paper ? '.campus.paper' : ':root';
    const body = Object.entries(overrides)
      .map(([token, value]) => `  ${token}: ${value};`)
      .join('\n');
    navigator.clipboard?.writeText(`${selector} {\n${body}\n}`).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  };

  const reset = () => {
    setSchemeId('deepblue');
    setCustomHex(null);
  };

  return (
    <div className={`tdbg${open ? ' is-open' : ''}`}>
      <button type="button" className="tdbg__toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="tdbg__toggle-dot" aria-hidden="true" />
        色系调试
      </button>

      {open && (
        <aside className="tdbg__panel" aria-label="色系调试面板">
          <header className="tdbg__head">
            <span className="tdbg__title">SCHEME</span>
            <span className="tdbg__mode">{paper ? 'PAPER' : 'CARBON'}</span>
            <button type="button" className="tdbg__icon-btn" onClick={() => setOpen(false)} aria-label="关闭面板">
              ✕
            </button>
          </header>

          <div className="tdbg__body">
            <div className="tdbg__grid">
              {SCHEMES.map((scheme) => {
                const [c1, c2] = SWATCH[scheme.id];
                const active = !customHex && schemeId === scheme.id;
                return (
                  <button
                    key={scheme.id}
                    type="button"
                    className={`tdbg__scheme${active ? ' is-active' : ''}`}
                    onClick={() => {
                      setCustomHex(null);
                      setSchemeId(scheme.id);
                    }}
                    aria-pressed={active}
                  >
                    <span
                      className="tdbg__scheme-chip"
                      style={{ background: `linear-gradient(135deg, ${c1} 0 55%, ${c2} 55% 100%)` }}
                      aria-hidden="true"
                    />
                    <span className="tdbg__scheme-name">{scheme.name}</span>
                  </button>
                );
              })}
            </div>

            <label className="tdbg__custom">
              <span>自定义主色</span>
              <input
                type="color"
                value={customHex ?? '#3d6fe8'}
                onChange={(e) => setCustomHex(e.target.value)}
                aria-label="自定义主色"
              />
              <code>{customHex ?? '#3D6FE8'}</code>
            </label>
          </div>

          <footer className="tdbg__foot">
            <button type="button" onClick={reset} disabled={!dirty}>
              恢复深蓝
            </button>
            <button type="button" onClick={copyCss} disabled={!dirty}>
              {copied ? '已复制 ✓' : '复制 CSS'}
            </button>
          </footer>
        </aside>
      )}
    </div>
  );
}
