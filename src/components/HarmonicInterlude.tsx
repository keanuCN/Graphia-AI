import { useEffect, useRef } from 'react';

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

/**
 * Harmonic Phase-Interference Interlude:
 * Five phase-shifted frequency waves (evoking RoPE frequencies & attention superposition)
 * converging through a central pivot reticle as the reader scrolls into the full catalog.
 */
export function HarmonicInterlude({ paper = false, lang = 'zh' }: { paper?: boolean; lang?: 'zh' | 'en' }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const startClock = performance.now();
    let rafId = 0;

    const renderFrame = () => {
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
          const cx = w * 0.5;
          const cy = h * 0.5;

          const viewH = window.innerHeight || 900;
          const p = reducedMotion ? 0.55 : clamp01((viewH - rect.top) / (viewH + rect.height));
          const t = reducedMotion ? 0 : (performance.now() - startClock) * 0.001;

          const bgColor = paper ? '#F2F4F9' : '#0A0E17';
          const fgRgb = paper ? '16, 20, 28' : '242, 245, 252';

          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, w, h);

          // Center horizontal baseline ruler + tick marks
          const padX = Math.min(36, Math.max(16, w * 0.025));
          ctx.strokeStyle = `rgba(${fgRgb}, 0.14)`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(padX, Math.round(cy) + 0.5);
          ctx.lineTo(w - padX, Math.round(cy) + 0.5);
          ctx.stroke();

          // Vertical sampling ticks along the baseline
          const tickCount = Math.min(48, Math.max(20, Math.floor((w - padX * 2) / 32)));
          for (let i = 0; i <= tickCount; i++) {
            const x = padX + ((w - padX * 2) * i) / tickCount;
            const tall = i % 4 === 0 ? 7 : 3;
            ctx.strokeStyle = `rgba(${fgRgb}, ${i % 4 === 0 ? '0.24' : '0.10'})`;
            ctx.beginPath();
            ctx.moveTo(Math.round(x) + 0.5, cy - tall);
            ctx.lineTo(Math.round(x) + 0.5, cy + tall);
            ctx.stroke();
          }

          // 5 Harmonic Attention/RoPE waves enveloped by Gaussian focus window
          const waves = [
            { freq: 1.6, amp: 0.28, speed: 0.6, color: `rgba(${fgRgb}, 0.16)`, lw: 1 },
            { freq: 2.8, amp: 0.24, speed: -0.75, color: `rgba(${fgRgb}, 0.26)`, lw: 1 },
            { freq: 4.1, amp: 0.20, speed: 0.9, color: paper ? 'rgba(138, 106, 31, 0.45)' : 'rgba(230, 210, 168, 0.42)', lw: 1.1 },
            { freq: 5.5, amp: 0.15, speed: -1.1, color: `rgba(${fgRgb}, 0.48)`, lw: 1.1 },
            { freq: 2.2, amp: 0.31, speed: 0.45, color: paper ? 'rgba(36, 86, 201, 0.85)' : 'rgba(61, 111, 232, 0.88)', lw: 1.5 },
          ];

          const phaseShift = (p - 0.5) * 4.5;
          const samples = 140;

          waves.forEach((wave, wi) => {
            ctx.beginPath();
            for (let i = 0; i <= samples; i++) {
              const u = i / samples; // 0..1
              const x = padX + (w - padX * 2) * u;
              const norm = (u - 0.5) * 2; // -1..1
              const envelope = Math.exp(-norm * norm * 4.2);
              const y =
                cy +
                Math.sin(norm * Math.PI * wave.freq + t * wave.speed + phaseShift + wi * 0.7) *
                  (h * wave.amp) *
                  envelope;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = wave.color;
            ctx.lineWidth = wave.lw;
            ctx.stroke();
          });

          // Central Pivot Aperture Emblem (Diamond + Axis Box)
          const box = 28;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.fillStyle = bgColor;
          ctx.fillRect(-box, -box, box * 2, box * 2);

          ctx.strokeStyle = `rgba(${fgRgb}, 0.42)`;
          ctx.lineWidth = 1;
          ctx.strokeRect(-box, -box, box * 2, box * 2);

          ctx.rotate(Math.PI / 4 + (p - 0.5) * 0.4);
          ctx.strokeStyle = '#3D6FE8';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(-14, -14, 28, 28);

          ctx.fillStyle = '#E6D2A8';
          ctx.fillRect(-3, -3, 6, 6);
          ctx.restore();
        }
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [paper]);

  return (
    <section
      className="act-harmonic"
      id="act-harmonic"
      aria-label={lang === 'en' ? 'Harmonic phase interlude' : '频率与谐波分隔带'}
    >
      <div className="act-harmonic__pin">
        <canvas ref={canvasRef} className="act-harmonic__canvas" aria-hidden="true" />
      </div>
    </section>
  );
}
