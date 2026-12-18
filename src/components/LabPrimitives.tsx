import { useEffect, useRef } from 'react';

/**
 * Original Graphia AI Pivot Emblem:
 * Precision concentric square-aperture + rotated tensor diamond + center axis dot.
 */
export function PivotMark({
  size = 16,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Split precision aperture frame */}
      <path
        d="M3 8V3H8M16 3H21V8M21 16V21H16M8 21H3V16"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="square"
      />
      {/* Rotated inner tensor diamond */}
      <path
        d="M12 5.2L18.8 12L12 18.8L5.2 12Z"
        stroke="var(--accent-primary)"
        strokeWidth="1.5"
        fill="color-mix(in srgb, var(--accent-primary) 22%, transparent)"
      />
      {/* Center pivot core */}
      <rect x="10.5" y="10.5" width="3" height="3" fill="currentColor" />
    </svg>
  );
}

/**
 * L-shaped optical viewfinder brackets (┌ ┐ └ ┘) for technical frames.
 */
export function ViewfinderBrackets({ variant = 'accent' }: { variant?: 'accent' | 'subtle' }) {
  const mod = variant === 'subtle' ? 'vf-bracket--subtle' : 'vf-bracket--accent';
  return (
    <>
      <span className={`vf-bracket ${mod} vf-bracket--tl`} aria-hidden="true" />
      <span className={`vf-bracket ${mod} vf-bracket--tr`} aria-hidden="true" />
      <span className={`vf-bracket ${mod} vf-bracket--bl`} aria-hidden="true" />
      <span className={`vf-bracket ${mod} vf-bracket--br`} aria-hidden="true" />
    </>
  );
}

export function FilmGrain() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(size, size);
    const data = img.data;
    let seed = 0x4a2f7b1d;
    for (let i = 0; i < data.length; i += 4) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const v = (seed >>> 24) & 0xff;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    el.style.backgroundImage = `url(${canvas.toDataURL('image/png')})`;
  }, []);

  return <div ref={ref} className="pm-film-grain" aria-hidden="true" />;
}

/**
 * Tabular Odometer powered by WAAPI character-diffed vertical slot roll.
 */
const ODOMETER_DURATION_MS = 190;
const ODOMETER_EASING = 'cubic-bezier(0.23, 1, 0.32, 1)';

interface SlotRec {
  slotEl: HTMLSpanElement;
  charEl: HTMLSpanElement;
  outEl: HTMLSpanElement | null;
  inAnim: Animation | null;
  outAnim: Animation | null;
  char: string;
}

