import React, { useEffect, useRef } from 'react';

/**
 * ErrorScene3D
 * The status code (e.g. "404") rendered as an extruded cloud of 3D particles.
 *  · tilts toward the cursor and scatters particles near it
 *  · click to shatter — it reassembles itself
 *  · periodic "signal lost" glitch slices
 */

const TAU = Math.PI * 2;
const CAM = 5;

function readCssRgb(varName, fallback) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  if (!raw) return fallback;
  if (raw.startsWith('#')) {
    const hex = raw.slice(1);
    const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
    const num = parseInt(full, 16);
    if (!Number.isNaN(num)) return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }
  const m = raw.match(/\d+/g);
  return m && m.length >= 3 ? [Number(m[0]), Number(m[1]), Number(m[2])] : fallback;
}
const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;

/** Rasterise the text off-screen and turn lit pixels into extruded 3D points. */
function sampleText(text) {
  const W = 640;
  const H = 260;
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const c = off.getContext('2d', { willReadFrequently: true });
  const family = getComputedStyle(document.body).fontFamily || 'sans-serif';
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `800 220px ${family}`;
  c.fillText(text, W / 2, H / 2 + 8);
  const data = c.getImageData(0, 0, W, H).data;

  const raw = [];
  const step = 4;
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      if (data[(y * W + x) * 4 + 3] > 128) raw.push([x, y]);
    }
  }
  const MAX = 2600;
  const stride = Math.max(1, raw.length / MAX);
  const pts = [];
  for (let i = 0; i < raw.length && pts.length < MAX; i += stride) {
    const [x, y] = raw[Math.floor(i)];
    pts.push([(x - W / 2) / 150, -(y - H / 2) / 150, (Math.random() - 0.5) * 0.32]);
  }
  return pts;
}

