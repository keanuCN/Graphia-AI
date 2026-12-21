import { useEffect, useRef } from 'react';
import { drawPlate, plateWidth as W, plateHeight as H } from './historyArt';

const count = 4600;
// Wider logical canvas so the starfield and morphing dust span the whole stage,
// while the silhouette itself anchors gracefully in the right visual zone.
const stageW = 1040;
const stageH = 440;
const plateOffsetX = stageW - W - 24;
const plateOffsetY = (stageH - H) * 0.5;

function randomStream() {
  let seed = 9307;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

// Read an original vector plate once per event. Corresponding particles
// leave the previous silhouette and land on ink, not on a new slide.
function targets(year: number) {
  const mask = document.createElement('canvas');
  mask.width = W;
  mask.height = H;
  const pen = mask.getContext('2d')!;
  drawPlate(pen, year);
  const pixels = pen.getImageData(0, 0, W, H).data;
  const ink: number[] = [];
  for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] > 82) ink.push(i / 4);
  const random = randomStream();
  return Array.from({ length: count }, (_, i) => {
    const pixel = ink[Math.floor(random() * ink.length)];
    const dust = i % 6 === 0;
    const scatter = dust ? random() ** 2 * 96 : 1.3;
    return {
      x: plateOffsetX + (pixel % W) + (random() - 0.5) * scatter,
      y: plateOffsetY + Math.floor(pixel / W) + (random() - 0.5) * scatter,
      accent: pixels[pixel * 4] > pixels[pixel * 4 + 2],
      depth: random() - 0.5,
      radius: 0.55 + random() ** 3 * 2.0,
      phase: random() * 6.28,
      dust,
    };
  });
}

