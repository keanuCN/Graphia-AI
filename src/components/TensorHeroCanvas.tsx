import { useEffect, useRef } from 'react';

interface OrbitNode {
  ring: number;
  baseAngle: number;
  speed: number;
  radiusMul: number;
  yJitter: number;
  importance: number;
}

// 18 semantic token anchors distributed across 2 tilted orbital planes
const NODES: OrbitNode[] = Array.from({ length: 18 }, (_, i) => {
  const ring = i % 2;
  const idxInRing = Math.floor(i / 2);
  const countInRing = 9;
  return {
    ring,
    baseAngle: (idxInRing / countInRing) * Math.PI * 2 + (ring ? 0.35 : 0),
    speed: ring === 0 ? 0.12 : -0.09,
    radiusMul: ring === 0 ? 1.0 : 0.66,
    yJitter: Math.sin(i * 1.9) * 0.18,
    importance: (i % 3 === 0 ? 1 : 0.55),
  };
});

// Curated semantic attention links between orbital token nodes
const LINKS: [number, number, number][] = [
  [0, 3, 0.95],
  [0, 7, 0.72],
  [2, 9, 0.88],
  [3, 12, 0.82],
  [4, 15, 0.76],
  [6, 1, 0.92],
  [6, 11, 0.68],
  [8, 14, 0.85],
  [10, 5, 0.78],
  [12, 17, 0.9],
  [14, 2, 0.7],
  [16, 8, 0.84],
];

function projectPoint(
  x: number,
  y: number,
  z: number,
  cx: number,
  cy: number,
  scale: number,
  fov = 4.6,
) {
  const depth = fov / (fov - z);
  return {
    x: cx + x * scale * depth,
    y: cy + y * scale * depth,
    z,
    depth,
  };
}

/**
 * Generative Attention Constellation & Flowing Latent Arcs Hero Canvas.
 * Replaces rigid wireframe polyhedra with smooth Transformer attention trajectories.
 */