export default function ErrorScene3D({ code = '404' }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !wrap) return undefined;
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    let pal;
    const syncPal = () => {
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      pal = {
        acc: readCssRgb('--acc', light ? [61, 109, 126] : [212, 150, 122]),
        acc2: readCssRgb('--acc2', light ? [176, 120, 100] : [227, 180, 150]),
        pt: readCssRgb('--pt', light ? [110, 158, 176] : [184, 204, 216]),
        isLight: light,
      };
    };
    syncPal();
    const themeObs = new MutationObserver(syncPal);
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    let width = 0;
    let height = 0;
    let unit = 1;
    const resize = () => {
      const r = wrap.getBoundingClientRect();
      width = r.width;
      height = r.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      unit = Math.min(width / 4.6, height / 1.55);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const st = { px: 0, py: 0, cx: -9999, cy: -9999, hover: false, rotX: 0, rotY: 0, shock: -1, sx: 0, sy: 0 };
    let P = [];
    let cancelled = false;

    const build = () => {
      if (cancelled) return;
      P = sampleText(String(code)).map(([x, y, z]) => {
        const a = Math.random() * TAU;
        const d = 1.5 + Math.random() * 2;
        return {
          x: reduced ? x : Math.cos(a) * d, y: reduced ? y : Math.sin(a) * d * 0.6, z: reduced ? z : (Math.random() - 0.5) * 2,
          vx: 0, vy: 0, vz: 0,
          tx: x, ty: y, tz: z,
          k: 0.03 + Math.random() * 0.03,
          tw: Math.random() * TAU,
          hue: Math.random(),
        };
      });
    };
    // wait for web fonts so the digits match the site typography
    (document.fonts?.ready ?? Promise.resolve()).then(build);

    let glitchUntil = 0;
    let nextGlitch = performance.now() + 1800;
    let gY = 0;
    let gH = 0;
    let gShift = 0;

    let raf = 0;
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const step = dt * 60;
      const t = now / 1000;
      const cx = width / 2;
      const cy = height / 2;

      // rotation: idle sway + pointer tilt
      const tY = (reduced ? 0 : Math.sin(t * 0.55) * 0.28) + (st.hover ? st.px * 0.55 : 0);
      const tX = (reduced ? 0 : Math.sin(t * 0.4) * 0.08) + (st.hover ? -st.py * 0.35 : 0);
      st.rotY += (tY - st.rotY) * Math.min(1, dt * 4);
      st.rotX += (tX - st.rotX) * Math.min(1, dt * 4);
      const sX = Math.sin(st.rotX), cX = Math.cos(st.rotX);
      const sY = Math.sin(st.rotY), cY = Math.cos(st.rotY);

      if (!reduced && now > nextGlitch) {
        glitchUntil = now + 140 + Math.random() * 120;
        nextGlitch = now + 1800 + Math.random() * 2600;
        gY = (Math.random() - 0.5) * 1.3;
        gH = 0.08 + Math.random() * 0.22;
        gShift = (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.3);
      }
      const glitching = now < glitchUntil;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = pal.isLight ? 'source-over' : 'lighter';

      const repelR = Math.min(90, unit * 0.9);
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        if (!reduced) {
          p.vx += (p.tx - p.x) * p.k * step;
          p.vy += (p.ty - p.y) * p.k * step;
          p.vz += (p.tz - p.z) * p.k * step;
          const damp = Math.pow(0.86, step);
          p.vx *= damp; p.vy *= damp; p.vz *= damp;
          p.x += p.vx * step; p.y += p.vy * step; p.z += p.vz * step;
        }

        let x = p.x;
        const inSlice = glitching && Math.abs(p.ty - gY) < gH;
        if (inSlice) x += gShift;

        const x1 = x * cY + p.z * sY;
        const z1 = -x * sY + p.z * cY;
        const wy = p.y * cX - z1 * sX;
        const wz = p.y * sX + z1 * cX;
        if (CAM - wz < 0.5) continue;
        const sc = (unit * CAM) / (CAM - wz);
        const sx = cx + x1 * sc;
        const sy = cy - wy * sc;

        if (st.hover) {
          const dx = sx - st.cx;
          const dy = sy - st.cy;
          const d = Math.hypot(dx, dy);
          if (d < repelR && d > 0.5) {
            const f = (1 - d / repelR) ** 2 * 0.045 * step;
            p.vx += (dx / d) * f;
            p.vy -= (dy / d) * f;
            p.vz += f * 0.8;
          }
        }

        const depth = Math.max(0, Math.min(1, (wz + 0.6) / 1.2));
        const speed = Math.min(1, Math.hypot(p.vx, p.vy, p.vz) * 14);
        const base = inSlice ? pal.pt : p.hue < 0.72 ? pal.acc : pal.acc2;
        const tw = reduced ? 1 : 0.75 + 0.25 * Math.sin(t * 3 + p.tw);
        const alpha = (0.5 + depth * 0.5 + speed * 0.3) * tw;
        const r = Math.min(5, Math.max(0.3, (1.1 + depth * 1.1 + speed * 1.4) * (sc / unit)));
        ctx.fillStyle = rgba(speed > 0.4 ? pal.acc2 : base, alpha);
        ctx.fillRect(sx - r / 2, sy - r / 2, r, r);
      }

      if (st.shock >= 0) {
        const k = (now - st.shock) / 700;
        if (k >= 1) st.shock = -1;
        else {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = rgba(pal.acc, (1 - k) * 0.6);
          ctx.lineWidth = 1.5 * (1 - k) + 0.3;
          ctx.beginPath();
          ctx.arc(st.sx, st.sy, 8 + (1 - (1 - k) ** 3) * 220, 0, TAU);
          ctx.stroke();
        }
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const toLocal = (e) => {
      const r = wrap.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top, r];
    };
    const onMove = (e) => {
      const [x, y, r] = toLocal(e);
      st.cx = x;
      st.cy = y;
      st.px = (x / r.width - 0.5) * 2;
      st.py = (y / r.height - 0.5) * 2;
      st.hover = true;
    };
    const onLeave = () => {
      st.hover = false;
      st.cx = st.cy = -9999;
    };
    const onClick = (e) => {
      const [x, y] = toLocal(e);
      st.shock = performance.now();
      st.sx = x;
      st.sy = y;
      if (reduced) return;
      for (const p of P) {
        const a = Math.random() * TAU;
        const b = Math.random() * 2 - 1;
        const f = 0.1 + Math.random() * 0.16;
        const s = Math.sqrt(1 - b * b);
        p.vx += Math.cos(a) * s * f;
        p.vy += b * f;
        p.vz += Math.sin(a) * s * f;
      }
    };
    wrap.addEventListener('pointermove', onMove);
    wrap.addEventListener('pointerleave', onLeave);
    wrap.addEventListener('click', onClick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      themeObs.disconnect();
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerleave', onLeave);
      wrap.removeEventListener('click', onClick);
    };
  }, [code]);

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={`Error ${code}. Interactive particle animation — click to shatter.`}
      className="relative h-[220px] w-full max-w-3xl cursor-crosshair select-none sm:h-[300px]"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
