import type { ReactNode } from 'react';

export function GuideCanvas({
  children,
  label,
  interactive,
}: {
  children: ReactNode;
  label: string;
  interactive?: boolean;
}) {
  return (
    <svg
      className="guide-visual"
      viewBox="0 0 640 360"
      role={interactive ? 'group' : 'img'}
      aria-label={label}
      textAnchor="middle"
      fill="var(--fg-primary)"
      fontSize={23}
    >
      {children}
    </svg>
  );
}