export function Odometer({ value, className = '' }: { value: string; className?: string }) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const stateRef = useRef<{ currentValue: string; slots: SlotRec[] }>({
    currentValue: value,
    slots: [],
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const cancelSlot = (slot: SlotRec) => {
      try {
        slot.inAnim?.cancel();
      } catch {
        // ignore
      }
      try {
        slot.outAnim?.cancel();
      } catch {
        // ignore
      }
      slot.inAnim = null;
      slot.outAnim = null;
      if (slot.outEl?.parentNode) {
        slot.outEl.parentNode.removeChild(slot.outEl);
      }
      slot.outEl = null;
    };

    const clearAll = () => {
      stateRef.current.slots.forEach(cancelSlot);
      stateRef.current.slots = [];
    };

    const createSlot = (ch: string): SlotRec => {
      const slotEl = document.createElement('span');
      slotEl.className = 'pm-odometer__slot';
      slotEl.setAttribute('aria-hidden', 'true');
      const charEl = document.createElement('span');
      charEl.className = 'pm-odometer__char';
      charEl.textContent = ch;
      slotEl.appendChild(charEl);
      return { slotEl, charEl, outEl: null, inAnim: null, outAnim: null, char: ch };
    };

    const nextStr = String(value ?? '');
    if (reducedMotion) {
      clearAll();
      stateRef.current.currentValue = nextStr;
      container.setAttribute('aria-label', nextStr);
      container.textContent = nextStr;
      return;
    }

    if (stateRef.current.slots.length === 0) {
      container.textContent = '';
      const chars = Array.from(stateRef.current.currentValue);
      const frag = document.createDocumentFragment();
      for (const ch of chars) {
        const rec = createSlot(ch);
        stateRef.current.slots.push(rec);
        frag.appendChild(rec.slotEl);
      }
      container.appendChild(frag);
      container.setAttribute('aria-label', stateRef.current.currentValue);
      if (nextStr === stateRef.current.currentValue) return;
    }

    const prevChars = Array.from(stateRef.current.currentValue);
    const nextChars = Array.from(nextStr);
    stateRef.current.currentValue = nextStr;
    container.setAttribute('aria-label', nextStr);

    while (stateRef.current.slots.length > nextChars.length) {
      const removed = stateRef.current.slots.pop();
      if (removed) {
        cancelSlot(removed);
        removed.slotEl.parentNode?.removeChild(removed.slotEl);
      }
    }

    for (let i = 0; i < nextChars.length; i++) {
      const nextCh = nextChars[i];
      const prevCh = i < prevChars.length ? prevChars[i] : null;
      if (i >= stateRef.current.slots.length) {
        const rec = createSlot(nextCh);
        stateRef.current.slots.push(rec);
        container.appendChild(rec.slotEl);
        if (typeof rec.charEl.animate === 'function') {
          rec.inAnim = rec.charEl.animate(
            [
              { transform: 'translateY(100%)', filter: 'blur(1.5px)', opacity: 0 },
              { transform: 'translateY(0%)', filter: 'blur(0px)', opacity: 1 },
            ],
            { duration: ODOMETER_DURATION_MS, easing: ODOMETER_EASING, fill: 'none' },
          );
          rec.inAnim.finished.then(() => {
            rec.inAnim = null;
          }).catch(() => {});
        }
        continue;
      }

      const slot = stateRef.current.slots[i];
      if (prevCh === nextCh && slot.char === nextCh) continue;

      cancelSlot(slot);
      const outgoingEl = slot.charEl;
      outgoingEl.style.position = 'absolute';
      outgoingEl.style.left = '0';
      outgoingEl.style.top = '0';
      outgoingEl.style.pointerEvents = 'none';

      const incomingEl = document.createElement('span');
      incomingEl.className = 'pm-odometer__char';
      incomingEl.textContent = nextCh;

      slot.slotEl.appendChild(incomingEl);
      slot.charEl = incomingEl;
      slot.outEl = outgoingEl;
      slot.char = nextCh;

      if (typeof incomingEl.animate === 'function') {
        const outAnim = outgoingEl.animate(
          [
            { transform: 'translateY(0%)', filter: 'blur(0px)', opacity: 1 },
            { transform: 'translateY(-100%)', filter: 'blur(1.5px)', opacity: 0 },
          ],
          { duration: ODOMETER_DURATION_MS, easing: ODOMETER_EASING, fill: 'forwards' },
        );
        slot.outAnim = outAnim;
        outAnim.finished
          .then(() => {
            outgoingEl.parentNode?.removeChild(outgoingEl);
            if (slot.outEl === outgoingEl) {
              slot.outEl = null;
              slot.outAnim = null;
            }
          })
          .catch(() => {});

        const inAnim = incomingEl.animate(
          [
            { transform: 'translateY(100%)', filter: 'blur(1.5px)', opacity: 0.35 },
            { transform: 'translateY(0%)', filter: 'blur(0px)', opacity: 1 },
          ],
          { duration: ODOMETER_DURATION_MS, easing: ODOMETER_EASING, fill: 'none' },
        );
        slot.inAnim = inAnim;
        inAnim.finished
          .then(() => {
            if (slot.inAnim === inAnim) slot.inAnim = null;
          })
          .catch(() => {});
      } else {
        outgoingEl.parentNode?.removeChild(outgoingEl);
        slot.outEl = null;
      }
    }
  }, [value]);

  return (
    <span ref={containerRef} className={`pm-odometer ${className}`}>
      {value}
    </span>
  );
}

function pointAlongRectPerimeter(dist: number, w: number, h: number) {
  const perim = 2 * (w + h);
  const d = ((dist % perim) + perim) % perim;
  if (d < w) return { x: d, y: 0.75 };
  if (d < w + h) return { x: w - 0.75, y: d - w };
  if (d < 2 * w + h) return { x: w - (d - (w + h)), y: h - 0.75 };
  return { x: 0.75, y: h - (d - (2 * w + h)) };
}

/**
 * Precision oscilloscope signal trace & square cursor sweeping along a card's perimeter on hover.
 */
export function PerimeterTraceCanvas({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let rafId = 0;
    let phase = 0;

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        rafId = requestAnimationFrame(render);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bw = Math.max(1, Math.round(rect.width * dpr));
      const bh = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const perim = 2 * (w + h);
      phase = (phase + perim * 0.0055) % perim;

      const trailSteps = 22;
      const trailLength = Math.min(180, perim * 0.22);
      for (let i = 0; i < trailSteps; i++) {
        const frac = i / trailSteps;
        const p1 = pointAlongRectPerimeter(phase - frac * trailLength, w, h);
        const p2 = pointAlongRectPerimeter(phase - ((i + 1) / trailSteps) * trailLength, w, h);
        if (Math.hypot(p1.x - p2.x, p1.y - p2.y) < 30) {
          ctx.strokeStyle =
            frac < 0.3
              ? `rgba(230, 210, 168, ${(0.95 * (1 - frac)).toFixed(3)})`
              : `rgba(61, 111, 232, ${(0.72 * (1 - frac)).toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }

      // Square precision telemetry head + secondary echo tick
      const head = pointAlongRectPerimeter(phase, w, h);
      ctx.fillStyle = '#E6D2A8';
      ctx.fillRect(head.x - 2.5, head.y - 2.5, 5, 5);

      const echo = pointAlongRectPerimeter(phase - 20, w, h);
      ctx.fillStyle = '#3D6FE8';
      ctx.fillRect(echo.x - 1.5, echo.y - 1.5, 3, 3);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      className="catalog-card__trace-border"
      aria-hidden="true"
    />
  );
}
