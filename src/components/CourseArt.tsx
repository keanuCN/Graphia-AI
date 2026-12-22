import { useId } from 'react';
import type { LessonId } from '../data/courses';
import type { Lang } from '../data/i18n';

function Tokens({ lang }: { lang: Lang }) {
  return (
    <g>
      <path
        d="M28 112 H76 M140 112 H168 M232 76 H274"
        stroke="var(--plate-line)"
        strokeWidth="1"
        strokeDasharray="3 4"
      />
      {[
        {
          x: 96,
          y: 92,
          label: lang === 'en' ? 'T_1' : '词 1',
          text: lang === 'en' ? 'Cats' : '小猫',
          active: false,
        },
        {
          x: 170,
          y: 74,
          label: lang === 'en' ? 'T_2' : '词 2',
          text: lang === 'en' ? 'love' : '喜欢',
          active: false,
        },
        { x: 244, y: 92, label: lang === 'en' ? 'NEXT' : '预测', text: '?', active: true },
      ].map((t) => (
        <g key={t.label} transform={`translate(${t.x} ${t.y})`}>
          <rect
            x="-31"
            y="-28"
            width="62"
            height="56"
            fill={t.active ? 'var(--accent-primary)' : 'var(--plate-surface)'}
            stroke={t.active ? 'var(--accent-secondary)' : 'var(--plate-border)'}
            strokeWidth="1.2"
          />
          <text
            x="-23"
            y="-14"
            fontSize="8.5"
            fontFamily="var(--font-sans)"
            fill={t.active ? '#DFE6F2' : 'var(--plate-muted)'}
          >
            {t.label}
          </text>
          <text
            y="11"
            textAnchor="middle"
            fontSize={lang === 'en' ? '15' : '18'}
            fontWeight="700"
            fill={t.active ? '#F4F1EA' : 'var(--plate-ink)'}
          >
            {t.text}
          </text>
        </g>
      ))}
      <path d="M128 84 L138 84 M202 84 L212 84" stroke="var(--accent-secondary)" strokeWidth="1.5" />
    </g>
  );
}

function Network() {
  const layers = [
    [54, 86, 118],
    [32, 68, 104, 140],
    [32, 68, 104, 140],
    [66, 106],
  ];
  return (
    <g>
      {layers.slice(1).map((ys, i) =>
        layers[i].map((y, idxA) =>
          ys.map((z, idxB) => {
            const strong =
              (i === 0 && idxA === 1 && idxB === 2) ||
              (i === 1 && idxA === 2 && idxB === 1) ||
              (i === 2 && idxA === 1 && idxB === 0);
            return (
              <line
                key={`${i}-${y}-${z}`}
                x1={64 + 71 * i}
                y1={y}
                x2={135 + 71 * i}
                y2={z}
                stroke={strong ? 'var(--accent-secondary)' : 'var(--plate-line)'}
                strokeWidth={strong ? '1.8' : '0.9'}
                opacity={strong ? 0.95 : 0.42}
              />
            );
          }),
        ),
      )}
      {layers.map((ys, i) =>
        ys.map((y, j) => {
          const highlight = (i + j) % 3 === 0;
          return (
            <g key={`${y}-${i}`} transform={`translate(${64 + 71 * i} ${y})`}>
              <rect
                x="-8"
                y="-8"
                width="16"
                height="16"
                fill={highlight ? 'var(--accent-primary)' : 'var(--plate-surface)'}
                stroke={highlight ? 'var(--accent-secondary)' : 'var(--plate-border)'}
                strokeWidth="1.2"
              />
              <rect
                x="-2"
                y="-2"
                width="4"
                height="4"
                fill={highlight ? '#F4F1EA' : 'var(--accent-secondary)'}
              />
            </g>
          );
        }),
      )}
    </g>
  );
}

