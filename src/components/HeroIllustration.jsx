import React, { useRef, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Orb } from '@yogesharc/thinking-orbs';

const GlowingOrbs = ({ isLightMode }) => {
  return (
    <>
      {isLightMode && (
        <div className="absolute inset-0 pointer-events-none z-0 bg-[radial-gradient(circle_at_center,_var(--surf2)_0%,_transparent_75%)] opacity-80" />
      )}

      <div className="absolute inset-0 pointer-events-none z-0">
        <motion.div
          className="absolute w-[380px] h-[380px] rounded-full blur-[110px] transition-colors duration-700 bg-[var(--acc)]/25"
          animate={{
            x: [0, 60, -30, 0],
            y: [0, -50, 40, 0],
            scale: [1, 1.08, 0.95, 1]
          }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          style={{ top: '5%', left: '8%', willChange: 'transform' }}
        />
        <motion.div
          className="absolute w-[340px] h-[340px] rounded-full blur-[100px] transition-colors duration-700 bg-[var(--acc2)]/20"
          animate={{
            x: [0, -60, 50, 0],
            y: [0, 40, -35, 0],
            scale: [1, 0.9, 1.1, 1]
          }}
          transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
          style={{ bottom: '5%', right: '5%', willChange: 'transform' }}
        />
      </div>
    </>
  );
};

const HeroIllustration = () => {
  const containerRef = useRef(null);
  const [isVisible, setIsVisible] = useState(true);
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

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-square flex items-center justify-center max-w-[540px] mx-auto pointer-events-none"
    >
      <GlowingOrbs isLightMode={isLightMode} />

      <div className="relative z-10 flex items-center justify-center pointer-events-auto drop-shadow-[0_0_28px_color-mix(in_srgb,var(--acc)_35%,transparent)]">
        <Orb
          state="working"
          variant="gyro"
          density={1.25}
          dotSize={0.7}
          size={480}
          paused={!isVisible}
          className="text-[var(--acc)] max-w-full h-auto"
          label="Animated AI Gyro Orb"
        />
      </div>
    </div>
  );
};

export default HeroIllustration;
