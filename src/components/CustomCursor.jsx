import { useEffect, useRef, useState } from 'react';

const COLORS = ['#fce8e0', '#e8b4a0', '#c9758a', '#b05060', '#d4906e'];

/** Rose gold sparkle burst trail rendered on a single pooled canvas (zero DOM churn). */
export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const canvasRef = useRef(null);
  const lastBurstRef = useRef(0);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const apply = () => {
      const ok = mq.matches;
      setEnabled(ok);
      document.documentElement.classList.toggle('custom-cursor-on', ok);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => {
      mq.removeEventListener('change', apply);
      document.documentElement.classList.remove('custom-cursor-on');
    };
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const sparks = [];
    let rafId = null;
    const LIFETIME = 700;

    const render = (now) => {
      ctx.clearRect(0, 0, width, height);

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        const elapsed = now - s.born;
        if (elapsed >= LIFETIME) {
          sparks.splice(i, 1);
          continue;
        }
        const progress = elapsed / LIFETIME;
        // Ease-out curve matching CSS sparkle-out
        const ease = 1 - Math.pow(1 - progress, 2);
        const x = s.x + s.tx * ease;
        const y = s.y + s.ty * ease;
        const radius = s.radius * (1 - progress);
        const alpha = 1 - progress;

        ctx.globalAlpha = alpha * 0.35;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(x, y, radius * 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;

      if (sparks.length > 0) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = null;
      }
    };

    const onMouseMove = (e) => {
      const now = performance.now();
      if (now - lastBurstRef.current < 55) return;
      lastBurstRef.current = now;

      for (let i = 0; i < 4; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 48 + 22;
        sparks.push({
          x: e.clientX,
          y: e.clientY,
          tx: Math.cos(angle) * dist,
          ty: Math.sin(angle) * dist,
          radius: (Math.random() * 10 + 6) * 0.5,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          born: now,
        });
      }

      if (rafId === null) {
        rafId = requestAnimationFrame(render);
      }
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('resize', resize, { passive: true });

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', resize);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-[10001]"
      aria-hidden="true"
    />
  );
}
