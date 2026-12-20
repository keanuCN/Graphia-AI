import { useState } from 'react';
import { computeRopeVectors } from '../utils/aiMath';
import { type Frame, ease, phase } from './motion';
import { Calculation, type Beat } from './Calculation';
import './rotation.css';

const qColor = 'var(--accent-secondary)';
const kColor = 'color-mix(in srgb, var(--accent-primary) 70%, var(--fg-primary))';
const dotColor = 'var(--accent-tertiary)';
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

// A common ruler makes the distance between the two tokens explicit before
// translating it into an angle. Markers stay on opposite sides when m = n.
function PositionTrack({ m, n, end, highlight }: { m: number; n: number; end: number; highlight: number }) {
  const pos = (value: number) => (value / end) * 100 + '%';
  return (
    <div className="rope-track" aria-hidden>
      {Array.from({ length: end + 1 }, (_, i) => (
        <i key={i} style={{ left: pos(i) }}>
          {i % (end > 12 ? 4 : 2) === 0 ? i : ''}
        </i>
      ))}
      <span style={{ left: pos(m), width: pos(n - m) }}>
        <i style={{ width: highlight * 100 + '%' }} />
      </span>
      <b style={{ left: pos(m), color: qColor }}>Q</b>
      <b style={{ left: pos(n), color: kColor }}>K</b>
    </div>
  );
}

// The signed sweep can cross 180°; don't shorten the path to the smaller angle.
function arc(start: number, angle: number, radius: number) {
  const from = polar(start, radius);
  const to = polar(start + angle, radius);
  return `M${from.x} ${from.y} A${radius} ${radius} 0 ${angle > 180 ? 1 : 0} 0 ${to.x} ${to.y}`;
}