export function HistorySky({ year, paper, paused }: { year: number; paper: boolean; paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const points = useRef<Float32Array | null>(null);
  const hold = useRef(paused);
  const resync = useRef<(() => void) | null>(null);

  useEffect(() => {
    hold.current = paused;
    resync.current?.();
  }, [paused]);

  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const random = randomStream();
    const field = targets(year);
    const xy = new Float32Array(count * 2);
    const start =
      points.current ??
      Float32Array.from(xy, (_, i) => random() * (i % 2 ? stageH : stageW));
    const sky = Array.from({ length: 560 }, () => ({
      x: random() * stageW,
      y: random() * stageH,
      f: random() * 6.28,
      r: 0.4 + random() ** 5 * 1.85,
      depth: 0.25 + random() * 0.75,
    }));

    // Harmonized with deep sapphire (#2246A6) + titanium silver (#C8D3E6 / #DFE6F2)
    const ink = paper
      ? ['#1a3a8a', '#475569', '#2e5cd1']
      : ['#4c7cf0', '#dfe6f2', '#8eb6f5'];

    const wash = ctx.createRadialGradient(
      plateOffsetX + W * 0.5,
      stageH * 0.5,
      20,
      plateOffsetX + W * 0.5,
      stageH * 0.5,
      W * 0.78,
    );
    wash.addColorStop(0, paper ? '#1a3a8a22' : '#2246a648');
    wash.addColorStop(0.55, paper ? '#1a3a8a0a' : '#142f7322');
    wash.addColorStop(1, '#142f7300');

    const star = document.createElement('canvas');
    star.width = star.height = 44;
    const pen = star.getContext('2d')!;
    const bloom = pen.createRadialGradient(22, 22, 0, 22, 22, 22);
    bloom.addColorStop(0, '#eef3fc');
    bloom.addColorStop(0.16, '#8eb6f598');
    bloom.addColorStop(1, '#2246a600');
    pen.fillStyle = bloom;
    pen.fillRect(0, 0, 44, 44);

    let raf = 0,
      visible = false,
      t = 0,
      last = 0,
      transition = 0;

    const render = () => {
      ctx.clearRect(0, 0, stageW, stageH);
      ctx.globalCompositeOperation = paper ? 'source-over' : 'lighter';
      ctx.globalAlpha = 1;
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, stageW, stageH);

      // Deep ambient starfield
      ctx.fillStyle = ink[2];
      for (const s of sky) {
        ctx.globalAlpha = (paper ? 0.16 : 0.22 + 0.24 * Math.sin(s.f + t * 0.9)) * s.depth;
        const sx = s.x + Math.sin(s.f + t * 0.22) * 10;
        const sy = s.y + Math.cos(s.f + t * 0.16) * 5;
        ctx.fillRect(sx, sy, s.r, s.r);
      }

      const cx = plateOffsetX + W / 2;
      const cy = plateOffsetY + H / 2;
      const angle = 0.055 * Math.sin(t * 0.62);

      for (let i = 0; i < count; i++) {
        const p = field[i];
        const f = Math.max(0, Math.min(1, transition * 1.38 - p.phase * 0.062));
        const blend = f * f * (3 - 2 * f);
        const drift = Math.sin(blend * Math.PI);
        const z = p.depth * (p.dust ? 280 : 82);
        const breathe = 1 + z * 0.00024 + 0.02 * Math.sin(t * 0.84);
        const x = cx + (p.x - cx) * breathe + z * angle;
        const y =
          cy +
          (p.y - cy) * breathe +
          Math.sin(t + p.phase) * (p.dust ? 9 : 1.45);

        const left = (xy[2 * i] =
          start[i * 2] * (1 - blend) + x * blend + drift * (p.y - cy) * 0.72);
        const top = (xy[2 * i + 1] =
          start[i * 2 + 1] * (1 - blend) + y * blend - drift * (p.x - cx) * 0.56);

        const pulse = (0.5 + 0.5 * Math.cos(t * 2.0 - x * 0.02 + y * 0.008)) ** 6;
        const size = p.radius * (0.9 + pulse * 0.62);
        ctx.globalAlpha =
          (p.dust ? 0.38 : 0.58 + 0.28 * Math.cos(p.phase + 1.15 * t)) * (1 - 0.45 * drift);
        ctx.fillStyle = ink[p.accent ? 1 : i % 4 === 0 ? 2 : 0];
        ctx.fillRect(left, top, size, size);

        if (!paper && i % 7 === 0) {
          ctx.globalAlpha *= 0.45 + pulse * 0.55;
          const side = 6.5 + size * 2.1;
          ctx.drawImage(star, left - side, top - side, side * 2, side * 2);
        }
      }
      ctx.globalAlpha = 1;
    };

    function tick(now: number) {
      const dt = Math.max(0, Math.min(60, now - last)) / 1000;
      last = now;
      t += dt;
      transition = Math.min(1, transition + dt * 0.76);
      render();
      raf = requestAnimationFrame(tick);
    }

    function sync() {
      cancelAnimationFrame(raf);
      if (!visible || document.hidden) return;
      last = performance.now();
      if (motion.matches) transition = 1;
      render();
      if (!motion.matches && !hold.current) raf = requestAnimationFrame(tick);
    }

    resync.current = sync;
    const resize = new ResizeObserver(([e]) => {
      const ratio = Math.min(2, devicePixelRatio || 1);
      const cw = Math.round(e.contentRect.width * ratio);
      const ch = Math.round(e.contentRect.height * ratio);
      c.width = cw;
      c.height = ch;
      const scale = Math.min(cw / stageW, ch / stageH);
      const ox = cw - stageW * scale;
      const oy = (ch - stageH * scale) * 0.5;
      ctx.setTransform(scale, 0, 0, scale, ox, oy);
      sync();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    resize.observe(c);
    observer.observe(c);
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      resync.current = null;
      if (transition > 0) points.current = xy;
      cancelAnimationFrame(raf);
      resize.disconnect();
      observer.disconnect();
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [paper, year]);

  return <canvas ref={ref} className="history-sky" aria-hidden="true" />;
}
