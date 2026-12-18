import { useEffect, useRef } from 'react';

type Ctx = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const { cos, sin } = Math;

function halo(ctx: Ctx, x: number, y: number, width: number, height: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width, height);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, color.slice(0, 7) + '00');
  ctx.fillStyle = gradient;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

// The two poles stay on the vertical axis. Rotate a belt of facets between
// them and sort back to front to keep the glass silhouette readable.
function drawPrism(ctx: Ctx, r: number, angle: number, paper: boolean) {
  const belt = Array.from({ length: 6 }, (_, i) => {
    const a = angle + (tau * i) / 6;
    return { x: 0.81 * r * cos(a), y: 0.19 * r * sin(a), z: sin(a) };
  });
  const sides = belt
    .map((p, i) => {
      const q = belt[(i + 1) % belt.length];
      return { p, q, depth: (p.z + q.z) * 0.5 };
    })
    .sort((a, b) => a.depth - b.depth);
  const edge = paper ? '#163e96' : '#e6d2a8';
  for (const { p, q, depth } of sides) {
    for (const pole of [-r, r]) {
      const light = (p.z - q.z) * 0.5 + 0.5;
      const face = ctx.createLinearGradient(p.x, pole, q.x, q.y);
      const top = pole < 0;
      face.addColorStop(0, top ? '#b7e1ff' : '#122e80');
      face.addColorStop(0.65, top ? '#4c86ff' : '#1d4fd8');
      face.addColorStop(1, top ? '#143c9e' : '#9bd2ff');
      ctx.beginPath();
      ctx.moveTo(0, pole);
      ctx.lineTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.closePath();
      ctx.fillStyle = face;
      ctx.globalAlpha = depth < 0 ? 0.12 : 0.16 + 0.66 * (top ? light : 1 - light);
      ctx.fill();
      ctx.globalAlpha = depth < 0 ? 0.21 : 0.88;
      ctx.lineWidth = depth < 0 ? 0.65 : 1;
      ctx.strokeStyle = edge;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = paper ? '#79540c' : '#fbf4e4';
  ctx.fillRect(-0.095 * r, -0.095 * r, 0.19 * r, 0.19 * r);
  ctx.restore();
  if (!paper) halo(ctx, 0, 0, r * 0.39, r * 0.39, '#e6d2a8d0');
}

// Perspective rows of dots form two continuous wave surfaces. Each row is
// sampled once, with its crests, passing highlights and cursor lift in phase.
function makeField(ctx: Ctx, w: number, h: number, paper: boolean) {
  const small = w < 640;
  const r = Math.min(h * 0.275, w * 0.114);
  const gap = r * 0.72;
  const frequency = small ? 5.55 : 8.2;
  const waveHeight = Math.min(h * 0.95, w * 0.415);
  const span = w / 2 - gap;
  const rows = small ? 33 : 43;
  const cols = Math.max(42, Math.min(196, Math.round(span / (small ? 3.5 : 5.8))));
  const ink = paper ? ['#2456c9', '#153c7a', '#8a6a1f'] : ['#3d75ff', '#6dbbff', '#f7eed8'];
  const dust = Array.from({ length: small ? 80 : 210 }, (_, i) => ({
    x: sin(i * 81) * w * 0.5,
    y: cos(i * 35) * h * 0.42,
    phase: i * 9.2,
    size: 0.6 + sin(i * 65) ** 6 * 1.25,
  }));
  const x = new Float32Array(cols + 1);
  const y = new Float32Array(cols + 1);
  const intensity = new Float32Array(cols + 1);
  const focus = new Float32Array(cols + 1);

  return (time: number, scroll: number, pointer: number, hover: number) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.globalCompositeOperation = paper ? 'source-over' : 'lighter';
    const phase = time * 0.78 + scroll * 2.3;
    const breath = (1 + cos(time * tau * 0.29)) * 0.5;
    halo(ctx, 0, 0, r * 3.7, r * 1.95, paper ? '#3d6fe81a' : '#2f6bff38');
    halo(ctx, 0, 0, w * 0.55, h * 0.18, paper ? '#2456c912' : '#224cf41e');
    ctx.fillStyle = ink[1];
    for (const p of dust) {
      ctx.globalAlpha = 0.22 + 0.2 * sin(phase * 1.8 + p.phase);
      ctx.fillRect(
        p.x + 12 * sin(p.phase + time * 0.22),
        p.y + 9 * cos(time * 0.39 + p.phase),
        p.size,
        p.size,
      );
    }
    for (const side of [-1, 1]) {
      for (let row = 0; row < rows; row++) {
        const v = row / (rows - 1);
        const z = v - 0.5;

        // Wrap at a whole column, keeping each glint on its moving particle.
        const advance = time * 1.45 + v * 0.05;
        const flow = advance % 1;
        const wavePhase = phase + v * 3.9 + side * 0.42;
        for (let i = 0; i <= cols; i++) {
          const u = (i + flow) / cols;
          const d = u * (1 + z * 0.26 * (1 - u ** 3));
          const xx = side * (gap + span * d);
          const spread = 1 - Math.exp(-u * 8);
          const envelope = spread * (1 - 0.6 * u * u);
          const a = sin(u * frequency - wavePhase);
          const b = cos(u * frequency * 1.58 + phase * 0.62 + z * 3.7);
          const pulse = (0.5 + 0.5 * cos(tau * (u * 1.2 - time * 0.29) + z * 1.2)) ** 10;
          const dist = (xx - pointer) / Math.min(w * 0.21, 132);
          const lift = hover * Math.exp(-dist * dist);
          x[i] = xx;
          y[i] = waveHeight * envelope * (z * 0.46 + a * 0.207 + b * 0.087 - lift * 0.08);
          focus[i] = Math.max(lift, pulse);
          intensity[i] = Math.min(
            1,
            (0.37 + v * 0.33 + pulse * 0.42 + lift * 0.6) * (1 - 0.76 * u ** 4) * (0.65 + 0.35 * spread),
          );
        }
        if (row % 5 === 0) {
          ctx.globalAlpha = paper ? 0.2 : 0.145;
          ctx.lineWidth = 0.65;
          ctx.strokeStyle = ink[row % 3];
          ctx.beginPath();
          for (let i = 0; i <= cols; i++) ctx.lineTo(x[i], y[i]);
          ctx.stroke();
        }
        for (let i = 0; i <= cols; i++) {
          const light = intensity[i];
          const size = (0.78 + v * 0.76 + light ** 3 * 1.13) * (small ? 0.86 : 1);
          ctx.globalAlpha = light * (paper ? 0.83 : 1);
          ctx.fillStyle = ink[light > 0.84 ? 2 : light > 0.62 ? 1 : 0];
          ctx.fillRect(x[i] - size * 0.5, y[i] - size * 0.5, size, size);
          if (!paper && focus[i] > 0.55 && (row * 43 + i - Math.floor(advance)) % 137 === 0) {
            ctx.globalAlpha = (focus[i] - 0.55) * 1.9;
            halo(ctx, x[i], y[i], 19, 1.1, '#f7eed8df');
            halo(ctx, x[i], y[i], 12, 12, '#8fb8ff8c');
          }
        }
      }
      ctx.globalAlpha = 1;
      halo(ctx, side * gap, 0, r * (1.5 + 0.4 * breath), r * 0.66, paper ? '#2f6bff25' : '#3c86e844');
      halo(ctx, side * gap, 0, r * 2.4, r * 0.05, paper ? '#183e9e90' : '#e6d2a8ce');
    }
    ctx.globalCompositeOperation = 'source-over';
    drawPrism(ctx, r, time * 0.34 + scroll * 0.96 + hover * (pointer / w) * 0.56 + 0.38, paper);
    if (!paper) halo(ctx, 0, 0, r * (0.35 + breath * 0.56), r * 0.47, '#cfe4ff55');
    ctx.restore();
  };
}

export function HarmonicInterlude({ paper = false, lang = 'zh' }: { paper?: boolean; lang?: 'zh' | 'en' }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clock = useRef(0);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let paint: ReturnType<typeof makeField> | undefined;
    let visible = false,
      frame = 0,
      last = 0,
      scroll = 0;
    let cursor = 0,
      target = 0,
      hover = 0,
      over = 0;
    const position = () => {
      const rect = canvas.getBoundingClientRect();
      scroll = (innerHeight - rect.top) / (innerHeight + rect.height) - 0.5;
    };
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(now - last, 60)) * 0.001;
      last = now;
      clock.current += dt;
      const follow = 1 - Math.exp(-dt * 6);
      cursor += (target - cursor) * follow;
      hover += (over - hover) * follow;
      paint?.(clock.current, scroll, cursor, hover);
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden || !paint) return;
      if (motion.matches) {
        paint(0, 0, 0, 0);
        return;
      }
      last = performance.now();
      position();
      frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || motion.matches) return;
      target = event.offsetX - canvas.clientWidth * 0.5;
      if (!over) cursor = target;
      over = 1;
    };
    const leave = () => {
      over = 0;
    };
    const onScroll = () => {
      if (visible && !motion.matches) position();
    };
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      paint = makeField(ctx, width, height, paper);
      sync();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(canvas);
    resize.observe(canvas);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', leave);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', leave);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
    };
  }, [paper]);
  return (
    <section
      className="act-harmonic"
      id="act-harmonic"
      aria-label={lang === 'en' ? 'Particle prism' : '粒子棱镜'}
    >
      <div className="act-harmonic__pin">
        <canvas ref={canvasRef} className="act-harmonic__canvas" data-visual="prism" aria-hidden="true" />
      </div>
    </section>
  );
}
