import { useEffect, useRef } from 'react';

type Vec3 = [number, number, number];

// Outer unit cube vertices (Tensor Space Bounds)
const CUBE_VERTS: Vec3[] = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1],
];

const CUBE_EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

// Inner dual octahedron vertices (Attention Pivot Core)
const OCT_VERTS: Vec3[] = [
  [0, -1, 0],
  [1, 0, 0],
  [0, 0, 1],
  [-1, 0, 0],
  [0, 0, -1],
  [0, 1, 0],
];

const OCT_EDGES: [number, number][] = [
  [0, 1], [0, 2], [0, 3], [0, 4],
  [5, 1], [5, 2], [5, 3], [5, 4],
  [1, 2], [2, 3], [3, 4], [4, 1],
];

function rotate3D(v: Vec3, ax: number, ay: number, az: number): Vec3 {
  let [x, y, z] = v;
  // X rotation
  const cy = Math.cos(ax);
  const sy = Math.sin(ax);
  [y, z] = [y * cy - z * sy, y * sy + z * cy];
  // Y rotation
  const cx = Math.cos(ay);
  const sx = Math.sin(ay);
  [x, z] = [x * cx + z * sx, -x * sx + z * cx];
  // Z rotation
  const cz = Math.cos(az);
  const sz = Math.sin(az);
  [x, y] = [x * cz - y * sz, x * sz + y * cz];
  return [x, y, z];
}

function project(v: Vec3, cx: number, cy: number, scale: number, fov = 4.2) {
  const depth = fov / (fov - v[2]);
  return {
    x: cx + v[0] * scale * depth,
    y: cy + v[1] * scale * depth,
    z: v[2],
    depth,
  };
}