function Documents({ lang }: { lang: Lang }) {
  return (
    <g>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${110 + i * 22} ${86 - i * 4})`}>
          <rect
            x="-44"
            y="-48"
            width="88"
            height="98"
            fill={i === 2 ? 'var(--plate-surface)' : 'var(--plate-bg)'}
            stroke={i === 2 ? 'var(--accent-secondary)' : 'var(--plate-border)'}
            strokeWidth="1.2"
          />
          {i === 2 && (
            <>
              <rect x="-32" y="-34" width="64" height="10" fill="var(--accent-primary)" opacity="0.9" />
              <path
                d="M-32 -12 H30 M-32 0 H22 M-32 12 H28 M-32 24 H12"
                stroke="var(--plate-ink)"
                strokeWidth="1.5"
                opacity="0.7"
              />
              <text x="-32" y="40" fontSize="8" fontFamily="var(--font-sans)" fill="var(--accent-secondary)">
                {lang === 'en' ? 'LOSS -ln(p)' : '损失 −ln(p)'}
              </text>
            </>
          )}
        </g>
      ))}
      <g transform="translate(242 94)">
        <rect
          x="-24"
          y="-24"
          width="48"
          height="48"
          fill="var(--accent-primary)"
          stroke="var(--accent-secondary)"
          strokeWidth="1.2"
        />
        <path d="M-12 6 L-2 -6 L4 2 L12 -10" fill="none" stroke="#F4F1EA" strokeWidth="1.8" />
        <rect x="10" y="-12" width="4" height="4" fill="var(--accent-secondary)" />
      </g>
    </g>
  );
}

function Routing({ lang }: { lang: Lang }) {
  return (
    <g>
      <rect
        x="130"
        y="24"
        width="80"
        height="32"
        fill="var(--plate-surface)"
        stroke="var(--accent-secondary)"
        strokeWidth="1.2"
      />
      <text
        x="170"
        y="44"
        textAnchor="middle"
        fontSize="10"
        fontFamily="var(--font-sans)"
        fill="var(--plate-ink)"
      >
        {lang === 'en' ? 'ROUTER' : '路由器'}
      </text>
      {[68, 170, 272].map((x, i) => {
        const active = i !== 1;
        return (
          <g key={x}>
            <path
              d={`M170 56 V76 H${x} V102`}
              stroke={active ? 'var(--accent-secondary)' : 'var(--plate-line)'}
              strokeWidth={active ? '1.6' : '1'}
              fill="none"
              strokeDasharray={active ? undefined : '4 4'}
            />
            <g transform={`translate(${x} 122)`}>
              <rect
                x="-32"
                y="-20"
                width="64"
                height="40"
                fill={active ? 'var(--accent-primary)' : 'var(--plate-surface)'}
                stroke={active ? 'var(--accent-secondary)' : 'var(--plate-border)'}
                strokeWidth="1.2"
                opacity={active ? 1 : 0.52}
              />
              <text
                y="4"
                textAnchor="middle"
                fontSize="10.5"
                fontFamily="var(--font-sans)"
                fill={active ? '#F4F1EA' : 'var(--plate-muted)'}
              >
                {lang === 'en' ? `EXP_${i + 1}` : `专家 ${i + 1}`}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}

function Cache({ lang }: { lang: Lang }) {
  return (
    <g>
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={52}
          y={34 + i * 26}
          width="110"
          height="18"
          fill="var(--plate-surface)"
          stroke="var(--plate-border)"
          strokeWidth="1"
        />
      ))}
      <text x="58" y="46" fontSize="9" fontFamily="var(--font-sans)" fill="var(--plate-muted)">
        {lang === 'en' ? 'MHA 32,768' : '多头 32,768'}
      </text>
      <path
        d="M178 86 H214 M206 79 L214 86 L206 93"
        fill="none"
        stroke="var(--accent-secondary)"
        strokeWidth="1.5"
      />
      <rect
        x="228"
        y="64"
        width="64"
        height="44"
        fill="var(--accent-tertiary)"
        stroke="var(--plate-ink)"
        strokeWidth="1.2"
      />
      <text
        x="260"
        y="83"
        textAnchor="middle"
        fontSize="10"
        fontWeight="700"
        fontFamily="var(--font-sans)"
        fill="#0A0E17"
      >
        {lang === 'en' ? 'MLA' : '低秩压缩'}
      </text>
      <text x="260" y="98" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#0A0E17">
        {lang === 'en' ? '576 DIM' : '576 维'}
      </text>
    </g>
  );
}

function Rotation() {
  return (
    <g transform="translate(170 86)">
      <circle r="56" fill="none" stroke="var(--plate-border)" strokeWidth="1" strokeDasharray="3 4" />
      <circle r="34" fill="none" stroke="var(--plate-line)" strokeWidth="1" />
      <line x1="-68" y1="0" x2="68" y2="0" stroke="var(--plate-line)" strokeWidth="1" />
      <line x1="0" y1="-68" x2="0" y2="68" stroke="var(--plate-line)" strokeWidth="1" />
      <line x1="0" y1="0" x2="42" y2="-32" stroke="var(--accent-secondary)" strokeWidth="2.2" />
      <rect x="39" y="-35" width="6" height="6" fill="var(--accent-secondary)" />
      <line x1="0" y1="0" x2="50" y2="14" stroke="var(--accent-primary)" strokeWidth="2.2" />
      <rect x="47" y="11" width="6" height="6" fill="var(--accent-primary)" />
      <path d="M22 -16 A28 28 0 0 1 27 8" fill="none" stroke="var(--plate-ink)" strokeWidth="1.4" />
      <text x="34" y="-4" fontSize="9" fontFamily="var(--font-mono)" fill="var(--accent-secondary)">
        Δθ
      </text>
    </g>
  );
}

function ReasoningTree({ lang }: { lang: Lang }) {
  return (
    <g>
      <rect
        x="136"
        y="22"
        width="68"
        height="28"
        fill="var(--plate-surface)"
        stroke="var(--accent-secondary)"
        strokeWidth="1.2"
      />
      <text
        x="170"
        y="40"
        textAnchor="middle"
        fontSize="11"
        fontFamily="var(--font-mono)"
        fill="var(--plate-ink)"
      >
        3×?+2=17
      </text>
      {[
        { x: 74, label: '4', state: 'fail' },
        { x: 170, label: '5', state: 'pass' },
        { x: 266, label: '6', state: 'idle' },
      ].map((node) => (
        <g key={node.label}>
          <path
            d={`M170 50 V72 H${node.x} V98`}
            fill="none"
            stroke={
              node.state === 'pass'
                ? 'var(--signal-pass)'
                : node.state === 'fail'
                  ? 'var(--signal-fail)'
                  : 'var(--plate-line)'
            }
            strokeWidth={node.state === 'pass' ? '1.8' : '1.1'}
            strokeDasharray={node.state === 'idle' ? '4 4' : undefined}
          />
          <rect
            x={node.x - 24}
            y="98"
            width="48"
            height="42"
            fill={
              node.state === 'pass'
                ? 'color-mix(in srgb, var(--signal-pass) 18%, var(--plate-surface))'
                : 'var(--plate-surface)'
            }
            stroke={
              node.state === 'pass'
                ? 'var(--signal-pass)'
                : node.state === 'fail'
                  ? 'var(--signal-fail)'
                  : 'var(--plate-border)'
            }
            strokeWidth="1.3"
          />
          <text
            x={node.x}
            y="121"
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fontFamily="var(--font-mono)"
            fill="var(--plate-ink)"
          >
            {node.label}
          </text>
          <text
            x={node.x}
            y="134"
            textAnchor="middle"
            fontSize="8"
            fontFamily="var(--font-sans)"
            fill={
              node.state === 'pass'
                ? 'var(--signal-pass)'
                : node.state === 'fail'
                  ? 'var(--signal-fail)'
                  : 'var(--plate-muted)'
            }
          >
            {node.state === 'pass'
              ? '+1.0'
              : node.state === 'fail'
                ? '0.0'
                : lang === 'en'
                  ? 'WAIT'
                  : '待验证'}
          </text>
        </g>
      ))}
    </g>
  );
}

const ink = 'var(--plate-ink)';
const blue = 'var(--accent-primary-ink)';
const mint = 'var(--accent-tertiary)';
function SplitText({ lang }: { lang: Lang }) {
  const labels = lang === 'zh' ? ['小猫', '喜欢', '吃', '鱼'] : ['cat', 'nap'];
  return (
    <g textAnchor="middle" fontWeight="600">
      <text x="170" y="39" fill={ink} fontSize="20">
        {labels.join('')}
      </text>
      {labels.map((label, i) => (
        <path
          key={label}
          d={`M170 50 V68 H${170 + (i - (labels.length - 1) / 2) * 78} V90`}
          stroke={blue}
          strokeWidth="1.5"
        />
      ))}
      {labels.map((label, i) => (
        <g key={i} transform={`translate(${170 + (i - (labels.length - 1) / 2) * 78} 112)`}>
          <rect
            x="-35"
            y="-22"
            width="70"
            height="44"
            fill="var(--plate-surface)"
            stroke={i === 1 ? mint : blue}
          />
          <text y="7" fontSize="18" fill={i === 1 ? mint : ink}>
            {label}
          </text>
        </g>
      ))}
    </g>
  );
}
function Coordinates({ lang }: { lang: Lang }) {
  return (
    <g>
      <path
        d="M55 19 V142 H291 M55 142 L103 58 L152 42 M55 142 L254 107"
        stroke="var(--plate-line)"
        strokeWidth="1.6"
      />
      <path d="M103 58 L152 42 M103 58 L254 107" stroke={mint} strokeDasharray="4 4" />
      {[
        [103, 58],
        [152, 42],
        [254, 107],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`} fill={i === 2 ? blue : mint}>
          <circle r="16" opacity=".14" />
          <circle r="6" />
          <text y={i === 0 ? 32 : -16} fontWeight="600" fontSize="14" textAnchor="middle" fill={ink}>
            {(lang === 'zh' ? ['猫', '狗', '汽车'] : ['Cat', 'Dog', 'Car'])[i]}
          </text>
        </g>
      ))}
    </g>
  );
}
function NightLight() {
  return (
    <g>
      <path d="M60 47 L166 86 L60 125 M166 86 H240" stroke={blue} strokeWidth="2" />
      <path d="M60 47 Q160 0 260 86" stroke={mint} strokeWidth="1.3" strokeDasharray="4 4" />
      {[47, 125].map((y) => (
        <circle key={y} cx="60" cy={y} r="13" fill="var(--plate-surface)" stroke={blue} strokeWidth="2" />
      ))}
      <circle cx="166" cy="86" r="25" fill="var(--plate-surface)" stroke={blue} strokeWidth="2" />
      <text x="166" y="94" fill={ink} textAnchor="middle" fontSize="24">
        Σ
      </text>
      {[41, 29, 17].map((r, i) => (
        <circle key={r} cx="260" cy="86" r={r} fill="var(--signal-warn)" opacity={[0.1, 0.18, 1][i]} />
      ))}
    </g>
  );
}
function DecoderPlate() {
  return (
    <g>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${56 + 25 * i} ${100 - i * 33})`}>
          <path
            d="M0 0 L133 -12 L176 23 L43 35 Z"
            fill="var(--plate-surface)"
            stroke={i === 2 ? mint : blue}
            strokeWidth="1.6"
          />
          {Array.from({ length: 7 }, (_, j) => (
            <path
              key={j}
              d={`M${23 + 17 * j} ${8 - j * 1.5} l22 18`}
              stroke={i === 2 ? mint : blue}
              strokeWidth="9"
              opacity={j % 2 ? 0.48 : 1}
            />
          ))}
        </g>
      ))}
    </g>
  );
}
const plates = {
  token: SplitText,
  embedding: Coordinates,
  neuron: NightLight,
  transformer: DecoderPlate,
  generation: Tokens,
  attention: Network,
  training: Documents,
  moe: Routing,
  mla: Cache,
  rope: Rotation,
  rl: ReasoningTree,
};

export function CourseArt({ id, lang = 'zh' }: { id: LessonId; lang?: Lang }) {
  const Plate = plates[id];
  const index = useId();
  return (
    <div className="plate">
      <svg viewBox="0 0 340 172" fill="none" aria-hidden="true">
        <defs>
          <pattern id={`pm-grid-${index}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M12 10 V14 M10 12 H14" stroke="var(--plate-dot)" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="340" height="172" fill={`url(#pm-grid-${index})`} />
        <g className="drawing">
          <Plate lang={lang} />
        </g>
      </svg>
    </div>
  );
}
