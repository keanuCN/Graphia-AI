import { useContext, useId, type ReactNode } from 'react';
import { CameraContext } from './Presentation';

export function GuideCanvas({
  children,
  label,
  interactive,
}: {
  children: ReactNode;
  label: string;
  interactive?: boolean;
}) {
  const focus = useContext(CameraContext);
  const glow = useId();
  const zoom = focus ? 1 + focus.strength * 0.075 : 1;
  const x = focus ? 320 + (focus.x - 320) * 0.76 : 320;
  const y = focus ? 180 + (focus.y - 180) * 0.75 : 180;
  return (
    <svg
      className="guide-visual"
      viewBox={focus ? '-39 -23 718 406' : '0 0 640 360'}
      role={interactive ? 'group' : 'img'}
      aria-label={label}
      textAnchor="middle"
      fill="var(--fg-primary)"
      fontSize={23}
    >
      {focus && (
        <defs>
          <radialGradient id={glow}>
            <stop stopColor="var(--accent-tertiary)" stopOpacity=".15" />
            <stop offset="1" stopColor="var(--accent-primary-ink)" stopOpacity="0" />
          </radialGradient>
        </defs>
      )}
      <g
        className={focus ? 'focus-camera' : undefined}
        transform={`translate(${x} ${y}) scale(${zoom}) translate(${-x} ${-y})`}
      >
        {focus && (
          <ellipse
            pointerEvents="none"
            cx={focus.x}
            cy={focus.y}
            rx="198"
            ry="130"
            fill={`url(#${glow})`}
            opacity={Math.min(1, focus.strength)}
          />
        )}
        {children}
      </g>
    </svg>
  );
}
