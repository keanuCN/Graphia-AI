import { useEffect, useRef } from 'react';

type Point = [number, number];

// Two edges of one silk sheet in a 1440 × 540 design space. Each group of
// three points after the origin is a cubic segment. The folds run back
// against the flow, so that the strands can pass in front of one another.
const near: Point[] = [
  [-230, 435],
  [132, 440],
  [247, 52],
  [500, 211],
  [713, 345],
  [591, 503],
  [782, 474],
  [973, 445],
  [775, 40],
  [1064, 64],
  [1353, 88],
  [1202, 465],
  [1670, 236],
];
const far: Point[] = [
  [-230, 120],
  [121, 58],
  [157, 397],
  [423, 366],
  [689, 335],
  [751, 51],
  [821, 193],
  [891, 335],
  [663, 507],
  [989, 389],
  [1315, 271],
  [1310, 46],
  [1670, 216],
];

function curve(points: Point[], u: number) {
  const segments = (points.length - 1) / 3;
  const i = Math.min(segments - 1, Math.floor(u * segments));
  const t = u * segments - i,
    s = 1 - t;
  const k = i * 3;
  function axis(n: number) {
    return (
      points[k][n] * s ** 3 +
      3 * points[k + 1][n] * s * s * t +
      3 * points[k + 2][n] * s * t * t +
      points[k + 3][n] * t ** 3
    );
  }
  return { x: axis(0), y: axis(1) };
}

const steps = 180;
const spine = Array.from({ length: steps + 1 }, (_, i) => {
  const u = i / steps;
  return { u, a: curve(near, u), b: curve(far, u) };
});