/**
 * Interactive 3D Dual-Nested Tensor Lattice & Azimuth Reticle Hero Canvas.
 * Warm Carbon (#0D0E0D) + Signal Vermilion (#E05A33) + Warm Brass (#E8B84B).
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
          const t = reducedMotion ? 0.6 : (now - startTime) * 0.001;

          pointer.x += (pointer.tx - pointer.x) * 0.07;
          pointer.y += (pointer.ty - pointer.y) * 0.07;
          pointer.hover += (pointer.tHover - pointer.hover) * 0.07;

          const scrollRatio = Math.min(1, window.scrollY / Math.max(1, h * 0.85));

          // Ground surface
          ctx.fillStyle = paper ? '#F3F0E8' : '#0D0E0D';
          ctx.fillRect(0, 0, w, h);

          // 1. Engineering '+' crosshair field (interactive warm brass highlight near pointer)
          const step = w < 640 ? 40 : 48;
          const px = pointer.x * w;
          const py = pointer.y * h;
          const radius = Math.min(w, h) * 0.34;

          ctx.lineWidth = 1;
          for (let gx = step * 0.5; gx < w; gx += step) {
            for (let gy = step * 0.5; gy < h; gy += step) {
              const dist = Math.hypot(gx - px, gy - py);
              const near = pointer.hover > 0.02 && dist < radius ? 1 - dist / radius : 0;
              const arm = 2.4 + near * 2.2 * pointer.hover;
              const alpha = (paper ? 0.10 : 0.08) + near * (paper ? 0.42 : 0.38) * pointer.hover;

              ctx.strokeStyle = near > 0.35
                ? `rgba(224, 90, 51, ${alpha.toFixed(3)})`
                : paper
                  ? `rgba(20, 20, 19, ${alpha.toFixed(3)})`
                  : `rgba(232, 184, 75, ${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(gx - arm, gy);
              ctx.lineTo(gx + arm, gy);
              ctx.moveTo(gx, gy - arm);
              ctx.lineTo(gx, gy + arm);
              ctx.stroke();
            }
          }

          // Center geometry coordinates
          const cx = w * 0.5 + (pointer.x - 0.5) * 18 * pointer.hover;
          const cy = h * 0.5 + (pointer.y - 0.5) * 14 * pointer.hover - scrollRatio * 20;
          const baseScale = Math.min(w, h) * (w < 640 ? 0.19 : 0.175) * (1 + scrollRatio * 0.14);

          // 2. Subtle warm vermilion & brass atmospheric glow
          const aura = ctx.createRadialGradient(cx, cy, baseScale * 0.1, cx, cy, baseScale * 2.2);
          if (paper) {
            aura.addColorStop(0, 'rgba(201, 68, 32, 0.11)');
            aura.addColorStop(0.5, 'rgba(154, 107, 14, 0.05)');
            aura.addColorStop(1, 'rgba(243, 240, 232, 0)');
          } else {
            aura.addColorStop(0, 'rgba(224, 90, 51, 0.20)');
            aura.addColorStop(0.45, 'rgba(232, 184, 75, 0.07)');
            aura.addColorStop(1, 'rgba(13, 14, 13, 0)');
          }
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(cx, cy, baseScale * 2.2, 0, Math.PI * 2);
          ctx.fill();

          // 3. Outer precision azimuth dial & degree ticks (RoPE / Coordinate Space reference)
          const dialR = baseScale * 1.62;
          ctx.save();
          ctx.strokeStyle = paper ? 'rgba(20, 20, 19, 0.14)' : 'rgba(244, 241, 234, 0.12)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx, cy, dialR, 0, Math.PI * 2);
          ctx.stroke();

          const ticks = 48;
          for (let i = 0; i < ticks; i++) {
            const a = (i / ticks) * Math.PI * 2 + (reducedMotion ? 0 : t * 0.04);
            const major = i % 12 === 0;
            const inner = dialR - (major ? 10 : 4);
            ctx.strokeStyle = major
              ? paper
                ? 'rgba(201, 68, 32, 0.65)'
                : 'rgba(232, 184, 75, 0.65)'
              : paper
                ? 'rgba(20, 20, 19, 0.18)'
                : 'rgba(244, 241, 234, 0.16)';
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
            ctx.lineTo(cx + Math.cos(a) * dialR, cy + Math.sin(a) * dialR);
            ctx.stroke();
          }

          // Tilted elliptical orbit plane
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(-0.34 + (pointer.x - 0.5) * 0.18 * pointer.hover);
          ctx.scale(1, 0.36);
          ctx.strokeStyle = paper ? 'rgba(154, 107, 14, 0.34)' : 'rgba(232, 184, 75, 0.28)';
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, dialR * 1.08, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
          ctx.restore();

          // 4. 3D Outer Tensor Hypercube Wireframe
          const tiltX = 0.42 + (pointer.y - 0.5) * 0.5 * pointer.hover + t * 0.18;
          const tiltY = 0.58 + (pointer.x - 0.5) * 0.6 * pointer.hover + t * 0.27;
          const tiltZ = Math.sin(t * 0.25) * 0.16;

          const projectedCube = CUBE_VERTS.map((v) =>
            project(rotate3D(v, tiltX, tiltY, tiltZ), cx, cy, baseScale * 0.88),
          );

          ctx.lineWidth = 1;
          CUBE_EDGES.forEach(([a, b]) => {
            const pA = projectedCube[a];
            const pB = projectedCube[b];
            const avgZ = (pA.z + pB.z) * 0.5;
            const alpha = 0.14 + Math.max(0, (avgZ + 1.4) / 2.8) * 0.28;
            ctx.strokeStyle = paper
              ? `rgba(20, 20, 19, ${alpha.toFixed(3)})`
              : `rgba(244, 241, 234, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(pA.x, pA.y);
            ctx.lineTo(pB.x, pB.y);
            ctx.stroke();
          });

          // Cube corner nodes
          projectedCube.forEach((p) => {
            ctx.fillStyle = paper ? '#141413' : '#F4F1EA';
            ctx.fillRect(p.x - 1.8, p.y - 1.8, 3.6, 3.6);
          });

          // 5. Inner Dual Octahedron (Attention Pivot Core, counter-rotating)
          const octScale = baseScale * 0.96;
          const projectedOct = OCT_VERTS.map((v) =>
            project(rotate3D(v, -tiltX * 0.85, -tiltY * 1.15, tiltZ * 1.2), cx, cy, octScale),
          );

          // Inner subtle translucent faces
          const octFaces = [
            [0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1],
            [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1],
          ];
          octFaces.forEach(([i0, i1, i2], idx) => {
            const a = projectedOct[i0];
            const b = projectedOct[i1];
            const c = projectedOct[i2];
            const zAvg = (a.z + b.z + c.z) / 3;
            if (zAvg > -0.25) {
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.lineTo(c.x, c.y);
              ctx.closePath();
              ctx.fillStyle =
                idx % 2 === 0
                  ? paper
                    ? 'rgba(201, 68, 32, 0.10)'
                    : 'rgba(224, 90, 51, 0.14)'
                  : paper
                    ? 'rgba(154, 107, 14, 0.08)'
                    : 'rgba(232, 184, 75, 0.09)';
              ctx.fill();
            }
          });

          OCT_EDGES.forEach(([a, b], idx) => {
            const pA = projectedOct[a];
            const pB = projectedOct[b];
            const front = (pA.z + pB.z) * 0.5 > 0;
            ctx.strokeStyle = front
              ? idx < 8
                ? '#E05A33'
                : '#E8B84B'
              : paper
                ? 'rgba(201, 68, 32, 0.35)'
                : 'rgba(224, 90, 51, 0.38)';
            ctx.lineWidth = front ? 1.6 : 1;
            ctx.beginPath();
            ctx.moveTo(pA.x, pA.y);
            ctx.lineTo(pB.x, pB.y);
            ctx.stroke();

            // Animated tensor signal pulse along selected edges
            if (!reducedMotion && idx % 3 === 0) {
              const frac = (t * 0.48 + idx * 0.19) % 1;
              const sx = pA.x + (pB.x - pA.x) * frac;
              const sy = pA.y + (pB.y - pA.y) * frac;
              ctx.fillStyle = paper ? '#141413' : '#F4F1EA';
              ctx.fillRect(sx - 2, sy - 2, 4, 4);
            }
          });

          // Core center pivot square
          ctx.fillStyle = '#E05A33';
          ctx.fillRect(cx - 4, cy - 4, 8, 8);
          ctx.fillStyle = paper ? '#F3F0E8' : '#0D0E0D';
          ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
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
