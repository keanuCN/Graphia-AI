import { useEffect, useRef } from 'react';
import { drawPlate, plateWidth as W, plateHeight as H } from './historyArt';

const count = 4250;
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
    const scatter = dust ? random() ** 2 * 62 : 1.4;
    return {
      x: (pixel % W) + (random() - 0.5) * scatter,
      y: Math.floor(pixel / W) + (random() - 0.5) * scatter,
      gold: pixels[pixel * 4] > pixels[pixel * 4 + 2],
      depth: random() - 0.5,
      radius: 0.6 + random() ** 3 * 1.9,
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
    const start = points.current ?? Float32Array.from(xy, (_, i) => random() * (i % 2 ? H : W));
    const sky = Array.from({ length: 400 }, () => ({
      x: random() * W,
      y: random() * H,
      f: random() * 6.28,
      r: 0.35 + random() ** 5 * 1.65,
    }));
    const ink = paper ? ['#164fc4', '#916513', '#316be1'] : ['#5897ff', '#ffd694', '#b8eaff'];
    const wash = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.47);
    wash.addColorStop(0, paper ? '#2d67f81f' : '#2764ff2f');
    wash.addColorStop(1, '#2554df00');
    const star = document.createElement('canvas');
    star.width = star.height = 40;
    const pen = star.getContext('2d')!;
    const bloom = pen.createRadialGradient(20, 20, 0, 20, 20, 20);
    bloom.addColorStop(0, '#c7ddff');
    bloom.addColorStop(0.14, '#68a6ff9f');
    bloom.addColorStop(1, '#317bfa00');
    pen.fillStyle = bloom;
    pen.fillRect(0, 0, 40, 40);
    let raf = 0,
      visible = false,
      t = 0,
      last = 0,
      transition = 0;
    const render = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = paper ? 'source-over' : 'lighter';
      ctx.globalAlpha = 1;
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = ink[0];
      for (const s of sky) {
        ctx.globalAlpha = 0.32 + 0.26 * Math.sin(s.f + t);
        ctx.fillRect(s.x + Math.sin(s.f + t * 0.25) * 8, s.y, s.r, s.r);
      }
      const angle = 0.05 * Math.sin(t * 0.67);
      for (let i = 0; i < count; i++) {
        const p = field[i];
        const f = Math.max(0, Math.min(1, transition * 1.4 - p.phase * 0.062));
        const blend = f * f * (3 - 2 * f);
        const drift = Math.sin(blend * Math.PI);
        const z = p.depth * (p.dust ? 230 : 68);
        const breathe = 1 + z * 0.00023 + 0.018 * Math.sin(t * 0.87);
        const x = W / 2 + (p.x - W / 2) * breathe + z * angle;
        const y = H / 2 + (p.y - H / 2) * breathe + Math.sin(t + p.phase) * (p.dust ? 8 : 1.35);
        const left = (xy[2 * i] = start[i * 2] * (1 - blend) + x * blend + drift * (p.y - H / 2) * 0.83);
        const top = (xy[2 * i + 1] =
          start[i * 2 + 1] * (1 - blend) + y * blend - drift * (p.x - W / 2) * 0.63);
        const pulse = (0.5 + 0.5 * Math.cos(t * 2.1 - x * 0.024 + y * 0.007)) ** 6;
        const size = p.radius * (0.9 + pulse * 0.6);
        ctx.globalAlpha = (p.dust ? 0.41 : 0.56 + 0.28 * Math.cos(p.phase + 1.2 * t)) * (1 - 0.5 * drift);
        ctx.fillStyle = ink[p.gold ? 1 : i % 4 === 0 ? 2 : 0];
        ctx.fillRect(left, top, size, size);
        if (!paper && i % 7 === 0) {
          ctx.globalAlpha *= 0.43 + pulse * 0.57;
          const side = 6 + size * 2;
          ctx.drawImage(star, left - side, top - side, side * 2, side * 2);
        }
      }
      ctx.globalAlpha = 1;
    };
    function tick(now: number) {
      const dt = Math.max(0, Math.min(60, now - last)) / 1000;
      last = now;
      t += dt;
      transition = Math.min(1, transition + dt * 0.8);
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
      c.width = Math.round(e.contentRect.width * ratio);
      c.height = Math.round(e.contentRect.height * ratio);
      ctx.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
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
