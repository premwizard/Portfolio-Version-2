import React, { useRef, useEffect, useState } from 'react';
import { motion } from 'framer-motion';

// Create a small offscreen glow sprite once per theme to avoid calling createRadialGradient per particle per frame
const createGlowSprite = (rgbString) => {
  const size = 32;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const sCtx = sprite.getContext('2d');
  if (sCtx) {
    const half = size / 2;
    const grad = sCtx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, `rgba(${rgbString}, 1)`);
    grad.addColorStop(1, `rgba(${rgbString}, 0)`);
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, size, size);
  }
  return sprite;
};

// --- AI PARTICLE NETWORK ---
const ParticleNetwork = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let animationFrameId = null;
    let isVisible = true;

    let isLightMode = document.documentElement.getAttribute('data-theme') === 'light';
    let bloomSprite = createGlowSprite(isLightMode ? '217, 119, 6' : '255, 160, 100');

    const themeObserver = new MutationObserver(() => {
      const nextLight = document.documentElement.getAttribute('data-theme') === 'light';
      if (nextLight !== isLightMode) {
        isLightMode = nextLight;
        bloomSprite = createGlowSprite(isLightMode ? '217, 119, 6' : '255, 160, 100');
      }
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    let width = 0;
    let height = 0;
    let dpr = 1;

    const setSize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.offsetWidth || 500;
      height = canvas.offsetHeight || 500;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    setSize();

    const numParticles = 60;
    const connectionDistance = 155;
    const connectionDistSq = connectionDistance * connectionDistance;
    const mouseConnectionDistance = 210;
    const mouseDistSq = mouseConnectionDistance * mouseConnectionDistance;

    const particles = Array.from({ length: numParticles }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      radius: Math.random() * 2 + 0.8,
      baseAlpha: Math.random() * 0.5 + 0.3,
    }));

    const numMicro = 28;
    const microParticles = Array.from({ length: numMicro }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.12,
      vy: -Math.random() * 0.4 - 0.1,
      radius: Math.random() * 1.2 + 0.4,
      alpha: Math.random() * 0.7 + 0.3,
    }));

    const mouse = { x: -1000, y: -1000 };
    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const handleMouseLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
    };
    canvas.addEventListener('mousemove', handleMouseMove, { passive: true });
    canvas.addEventListener('mouseleave', handleMouseLeave, { passive: true });

    let time = 0;

    const draw = () => {
      if (!isVisible || document.hidden) {
        animationFrameId = null;
        return;
      }

      time += 0.01;
      ctx.clearRect(0, 0, width, height);

      const cLines = isLightMode ? '217, 119, 6' : '255, 160, 100';
      const cMouse = isLightMode ? '234, 88, 12' : '255, 180, 120';
      const cCore = isLightMode ? '194, 65, 12' : '255, 230, 200';
      const cMicro = isLightMode ? '217, 119, 6' : '255, 210, 150';
      const opMult = isLightMode ? 1.5 : 1;

      ctx.lineWidth = isLightMode ? 1.2 : 0.8;

      for (let i = 0; i < numParticles; i++) {
        const p = particles[i];

        for (let j = i + 1; j < numParticles; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < connectionDistSq) {
            const dist = Math.sqrt(distSq);
            const baseOp = (0.25 - (dist / connectionDistance) * 0.25) * opMult;
            const pulse = (Math.sin(time * 2 + p.x * 0.01) + 1) * 0.1 * opMult;

            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(${cLines}, ${baseOp + pulse})`;
            ctx.stroke();
          }
        }

        const dxMouse = p.x - mouse.x;
        const dyMouse = p.y - mouse.y;
        const mDistSq = dxMouse * dxMouse + dyMouse * dyMouse;

        if (mDistSq < mouseDistSq) {
          const distMouse = Math.sqrt(mDistSq);
          p.x += dxMouse * 0.002;
          p.y += dyMouse * 0.002;

          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          const opacity = (0.4 - (distMouse / mouseConnectionDistance) * 0.4) * opMult;
          ctx.strokeStyle = `rgba(${cMouse}, ${opacity})`;
          ctx.lineWidth = isLightMode ? 1.8 : 1.2;
          ctx.stroke();
          ctx.lineWidth = isLightMode ? 1.2 : 0.8;
        }
      }

      for (let i = 0; i < numParticles; i++) {
        const p = particles[i];
        p.x += p.vx + Math.sin(time + p.y * 0.01) * 0.2;
        p.y += p.vy + Math.cos(time + p.x * 0.01) * 0.2;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        const bloomRadius = p.radius * 3;
        ctx.globalAlpha = Math.min(1, p.baseAlpha * opMult);
        ctx.drawImage(
          bloomSprite,
          p.x - bloomRadius,
          p.y - bloomRadius,
          bloomRadius * 2,
          bloomRadius * 2
        );

        ctx.globalAlpha = 1;
        ctx.beginPath();
        const coreRadius = isLightMode ? p.radius * 0.9 : p.radius * 0.6;
        ctx.arc(p.x, p.y, coreRadius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${cCore}, ${Math.min(1, p.baseAlpha + 0.4)})`;
        ctx.fill();
      }

      for (let i = 0; i < numMicro; i++) {
        const mp = microParticles[i];
        mp.x += mp.vx + Math.sin(time * 2 + mp.y * 0.05) * 0.1;
        mp.y += mp.vy;

        if (mp.y < -10) mp.y = height + 10;
        if (mp.x < -10) mp.x = width + 10;
        if (mp.x > width + 10) mp.x = -10;

        ctx.beginPath();
        const mRadius = isLightMode ? mp.radius * 1.5 : mp.radius;
        ctx.arc(mp.x, mp.y, mRadius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${cMicro}, ${Math.min(1, mp.alpha * opMult)})`;
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    const startLoop = () => {
      if (animationFrameId === null && isVisible && !document.hidden) {
        animationFrameId = requestAnimationFrame(draw);
      }
    };

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) {
          startLoop();
        } else if (animationFrameId !== null) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
      },
      { threshold: 0.01 }
    );
    visibilityObserver.observe(canvas);

    const handleVisibilityChange = () => {
      if (document.hidden && animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      } else if (!document.hidden) {
        startLoop();
      }
    };

    startLoop();
    window.addEventListener('resize', setSize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      themeObserver.disconnect();
      visibilityObserver.disconnect();
      window.removeEventListener('resize', setSize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseleave', handleMouseLeave);
      if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-auto z-20" />;
};

// --- MULTI-LAYER GLOWS ---
const GlowingOrbs = ({ isLightMode }) => {
  return (
    <>
      {isLightMode && (
        <div className="absolute inset-0 pointer-events-none z-0 bg-[radial-gradient(circle_at_center,_#fcebd7_0%,_transparent_75%)] opacity-80" />
      )}

      <div className="absolute inset-0 pointer-events-none z-0">
        <motion.div
          className={`absolute w-[420px] h-[420px] rounded-full blur-[110px] transition-colors duration-700 ${isLightMode ? 'bg-[#D97706]/20' : 'bg-[var(--acc)]/30'}`}
          animate={{
            x: [0, 80, -40, 0],
            y: [0, -60, 50, 0],
            scale: [1, 1.08, 0.95, 1]
          }}
          transition={{ duration: 25, repeat: Infinity, ease: 'easeInOut' }}
          style={{ top: '-10%', left: '5%', willChange: 'transform' }}
        />
        <motion.div
          className={`absolute w-[380px] h-[380px] rounded-full blur-[100px] transition-colors duration-700 ${isLightMode ? 'bg-[#EA580C]/15' : 'bg-[var(--acc2)]/25'}`}
          animate={{
            x: [0, -70, 60, 0],
            y: [0, 50, -40, 0],
            scale: [1, 0.88, 1.12, 1]
          }}
          transition={{ duration: 30, repeat: Infinity, ease: 'easeInOut' }}
          style={{ bottom: '-5%', right: '-5%', willChange: 'transform' }}
        />
      </div>
    </>
  );
};

// --- EXPORTED COMPONENT ---
const HeroIllustration = () => {
  const [isLightMode, setIsLightMode] = useState(
    () => typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light'
  );

  useEffect(() => {
    const checkTheme = () => {
      setIsLightMode(document.documentElement.getAttribute('data-theme') === 'light');
    };

    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative w-full aspect-square flex items-center justify-center max-w-[850px] mx-auto pointer-events-none">
      <div
        className="relative z-10 w-full h-full"
        style={{
          maskImage: 'radial-gradient(circle at center, black 35%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(circle at center, black 35%, transparent 75%)'
        }}
      >
        <GlowingOrbs isLightMode={isLightMode} />
        <ParticleNetwork />
      </div>
    </div>
  );
};

export default HeroIllustration;
