import { useState } from 'react';
import { computeRopeVectors } from '../utils/aiMath';
import { type Frame, ease, phase } from './motion';
import './rotation.css';

const qColor = 'var(--accent-secondary)';
const kColor = 'var(--accent-primary)';
const format = (n: number) => String(Number(n.toFixed(1)));
function polar(angle: number, radius: number) {
  const rad = (angle * Math.PI) / 180;
  return { x: radius * Math.cos(rad), y: -radius * Math.sin(rad) };
}

function Arrow({ angle, length, color }: { angle: number; length: number; color: string }) {
  return (
    <g transform={'rotate(' + -angle + ')'} fill={color}>
      <line x2={length - 7} stroke={color} strokeWidth="4.6" strokeLinecap="round" />
      <path d="M0 0 -15 -6 -13 0 -15 6Z" transform={'translate(' + length + ' 0)'} />
    </g>
  );
}

export function RotationFlow({ step, progress, lang }: Frame) {
  const en = lang === 'en';
  const [degrees, setDegrees] = useState(18);
  const [distance, setDistance] = useState(4);
  const [shift, setShift] = useState(3);
  const t = step + progress;
  // Interpolate positions, not scores: every visible frame obeys the same dot product.
  const m = 2 * ease(phase(t, 1, 2)) + shift * ease(phase(t, 3, 4));
  const gap = distance * ease(phase(t, 2, 3));
  const n = m + gap;
  const { angleMDeg: q, angleNDeg, dotScore } = computeRopeVectors(m, n, degrees);
  const k = angleNDeg + 15;
  const angle = gap * degrees + 15;
  const wedge = polar(angle, 42);
  const keyTip = polar(k, 100);
  const projection = polar(q, 100 * dotScore);
  const reveal = ease(phase(t, 0.52, 1));

  return (
    <div className="flow-lesson rope-lesson">
      <div className="rope-tools">
        <label>
          {en ? 'Angle' : '转角'}{' '}
          <input
            aria-label={en ? 'Step Angle (°)' : '每步转角 (°)'}
            type="range"
            min="3"
            max="30"
            value={degrees}
            onChange={(e) => setDegrees(e.target.valueAsNumber)}
          />
          <b>{degrees}°</b>
        </label>
        <label>
          {en ? 'Distance' : '间距'}{' '}
          <input
            aria-label={en ? 'Distance' : '位置间距'}
            type="range"
            min="0"
            max="10"
            value={distance}
            onChange={(e) => setDistance(e.target.valueAsNumber)}
          />
          <b>{distance}</b>
        </label>
        <label>
          {en ? 'Shift' : '平移'}{' '}
          <input
            aria-label={en ? 'Common Shift' : '共同平移'}
            type="range"
            min="0"
            max="10"
            value={shift}
            onChange={(e) => setShift(e.target.valueAsNumber)}
          />
          <b>+{shift}</b>
        </label>
      </div>
      <div className="rope-board">
        <svg
          viewBox="-128 -128 256 256"
          aria-label={en ? 'Query and key directions' : '查询和键的方向'}
          role="img"
        >
          <circle r="119" fill="var(--bg-panel)" stroke="var(--hairline-strong)" />
          {Array.from({ length: 36 }, (_, i) => (
            <line
              key={i}
              x1={i % 3 ? 106 : 103}
              x2="112"
              stroke={i % 3 ? 'var(--hairline-strong)' : 'var(--fg-muted)'}
              strokeWidth={i % 3 ? 1 : 2}
              transform={'rotate(' + i * 10 + ')'}
            />
          ))}
          {[50, 100].map((r) => (
            <circle key={r} r={r} fill="none" stroke="var(--hairline-strong)" strokeDasharray="3 4" />
          ))}
          <path d="M-107 0H107M0 -107V107" stroke="var(--hairline-strong)" />
          <g transform={'rotate(' + -q + ')'}>
            <path
              d={'M0 0H42 A42 42 0 ' + (angle > 180 ? 1 : 0) + ' 0 ' + wedge.x + ' ' + wedge.y + 'Z'}
              fill="var(--bg-elevated)"
              stroke="var(--fg-secondary)"
              strokeWidth="1.5"
            />
            <line x1="-100" x2="100" stroke={qColor} strokeDasharray="3 4" opacity=".5" />
          </g>
          <g opacity={reveal}>
            <line
              x1={keyTip.x}
              y1={keyTip.y}
              x2={projection.x}
              y2={projection.y}
              stroke="var(--accent-tertiary)"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <line
              x2={projection.x}
              y2={projection.y}
              stroke="var(--accent-tertiary)"
              strokeWidth="10"
              opacity=".45"
            />
          </g>
          <Arrow angle={q} length={55 + 45 * ease(phase(t, 0, 0.38))} color={qColor} />
          <Arrow angle={k} length={55 + 45 * ease(phase(t, 0.18, 0.65))} color={kColor} />
          <circle r="4.5" fill="var(--fg-primary)" />
          <circle
            cx={projection.x}
            cy={projection.y}
            r="4.5"
            stroke="var(--bg-ground)"
            strokeWidth="1.5"
            fill="var(--accent-tertiary)"
            opacity={reveal}
          />
        </svg>
        <div className="rope-readout">
          <div className="rope-position">
            <b style={{ color: qColor }}>Q · {en ? 'Query' : '查询'}</b>
            <span>
              {en ? 'Pos.' : '位置'} {format(m)}
            </span>
            <strong>{format(q)}°</strong>
          </div>
          <div className="rope-position">
            <b style={{ color: kColor }}>K · {en ? 'Key' : '键'}</b>
            <span>
              {en ? 'Pos.' : '位置'} {format(n)}
            </span>
            <strong>{format(k)}°</strong>
          </div>
          <div className="rope-formula">
            <small>
              {en ? 'Relative angle' : '相对转角'} · Δp ≈ {format(gap)}
            </small>
            <b>
              15° + Δp × {degrees}° = {format(angle)}°
            </b>
          </div>
          <div className="rope-score">
            <p>
              {en ? 'Dot' : '点积'} = cos({format(angle)}°){' '}
              <strong>{reveal > 0 ? dotScore.toFixed(3) : '…'}</strong>
            </p>
            <div aria-hidden>
              <i
                style={{
                  width: Math.abs(dotScore) * reveal * 50 + '%',
                  left: 50 + Math.min(0, dotScore) * reveal * 50 + '%',
                }}
              />
              <b style={{ left: 50 + dotScore * reveal * 50 + '%' }} />
            </div>
            <small>
              <span>−1</span>
              <span>0</span>
              <span>+1</span>
            </small>
          </div>
        </div>
      </div>
    </div>
  );
}