export function TensorHeroCanvas({ paper = false }: { paper?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, hover: 0, tHover: 0 };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.tx = (e.clientX - rect.left) / rect.width;
      pointer.ty = (e.clientY - rect.top) / rect.height;
      pointer.tHover = 1;
    };

    const onPointerLeave = () => {
      pointer.tHover = 0;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const startTime = performance.now();

    const render = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const bw = Math.max(1, Math.round(rect.width * dpr));
        const bh = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== bw || canvas.height !== bh) {
          canvas.width = bw;
          canvas.height = bh;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const w = rect.width;
          const h = rect.height;
          const t = reducedMotion ? 0.8 : (now - startTime) * 0.001;

          pointer.x += (pointer.tx - pointer.x) * 0.06;
          pointer.y += (pointer.ty - pointer.y) * 0.06;
          pointer.hover += (pointer.tHover - pointer.hover) * 0.06;

          const scrollRatio = Math.min(1, window.scrollY / Math.max(1, h * 0.85));

          // Ground fill
          ctx.fillStyle = paper ? '#F3F0E8' : '#0D0E0D';
          ctx.fillRect(0, 0, w, h);

          // 1. Subtle micro-dot spatial field reacting softly to cursor
          const step = w < 640 ? 38 : 44;
          const px = pointer.x * w;
          const py = pointer.y * h;
          const influenceR = Math.min(w, h) * 0.3;

          for (let gx = step * 0.5; gx < w; gx += step) {
            for (let gy = step * 0.5; gy < h; gy += step) {
              const dist = Math.hypot(gx - px, gy - py);
              const near = pointer.hover > 0.02 && dist < influenceR ? 1 - dist / influenceR : 0;
              const alpha = (paper ? 0.1 : 0.07) + near * near * (paper ? 0.35 : 0.32) * pointer.hover;
              const r = 1 + near * 0.8 * pointer.hover;
              ctx.fillStyle =
                near > 0.4
                  ? `rgba(224, 90, 51, ${alpha.toFixed(3)})`
                  : paper
                    ? `rgba(20, 20, 19, ${alpha.toFixed(3)})`
                    : `rgba(244, 241, 234, ${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(gx, gy, r, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Center constellation coordinates
          const cx = w * 0.52 + (pointer.x - 0.5) * 22 * pointer.hover;
          const cy = h * 0.52 + (pointer.y - 0.5) * 16 * pointer.hover - scrollRatio * 20;
          const radius = Math.min(w, h) * (w < 640 ? 0.3 : 0.27) * (1 + scrollRatio * 0.12);

          // 2. Soft layered warm radial bloom
          const aura = ctx.createRadialGradient(cx, cy, radius * 0.04, cx, cy, radius * 1.45);
          if (paper) {
            aura.addColorStop(0, 'rgba(201, 68, 32, 0.14)');
            aura.addColorStop(0.45, 'rgba(154, 107, 14, 0.06)');
            aura.addColorStop(1, 'rgba(243, 240, 232, 0)');
          } else {
            aura.addColorStop(0, 'rgba(224, 90, 51, 0.24)');
            aura.addColorStop(0.38, 'rgba(232, 184, 75, 0.09)');
            aura.addColorStop(1, 'rgba(13, 14, 13, 0)');
          }
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(cx, cy, radius * 1.45, 0, Math.PI * 2);
          ctx.fill();

          // 3. Tilted concentric harmonic orbital rings
          const pointerTiltX = (pointer.y - 0.5) * 0.22 * pointer.hover;
          const pointerTiltY = (pointer.x - 0.5) * 0.26 * pointer.hover;

          const drawOrbitalRing = (
            rMul: number,
            tiltX: number,
            tiltZ: number,
            strokeColor: string,
            dashed = false,
          ) => {
            const segs = 96;
            ctx.save();
            ctx.beginPath();
            for (let i = 0; i <= segs; i++) {
              const a = (i / segs) * Math.PI * 2;
              const lx = Math.cos(a) * rMul;
              let ly = Math.sin(a) * rMul * Math.cos(tiltX);
              const lz = Math.sin(a) * rMul * Math.sin(tiltX);
              const rx = lx * Math.cos(tiltZ) - ly * Math.sin(tiltZ);
              ly = lx * Math.sin(tiltZ) + ly * Math.cos(tiltZ);
              const pt = projectPoint(rx, ly, lz, cx, cy, radius);
              if (i === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            }
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 1;
            if (dashed) ctx.setLineDash([3, 7]);
            ctx.stroke();
            ctx.restore();
          };

          drawOrbitalRing(
            1.18,
            1.15 + pointerTiltX * 0.4,
            -0.22 + pointerTiltY * 0.3,
            paper ? 'rgba(20, 20, 19, 0.12)' : 'rgba(244, 241, 234, 0.11)',
            true,
          );
          drawOrbitalRing(
            1.0,
            1.06 + pointerTiltX,
            0.18 + pointerTiltY,
            paper ? 'rgba(201, 68, 32, 0.22)' : 'rgba(232, 184, 75, 0.20)',
          );
          drawOrbitalRing(
            0.66,
            0.84 - pointerTiltX * 0.7,
            -0.44 + pointerTiltY * 0.6,
            paper ? 'rgba(154, 107, 14, 0.22)' : 'rgba(224, 90, 51, 0.24)',
          );

          // 4. Compute projected 3D positions for all 18 orbital token nodes
          const projected = NODES.map((node) => {
            const angle = node.baseAngle + t * node.speed;
            const tiltX = (node.ring === 0 ? 1.06 : 0.84) + pointerTiltX * (node.ring === 0 ? 1 : -0.7);
            const tiltZ = (node.ring === 0 ? 0.18 : -0.44) + pointerTiltY * (node.ring === 0 ? 1 : 0.6);

            const lx = Math.cos(angle) * node.radiusMul;
            let ly = Math.sin(angle) * node.radiusMul * Math.cos(tiltX) + node.yJitter * 0.12;
            const lz = Math.sin(angle) * node.radiusMul * Math.sin(tiltX);

            const rx = lx * Math.cos(tiltZ) - ly * Math.sin(tiltZ);
            ly = lx * Math.sin(tiltZ) + ly * Math.cos(tiltZ);

            return {
              ...projectPoint(rx, ly, lz, cx, cy, radius),
              node,
            };
          });

          // 5. Flowing curved Attention Arcs connecting semantic node pairs
          LINKS.forEach(([fromIdx, toIdx, weight], idx) => {
            const a = projected[fromIdx];
            const b = projected[toIdx];
            if (!a || !b) return;

            // Pull Bezier control point slightly toward/around the center core for sweeping arcs
            const midX = (a.x + b.x) * 0.5;
            const midY = (a.y + b.y) * 0.5;
            const archPull = 0.36 + (idx % 3) * 0.12;
            const ctrlX = midX + (cx - midX) * archPull;
            const ctrlY = midY + (cy - midY) * archPull - 14 * Math.sin(t * 0.7 + idx);

            const avgDepth = (a.z + b.z) * 0.5;
            const depthFade = Math.max(0.22, Math.min(1, (avgDepth + 1.1) / 2.0));
            const alpha = (0.18 + weight * 0.34) * depthFade;

            const arcGrad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
            if (paper) {
              arcGrad.addColorStop(0, `rgba(201, 68, 32, ${alpha.toFixed(3)})`);
              arcGrad.addColorStop(0.5, `rgba(154, 107, 14, ${(alpha * 1.15).toFixed(3)})`);
              arcGrad.addColorStop(1, `rgba(25, 135, 99, ${alpha.toFixed(3)})`);
            } else {
              arcGrad.addColorStop(0, `rgba(224, 90, 51, ${alpha.toFixed(3)})`);
              arcGrad.addColorStop(0.5, `rgba(232, 184, 75, ${(alpha * 1.2).toFixed(3)})`);
              arcGrad.addColorStop(1, `rgba(82, 196, 155, ${alpha.toFixed(3)})`);
            }

            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.quadraticCurveTo(ctrlX, ctrlY, b.x, b.y);
            ctx.strokeStyle = arcGrad;
            ctx.lineWidth = 0.7 + weight * 0.9 * depthFade;
            ctx.stroke();

            // Traveling attention pulse along quadratic Bezier
            if (!reducedMotion) {
              const u = (t * (0.28 + (idx % 4) * 0.06) + idx * 0.23) % 1;
              const inv = 1 - u;
              const pxPulse = inv * inv * a.x + 2 * inv * u * ctrlX + u * u * b.x;
              const pyPulse = inv * inv * a.y + 2 * inv * u * ctrlY + u * u * b.y;

              ctx.fillStyle = idx % 2 === 0 ? '#E8B84B' : '#E05A33';
              ctx.beginPath();
              ctx.arc(pxPulse, pyPulse, 1.8 * depthFade + 0.6, 0, Math.PI * 2);
              ctx.fill();
            }
          });

          // 6. Depth-sorted orbital semantic nodes
          const sortedNodes = [...projected].sort((u, v) => u.z - v.z);
          sortedNodes.forEach(({ x, y, z, node }) => {
            const depthNorm = Math.max(0.25, Math.min(1, (z + 1.1) / 2.0));
            const r = (1.8 + node.importance * 1.8) * depthNorm;

            if (node.importance > 0.8) {
              ctx.beginPath();
              ctx.arc(x, y, r + 3.2, 0, Math.PI * 2);
              ctx.strokeStyle =
                node.ring === 0
                  ? `rgba(232, 184, 75, ${(0.45 * depthNorm).toFixed(3)})`
                  : `rgba(224, 90, 51, ${(0.45 * depthNorm).toFixed(3)})`;
              ctx.lineWidth = 1;
              ctx.stroke();
            }

            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fillStyle =
              node.ring === 0
                ? paper
                  ? `rgba(20, 20, 19, ${(0.85 * depthNorm).toFixed(3)})`
                  : `rgba(244, 241, 234, ${(0.9 * depthNorm).toFixed(3)})`
                : `rgba(224, 90, 51, ${(0.9 * depthNorm).toFixed(3)})`;
            ctx.fill();
          });

          // 7. Delicate focal core halo (smooth circular pivot, zero boxy wireframe)
          const coreR = Math.max(6, radius * 0.048);
          ctx.beginPath();
          ctx.arc(cx, cy, coreR * 2.2, 0, Math.PI * 2);
          ctx.strokeStyle = paper ? 'rgba(201, 68, 32, 0.35)' : 'rgba(232, 184, 75, 0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
          ctx.fillStyle = '#E05A33';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(cx, cy, coreR * 0.38, 0, Math.PI * 2);
          ctx.fillStyle = paper ? '#F3F0E8' : '#F4F1EA';
          ctx.fill();
        }
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [paper]);

  return <canvas ref={canvasRef} className="act-hero__canvas" aria-hidden="true" />;
}