function makeSilk(paper: boolean) {
  // Deterministic distribution: moving a pointer or resizing never re-rolls the grain.
  let seed = 3459;
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const threads = Array.from({ length: 238 }, (_, i) => {
    const fringe = i > 191;
    const v = fringe ? random() * 1.52 - 0.26 : (1 - Math.cos((i / 191) * Math.PI)) * 0.5;
    const twist = v * Math.PI;
    const shine = 0.5 + 0.5 * Math.sin(v * 28 + 2 * Math.sin(v * 21));
    return {
      v,
      fringe,
      bow: Math.sin(twist),
      bend: Math.sin(twist * 2),
      jitter: (random() - 0.5) * (fringe ? 90 : 6),
      alpha: (fringe ? 0.036 : 0.07 + shine * 0.16) * (0.5 + random()),
      width: 0.46 + random() * 0.62,
      color: i % 9 === 0 ? 2 : v < 0.34 || (v > 0.57 && v < 0.75) ? 0 : 1,
      dust: Array.from({ length: fringe ? 14 : 10 }, () => ({
        start: random(),
        drift: (random() - 0.5) * (fringe ? 95 : 13),
        size: random() ** 3 * 1.65 + 0.42,
      })),
      speed: 0.032 + random() * 0.044,
    };
  });
  const sky = Array.from({ length: 550 }, () => ({
    x: random() * 1580 - 70,
    y: random() * 560,
    r: random() ** 4 * 1.8 + 0.45,
    a: random() * 6.28,
  }));
  const x = new Float32Array(steps + 1),
    y = new Float32Array(steps + 1);
  const nodes = spine.map(({ u, a, b }) => ({
    u,
    a,
    b,
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    bx: 0,
    by: 0,
    tx: 0,
    ty: 0,
  }));
  const palette = paper
    ? [
        ['#12327A', '#1F4FC0', '#3D6FE0', '#163E96', '#2A5AC8'],
        ['#1E5A8A', '#3D86D6', '#153C7A', '#2A64B0', '#1B4A8C'],
        ['#0F1E3C', '#2A4A78', '#1A3560', '#163E96', '#0F1E3C'],
      ]
    : [
        ['#143C9E', '#2F6BFF', '#4C86FF', '#1D4FD8', '#122E80'],
        ['#1F5FA8', '#4FA8FF', '#9BD2FF', '#3C86E8', '#1B4FBF'],
        ['#E6D2A8', '#F7EED8', '#FFFFFF', '#FBF4E4', '#D8BE8A'],
      ];

  // Reuse a soft sprite rather than filtering the full canvas every frame.
  const ember = document.createElement('canvas');
  ember.width = ember.height = 96;
  const light = ember.getContext('2d')!;
  const glow = light.createRadialGradient(48, 48, 0, 48, 48, 48);
  glow.addColorStop(0, '#e6f0ff');
  glow.addColorStop(0.06, '#8fb8ff86');
  glow.addColorStop(0.27, '#2f6bff35');
  glow.addColorStop(1, '#1d4fd800');
  light.fillStyle = glow;
  light.fillRect(0, 0, 96, 96);

  return (ctx: CanvasRenderingContext2D, time: number, mx: number, my: number, hover: number) => {
    for (const node of nodes) {
      const { a, b, u } = node;
      const f = time * 0.51 - u * 11;
      const depth = Math.cos(u * 17 + time * 0.36);
      node.x = a.x + 53 * Math.sin(f) + mx * depth * 64;
      node.y = a.y + 30 * Math.cos(f - 0.8) + my * depth * 52;
      node.dx = b.x - a.x + 80 * Math.sin(f + 2);
      node.dy = b.y - a.y + 56 * Math.sin(f + 0.75);
      node.bx = 94 * Math.sin(18 * u + time * 0.46) + mx * 50;
      node.by = 76 * Math.sin(22 * u - time * 0.55) + my * 45;
      node.tx = 22 * Math.cos(29 * u - time * 0.58);
      node.ty = 33 * Math.sin(31 * u + time * 0.7);
    }
    ctx.save();
    ctx.globalCompositeOperation = paper ? 'source-over' : 'lighter';
    const inks = palette.map((colors) => {
      const g = ctx.createLinearGradient(0, 0, 1440, 0);
      colors.forEach((color, i) => g.addColorStop(i / 4, color));
      return g;
    });
    // Diffuse light near the crests without a full-resolution blur pass.
    for (const i of [40, 68, 102, 124]) {
      const p = nodes[i],
        r = i === 102 ? 345 : 245;
      const cx = p.x + p.dx * 0.35,
        cy = p.y + p.dy * 0.35;
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      glow.addColorStop(0, paper ? '#3d6fe81b' : '#2f6bff2b');
      glow.addColorStop(1, '#2f6bff00');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    ctx.fillStyle = paper ? '#1f4fc0' : '#9cc4ff';
    for (const p of sky) {
      ctx.globalAlpha = 0.09 + 0.23 * (1 + Math.sin(time * 0.9 + p.a));
      ctx.fillRect(p.x + Math.cos(p.a + time * 0.21) * 28, p.y + Math.sin(p.a + time * 0.36) * 14, p.r, p.r);
    }
    for (const thread of threads) {
      const { v, bow, bend, jitter, color, alpha, width } = thread;
      ctx.globalAlpha = Math.min(0.9, alpha * (paper ? 2.6 : 1.44));
      ctx.strokeStyle = inks[color];
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const p = nodes[i];
        x[i] = p.x + p.dx * v + p.bx * bow + p.tx * bend + jitter;
        y[i] = p.y + p.dy * v + p.by * bow + p.ty * bend + jitter * (1 - 2 * p.u);
        ctx.lineTo(x[i], y[i]);
      }
      ctx.stroke();
      if (color === 2 && !thread.fringe) {
        // A moving highlight follows the cloth; only light moves, never the camera.
        const head = (time * 0.134 + thread.v * 1.1) % 1;
        ctx.strokeStyle = paper ? '#1a46b0' : '#e6f0ff';
        ctx.lineWidth = 1.1;
        ctx.globalAlpha = 0.68;
        ctx.beginPath();
        for (let i = Math.max(0, Math.floor(steps * head) - 8); i <= steps * head; i++)
          ctx.lineTo(x[i], y[i]);
        ctx.stroke();
        if (!paper) {
          const i = Math.floor(steps * head),
            t = steps * head - i;
          const ax = x[i] + (x[i + 1] - x[i]) * t;
          const ay = y[i] + (y[i + 1] - y[i]) * t;
          ctx.globalAlpha = 0.78;
          ctx.drawImage(ember, ax - 35, ay - 35, 70, 70);
        }
      }
      ctx.fillStyle = paper ? '#16409e' : color === 0 ? '#4c86ff' : '#cfe4ff';
      for (const p of thread.dust) {
        const pos = ((p.start + time * thread.speed) % 1) * steps;
        const i = Math.floor(pos),
          t = pos - i;
        const cx = x[i] + (x[i + 1] - x[i]) * t;
        const cy = y[i] + (y[i + 1] - y[i]) * t + p.drift;
        if (!paper && hover > 0.02) {
          const dx = cx - 720 - 1440 * mx,
            dy = cy - 270 - 850 * my;
          const falloff = 1 - (dx * dx + dy * dy) / 20000;
          if (falloff > 0) {
            ctx.globalAlpha = hover * falloff * 0.76;
            const r = 12 * p.size;
            ctx.drawImage(ember, cx - r, cy - r, r * 2, r * 2);
          }
        }
        ctx.globalAlpha = (thread.fringe ? 0.34 : 0.58) * (0.5 + 0.5 * Math.sin(pos * 0.4 - time * 3)) + 0.08;
        ctx.fillRect(cx, cy, p.size, p.size);
      }
    }
    ctx.restore();
  };
}