export function RotationFlow({ step, progress, lang }: Frame) {
  const en = lang === 'en';
  const [degrees, setDegrees] = useState(18);
  const [distance, setDistance] = useState(4);
  const [shift, setShift] = useState(3);
  const t = step + progress;
  const move = (a: number, b: number) => ease(phase(t, a, b));
  // Interpolate positions, not scores. Dwell at position 1 before moving to 2.
  const m = move(1, 1.29) + move(1.32, 1.63) + shift * move(3, 3.46);
  const gap = distance * move(2, 2.46);
  const n = m + gap;
  const { angleMDeg: q, angleNDeg, dotScore } = computeRopeVectors(m, n, degrees);
  const k = angleNDeg + 15;
  const angle = k - q;
  const score = (Math.abs(dotScore) < 0.0005 ? 0 : dotScore).toFixed(3);
  const keyTip = polar(k, 100);
  const projection = polar(q, 100 * dotScore);
  const qReveal = move(0, 0.29);
  const kReveal = move(0.3, 0.59);
  const drop = [move(0.6, 0.84), 1, move(2.7, 2.9), move(3.7, 3.9)][step];
  const readDot = move(0.82, 1);
  const measure = [kReveal, move(1.65, 1.98), move(2.47, 2.7), move(3.47, 3.7)][step];
  const prevGap = step === 3 ? distance : 0;
  const prevQ = step >= 2 ? 2 * degrees : 0;
  const prevK = prevQ + 15 + prevGap * degrees;
  const oldScore = computeRopeVectors(2, 2 + distance, degrees).dotScore;
  const qPos = format(m);
  const kPos = format(n);
  const deg = (d: number) => format(d) + '°';
  const cos = 'cos(' + deg(angle) + ')';
  const relation = Number.isInteger(m) && Number.isInteger(n) ? '=' : '≈';
  const tr = (zh: string, english: string) => (en ? english : zh);
  const beats: Beat[][] = [
    [
      {
        at: 0,
        title: tr('放好查询', 'Query'),
        note: tr(
          '用一支长度为 1 的箭头表示查询 Q，向右就是 0°。',
          'A unit arrow pointing right represents the query Q.',
        ),
        formula: tr('Q 的起始方向', 'Q starts at'),
        result: '0°',
      },
      {
        at: 0.3,
        title: tr('画出键', 'Key'),
        note: tr(
          '键 K 也长 1。这里让它从一开始就比 Q 多转 15°。',
          'The key K also has length 1. It starts 15° ahead of Q.',
        ),
        formula: '0° + 15°',
        result: '15°',
      },
      {
        at: 0.6,
        title: tr('看投影', 'Project'),
        note: tr(
          '从 K 的尖端向 Q 作垂线。绿色投影越靠右，两个方向越接近。',
          'Drop a perpendicular from K to Q. Farther right means closer alignment.',
        ),
        formula: cos,
        result: score,
      },
    ],
    [
      {
        at: 0,
        title: tr('走一步', 'One step'),
        note: tr(
          '两个位置都从 0 走到 1。每走一步，两支箭头都逆时针转同样的角度。',
          'Move both tokens from 0 to 1. Each turns one step counterclockwise.',
        ),
        formula: '1 × ' + deg(degrees),
        result: deg(degrees),
      },
      {
        at: 0.32,
        title: tr('再走一步', 'Two steps'),
        note: tr(
          '到位置 2 时，Q 已走两步。把每步的转角加两次，就是它的方向。',
          'At position 2, Q has turned by twice the step angle.',
        ),
        formula: '2 × ' + deg(degrees),
        result: deg(2 * degrees),
      },
      {
        at: 0.65,
        title: tr('比较方向', 'Compare'),
        note: tr(
          'K 也走了两步。两支箭头一起转，原本相差的 15° 保留下来。',
          'K has also taken two steps. The original 15° offset remains.',
        ),
        formula: deg(k) + ' − ' + deg(q),
        result: deg(angle),
      },
    ],
    [
      {
        at: 0,
        title: tr('移动键', 'Move K'),
        note: tr(
          '固定 Q 在位置 2，只沿标尺移动 K。拖动间距，改变它的终点。',
          'Hold Q at 2 and move only K. Drag Distance to set its destination.',
        ),
        formula: '2 + ' + distance,
        result: String(2 + distance),
      },
      {
        at: 0.47,
        title: tr('算转角', 'Angle'),
        note: tr(
          'K 每多走一步就多转一次，还要加上它起初领先的 15°。',
          'Add the extra rotation of K to its initial 15° lead.',
        ),
        formula: '15° + ' + distance + ' × ' + deg(degrees),
        result: deg(angle),
      },
      {
        at: 0.7,
        title: tr('读点积', 'Dot product'),
        note: tr(
          '两个单位向量的点积就是转角的余弦。投影落在原点反向时，分数为负。',
          'For unit vectors the dot product is the cosine. A backward projection is negative.',
        ),
        formula: cos,
        result: score,
      },
    ],
    [
      {
        at: 0,
        title: tr('一起平移', 'Shift both'),
        note: tr(
          '两支箭头从虚线位置一起出发，各自再转相同的角度。',
          'Start at the dashed directions. Apply the same extra turn to Q and K.',
        ),
        formula: shift + ' × ' + deg(degrees),
        result: deg(shift * degrees),
      },
      {
        at: 0.47,
        title: tr('再量间距', 'Check gap'),
        note: tr(
          '用 K 的新位置减去 Q 的新位置。增加的部分正好相互抵消。',
          'Subtract the two new positions. The common shift cancels.',
        ),
        formula: kPos + ' − ' + qPos,
        result: format(gap),
      },
      {
        at: 0.7,
        title: tr('核对分数', 'Same score'),
        note: tr(
          '方向一起变，间距和相对转角都没变，点积也和原来相同。',
          'The same gap gives the same relative turn and the same dot product.',
        ),
        formula: cos,
        result: score,
      },
    ],
  ];

  return (
    <div className="flow-lesson rope-lesson">
      <Calculation beats={beats[step]} />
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
      <PositionTrack
        m={m}
        n={n}
        end={Math.max(12, 4 * Math.ceil((2 + distance + shift) / 4))}
        highlight={measure}
      />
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

          {step >= 1 &&
            [
              { from: prevQ, to: q, color: qColor, radius: 88 },
              { from: prevK, to: k, color: kColor, radius: 78 },
            ].map(({ from, to, color, radius }) =>
              to - from > 0.01 ? (
                <g key={color} fill="none" stroke={color}>
                  <line x2="96" transform={'rotate(' + -from + ')'} strokeDasharray="2 4" opacity=".6" />
                  <path d={arc(from, to - from, radius)} strokeWidth="3" opacity=".44" />
                </g>
              ) : null,
            )}
          <g opacity={kReveal}>
            <path d={arc(q, angle, 46) + ' L0 0Z'} fill={dotColor} opacity=".12" />
            <path d={arc(q, angle, 46)} stroke={dotColor} strokeWidth="1.6" opacity=".5" fill="none" />
            <path
              d={arc(q, angle, 46)}
              stroke={dotColor}
              strokeWidth="3.4"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset={1 - measure}
              fill="none"
            />
          </g>
          <g opacity={move(0.6, 0.72)}>
            <line
              x1="-100"
              x2="100"
              transform={'rotate(' + -q + ')'}
              stroke={qColor}
              strokeDasharray="3 4"
              opacity=".5"
            />
            <line
              x1={keyTip.x}
              y1={keyTip.y}
              x2={projection.x}
              y2={projection.y}
              stroke={dotColor}
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
            <line
              x2={projection.x}
              y2={projection.y}
              stroke={dotColor}
              strokeWidth="12"
              opacity={readDot * 0.42}
            />
          </g>
          {[
            { angle: q, label: 'Q', color: qColor, visible: qReveal },
            { angle: k, label: 'K', color: kColor, visible: kReveal },
          ].map(({ angle, label, color, visible }) => {
            const tip = polar(angle, 110);
            return (
              <g key={label}>
                <g opacity={0.15 + visible * 0.85}>
                  <Arrow angle={angle} length={100} color={color} />
                </g>
                <g transform={`translate(${tip.x} ${tip.y})`}>
                  <circle r="11" fill="var(--bg-panel)" />
                  <text textAnchor="middle" y="5" fontSize="15" fontWeight="700" fill={color}>
                    {label}
                  </text>
                </g>
              </g>
            );
          })}
          <circle r="4.5" fill="var(--fg-primary)" />
          {t >= 0.6 && (
            <circle
              cx={keyTip.x + (projection.x - keyTip.x) * drop}
              cy={keyTip.y + (projection.y - keyTip.y) * drop}
              r="4.5"
              stroke="var(--bg-ground)"
              strokeWidth="1.5"
              fill={dotColor}
            />
          )}
        </svg>
        <div className="rope-readout">
          <div className="rope-position" style={{ opacity: 0.35 + 0.65 * qReveal }}>
            <b style={{ color: qColor }}>Q · {tr('查询', 'Query')}</b>
            <span>
              <span className="rope-pos-label">{tr('位置', 'Pos.')} </span>
              {qPos}
            </span>
            <strong>{deg(q)}</strong>
          </div>
          <div className="rope-position" style={{ opacity: 0.35 + 0.65 * kReveal }}>
            <b style={{ color: kColor }}>K · {tr('键', 'Key')}</b>
            <span>
              <span className="rope-pos-label">{tr('位置', 'Pos.')} </span>
              {kPos}
            </span>
            <strong>{deg(k)}</strong>
          </div>
          <div className="rope-formula" style={{ opacity: 0.35 + kReveal * 0.65 }}>
            <small>
              {tr('间距', 'Gap')} · {kPos} − {qPos} {relation} {format(gap)}
            </small>
            <b>
              {deg(k)} − {deg(q)} {relation} <strong style={{ color: dotColor }}>{deg(angle)}</strong>
            </b>
          </div>
          <div className="rope-score">
            <p>
              {tr('点积', 'Dot')} = {cos}
              <strong>{readDot > 0 ? score : '…'}</strong>
            </p>
            <div aria-hidden>
              <i
                style={{
                  width: Math.abs(dotScore) * readDot * 50 + '%',
                  left: 50 + Math.min(0, dotScore) * readDot * 50 + '%',
                }}
              />
              {step === 3 && <em style={{ left: 50 + oldScore * 50 + '%' }} />}
              <b style={{ left: 50 + dotScore * 50 + '%', opacity: readDot }} />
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
