import React, { useEffect, useRef } from 'react';

// -------------------------------------------------------------
// CORE GENERATION (2D screen-space branching lightning)
// -------------------------------------------------------------
const generateBranchingSegments = (startX, startY, endX, endY, maxGenerations, maxOffset) => {
  const buildBranch = (pStart, pEnd, depth, offsetScale) => {
    if (depth > maxGenerations) return [];

    let points = [pStart, pEnd];
    let currentOffset = offsetScale;
    const displacementGens = 5;

    for (let i = 0; i < displacementGens; i++) {
      const nextPoints = [];
      for (let j = 0; j < points.length - 1; j++) {
        const p1 = points[j];
        const p2 = points[j + 1];
        const mid = {
          x: (p1.x + p2.x) * 0.5 + (Math.random() - 0.5) * currentOffset,
          y: (p1.y + p2.y) * 0.5 + (Math.random() - 0.5) * currentOffset * 0.45,
        };
        nextPoints.push(p1, mid);
      }
      nextPoints.push(points[points.length - 1]);
      points = nextPoints;
      currentOffset *= 0.5;
    }

    let branchSegments = [];
    for (let i = 0; i < points.length - 1; i++) {
      branchSegments.push({
        x1: points[i].x,
        y1: points[i].y,
        x2: points[i + 1].x,
        y2: points[i + 1].y,
        depth,
      });
    }

    if (depth < maxGenerations) {
      const numChildren = Math.floor(Math.random() * 3) + 2;
      for (let k = 0; k < numChildren; k++) {
        const t = 0.35 + Math.random() * 0.5;
        const randIndex = Math.floor(points.length * t);
        if (randIndex >= points.length - 1) continue;

        const spawn = points[randIndex];
        const nextPt = points[randIndex + 1];
        const dx = nextPt.x - spawn.x;
        const dy = nextPt.y - spawn.y;
        const baseAngle = Math.atan2(dy, dx);
        const angleSign = Math.random() < 0.5 ? -1 : 1;
        const branchAngle = baseAngle + angleSign * ((15 + Math.random() * 30) * (Math.PI / 180));

        const remDx = pEnd.x - spawn.x;
        const remDy = pEnd.y - spawn.y;
        const remainingLength = Math.hypot(remDx, remDy);
        const childLength = remainingLength * (0.55 + Math.random() * 0.25);

        const childEnd = {
          x: spawn.x + Math.cos(branchAngle) * childLength,
          y: spawn.y + Math.sin(branchAngle) * childLength,
        };

        const nextDepth = (Math.random() < 0.3 || depth === 0) ? depth + 1 : maxGenerations + 1;
        const childSegments = buildBranch(spawn, childEnd, nextDepth, offsetScale * 0.7);
        branchSegments = branchSegments.concat(childSegments);
      }
    }

    return branchSegments;
  };

  const allSegments = buildBranch(
    { x: startX, y: startY },
    { x: endX, y: endY },
    0,
    maxOffset
  );
  allSegments.sort((a, b) => a.y1 - b.y1);
  return allSegments;
};

const DRAW_TIME = 150;
const HOLD_TIME = 100;
const FADE_TIME = 350;
const FLICKER_TIME = 150;

/**
 * Lightweight 2D Canvas lightning & ambient flash effect.
 * Sleeps completely (0 rAF calls) between strikes and never allocates a WebGL context.
 */