export function TensorHeroCanvas({ paper = false }: { paper?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const elapsedTime = useRef(0);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const paint = makeSilk(paper);
    let frame = 0,
      last = 0,
      visible = true;
    let px = 0,
      py = 0,
      mx = 0,
      my = 0,
      hover = 0,
      targetHover = 0;
    let sx = 1,
      sy = 1,
      ox = 0,
      oy = 0;

    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sx, 0, 0, sy, ox, oy);
      paint(ctx, elapsedTime.current, mx, my, hover);
    };
    const tick = (now: number) => {
      const elapsed = Math.min(Math.max(0, now - last) / 1000, 0.06);
      last = now;
      elapsedTime.current += elapsed;
      const smooth = 1 - Math.exp(-elapsed * 4);
      mx += (px - mx) * smooth;
      my += (py - my) * smooth;
      hover += (targetHover - hover) * smooth;
      draw();
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      last = performance.now();
      if (motion.matches) {
        mx = my = hover = 0;
        draw();
      } else frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      if (motion.matches || e.pointerType === 'touch') return;
      const box = canvas.getBoundingClientRect();
      const dpr = canvas.width / box.width;
      px = ((e.clientX - box.left) * dpr - ox - 720 * sx) / (1440 * sx);
      py = Math.max(-0.6, Math.min(0.6, ((e.clientY - box.top) * dpr - oy - 270 * sy) / (850 * sy)));
      targetHover = 1;
    };
    const reset = () => {
      px = py = targetHover = 0;
    };
    const heading = canvas.parentElement?.querySelector('.act-hero__top-row');
    const resize = new ResizeObserver(() => {
      const { width, height, top } = canvas.getBoundingClientRect();
      // Keep the drawing between the live type and the hero's bottom padding.
      // Limit the backing store as well as the pixel ratio on large displays.
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(4_000_000 / (width * height)));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const start = heading ? heading.getBoundingClientRect().bottom - top : height * 0.25;
      const padBottom = Math.min(134, Math.max(92, height * 0.125));
      const end = height - padBottom - 17;
      sx = Math.max(canvas.width / 1440, Math.min(0.88 * dpr, canvas.height / 1350));
      sy = (Math.max(100, end - start) * dpr) / 575;
      ox = canvas.width / 2 - 720 * sx;
      oy = (start + end) * 0.5 * dpr - 270 * sy;
      draw();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    resize.observe(canvas);
    if (heading) resize.observe(heading);
    observer.observe(canvas);
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', reset);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', reset);
    };
  }, [paper]);
  return <canvas ref={ref} className="act-hero__canvas" data-visual="silk" aria-hidden="true" />;
}