const ThreeLightning = () => {
  const canvasRef = useRef(null);
  const flashRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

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

    let accentColor = '#d4967a';
    let isLightMode = false;

    const updateTheme = () => {
      const style = getComputedStyle(document.documentElement);
      const acc = style.getPropertyValue('--acc').trim();
      if (acc) accentColor = acc;
      isLightMode = document.documentElement.getAttribute('data-theme') === 'light';
    };
    updateTheme();

    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const bolts = [];
    let flashOpacity = 0;
    let rafId = null;
    let lastTime = 0;
    let spawnTimer = null;
    let doubleStrikeTimer = null;

    const createBolt = () => {
      if (bolts.length >= 2 || document.hidden) return;
      const isMobile = width < 768;
      const maxGen = isMobile ? 1 : 2;
      const startX = width * (0.1 + Math.random() * 0.8);
      const startY = -20;
      const endX = startX + (Math.random() - 0.5) * width * 0.55;
      const endY = height + 20;
      const segments = generateBranchingSegments(startX, startY, endX, endY, maxGen, width * 0.22);

      bolts.push({
        segments,
        phase: 'drawing',
        elapsed: 0,
        opacity: 1,
        drawCount: 0,
        hasPlayedAudio: false,
      });

      startLoop();
    };

    const tick = (now) => {
      if (document.hidden) {
        rafId = null;
        return;
      }

      const delta = lastTime ? Math.min(now - lastTime, 50) : 16.67;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      const intensityBoost = isLightMode ? 3.0 : 1.0;

      for (let i = bolts.length - 1; i >= 0; i--) {
        const bolt = bolts[i];
        bolt.elapsed += delta;

        if (bolt.phase === 'drawing') {
          const progress = Math.min(bolt.elapsed / DRAW_TIME, 1);
          bolt.drawCount = Math.floor(progress * bolt.segments.length);
          bolt.opacity = 1;
          if (progress >= 1) {
            bolt.phase = 'hold';
            bolt.elapsed = 0;
          }
        } else if (bolt.phase === 'hold') {
          bolt.drawCount = bolt.segments.length;
          bolt.opacity = 1;
          flashOpacity = Math.max(flashOpacity, 0.05 * intensityBoost);

          if (!bolt.hasPlayedAudio) {
            bolt.hasPlayedAudio = true;
            window.dispatchEvent(new CustomEvent('lightning-strike-audio'));
          }

          if (bolt.elapsed >= HOLD_TIME) {
            bolt.phase = 'fading';
            bolt.elapsed = 0;
          }
        } else if (bolt.phase === 'fading') {
          const progress = bolt.elapsed / FADE_TIME;
          let nextOpacity = 1 - progress;
          if (bolt.elapsed > FLICKER_TIME - 16 && bolt.elapsed < FLICKER_TIME + 16) {
            nextOpacity = 0.4;
          }
          if (nextOpacity <= 0) {
            bolts.splice(i, 1);
            continue;
          }
          bolt.opacity = nextOpacity;
        }

        // Draw bolt with layered glow passes (cheap and WebGL-free)
        const strokeColor = isLightMode ? '#5a1f00' : accentColor;
        const count = bolt.drawCount;
        if (count <= 0) continue;

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalCompositeOperation = isLightMode ? 'source-over' : 'lighter';

        // Pass 1: wide outer bloom
        ctx.strokeStyle = strokeColor;
        for (let d = 0; d <= 2; d++) {
          const dim = Math.pow(0.5, d);
          ctx.globalAlpha = bolt.opacity * dim * (isLightMode ? 0.18 : 0.25);
          ctx.lineWidth = Math.max(1.5, (7 - d * 2));
          ctx.beginPath();
          let hasSegment = false;
          for (let s = 0; s < count; s++) {
            const seg = bolt.segments[s];
            if (seg.depth !== d) continue;
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(seg.x2, seg.y2);
            hasSegment = true;
          }
          if (hasSegment) ctx.stroke();
        }

        // Pass 2: crisp inner core
        ctx.strokeStyle = isLightMode ? '#5a1f00' : '#fff4eb';
        for (let d = 0; d <= 2; d++) {
          const dim = Math.pow(0.55, d);
          ctx.globalAlpha = bolt.opacity * dim * (isLightMode ? 0.85 : 0.95);
          ctx.lineWidth = Math.max(0.75, 2.2 - d * 0.6);
          ctx.beginPath();
          let hasSegment = false;
          for (let s = 0; s < count; s++) {
            const seg = bolt.segments[s];
            if (seg.depth !== d) continue;
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(seg.x2, seg.y2);
            hasSegment = true;
          }
          if (hasSegment) ctx.stroke();
        }

        ctx.restore();
      }

      // Decay ambient flash
      if (flashRef.current) {
        if (flashOpacity > 0.001) {
          flashRef.current.style.opacity = flashOpacity.toFixed(3);
          flashOpacity *= 0.85;
        } else {
          flashOpacity = 0;
          flashRef.current.style.opacity = '0';
        }
      }

      if (bolts.length > 0 || flashOpacity > 0.001) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
        lastTime = 0;
      }
    };

    const startLoop = () => {
      if (rafId === null) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    const scheduleNext = () => {
      const delay = 5000 + Math.random() * 7000;
      spawnTimer = window.setTimeout(() => {
        if (!document.hidden) {
          createBolt();
          if (Math.random() < 0.15 && bolts.length <= 1) {
            doubleStrikeTimer = window.setTimeout(createBolt, 100 + Math.random() * 100);
          }
        }
        scheduleNext();
      }, delay);
    };

    spawnTimer = window.setTimeout(() => {
      createBolt();
      scheduleNext();
    }, 1000 + Math.random() * 2000);

    const handleVisibilityChange = () => {
      if (document.hidden && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && (bolts.length > 0 || flashOpacity > 0.001)) {
        startLoop();
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.clearTimeout(spawnTimer);
      window.clearTimeout(doubleStrikeTimer);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    >
      <div
        ref={flashRef}
        className="fixed inset-0 pointer-events-none transition-colors duration-300"
        style={{
          backgroundColor: 'var(--acc)',
          opacity: 0,
          zIndex: 1,
          mixBlendMode: 'screen',
        }}
      />
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full pointer-events-none"
        style={{ zIndex: 0 }}
      />
    </div>
  );
};

export default ThreeLightning;
