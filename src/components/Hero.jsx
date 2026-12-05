import React, { useState, useEffect, useRef, useContext } from 'react';
import { m } from 'framer-motion';
import { ArrowRight, Download } from 'lucide-react';

import HeroMorph3D from './HeroMorph3D';
import SpecularButton from './SpecularButton';
import { SceneActiveContext } from '../context/SceneContext';

const ROLES = [
  'AI Product Engineer',
  'Full Stack Developer',
  'UI/UX Designer',
];

const FULL_NAME = 'PREM M';
const LONGEST_ROLE = ROLES.reduce((a, b) => (b.length > a.length ? b : a));
const EASE = [0.16, 1, 0.3, 1];

/** Blinking text caret. Solid while typing, blinks when idle; fades out when hidden. */
const Caret = ({ visible, typing }) => (
  <span
    aria-hidden="true"
    className={`hero-caret ${visible && !typing ? 'hero-caret--blink' : ''}`}
    style={{ opacity: visible ? undefined : 0 }}
  />
);

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const Hero = () => {
  const sceneActive = useContext(SceneActiveContext); // false while the welcome intro covers the page
  const [reduced] = useState(prefersReducedMotion);
  const [name, setName] = useState(() => (reduced ? FULL_NAME : ''));
  const [nameDone, setNameDone] = useState(reduced);
  const [role, setRole] = useState(() => (reduced ? ROLES[0] : ''));
  const [typing, setTyping] = useState(false);
  const [scrollIndicatorVisible, setScrollIndicatorVisible] = useState(true);
  const sectionRef = useRef(null);
  const glowRef = useRef(null);
  const mouseRafRef = useRef(null);
  const mouseCoordsRef = useRef({ x: -1000, y: -1000 });

  // 1) Type the name once, after the intro has revealed the page
  useEffect(() => {
    if (!sceneActive || reduced) return undefined;
    let i = 0;
    let timer;
    const tick = () => {
      i += 1;
      setName(FULL_NAME.slice(0, i));
      if (i < FULL_NAME.length) {
        // a space gets a slightly longer beat, like a real typist
        timer = setTimeout(tick, FULL_NAME[i] === ' ' ? 180 : 85 + Math.random() * 60);
      } else {
        setTyping(false);
        timer = setTimeout(() => setNameDone(true), 900);
      }
    };
    timer = setTimeout(() => {
      setTyping(true);
      tick();
    }, 650);
    return () => clearTimeout(timer);
  }, [sceneActive, reduced]);

  // 2) Then cycle the roles: type → hold → erase → next
  useEffect(() => {
    if (!nameDone || reduced) return undefined;
    let r = 0;
    let len = 0;
    let deleting = false;
    let timer;
    const tick = () => {
      const word = ROLES[r];
      if (!deleting) {
        len += 1;
        setRole(word.slice(0, len));
        setTyping(true);
        if (len === word.length) {
          deleting = true;
          setTyping(false);
          timer = setTimeout(tick, 2000);
          return;
        }
        timer = setTimeout(tick, 55 + Math.random() * 45);
      } else {
        len -= 1;
        setRole(word.slice(0, len));
        setTyping(true);
        if (len === 0) {
          deleting = false;
          r = (r + 1) % ROLES.length;
          setTyping(false);
          timer = setTimeout(tick, 380);
          return;
        }
        timer = setTimeout(tick, 30);
      }
    };
    timer = setTimeout(tick, 150);
    return () => clearTimeout(timer);
  }, [nameDone, reduced]);

  // entrance animations wait for the intro too
  const enter = (delay, y = 20) => ({
    initial: { opacity: 0, y },
    animate: sceneActive ? { opacity: 1, y: 0 } : { opacity: 0, y },
    transition: { duration: 0.9, ease: EASE, delay },
  });

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const pastHero = rect.bottom < 120;
      setScrollIndicatorVisible(!pastHero);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (mouseRafRef.current) cancelAnimationFrame(mouseRafRef.current);
    };
  }, []);

  const handleMouseMove = (e) => {
    mouseCoordsRef.current.x = e.clientX;
    mouseCoordsRef.current.y = e.clientY;
    if (mouseRafRef.current) return;
    mouseRafRef.current = requestAnimationFrame(() => {
      mouseRafRef.current = null;
      if (glowRef.current) {
        const { x, y } = mouseCoordsRef.current;
        glowRef.current.style.background = `radial-gradient(600px circle at ${x}px ${y}px, color-mix(in srgb, var(--acc) 4%, transparent), transparent 40%)`;
      }
    });
  };

  return (
    <section
      ref={sectionRef}
      id="home"
      onMouseMove={handleMouseMove}
      className="relative flex min-h-screen items-center justify-center overflow-x-clip px-4 sm:px-6 lg:px-8 pb-24 pt-20 transition-colors duration-300"
    >
      {/* Ambient background glows inherited and enhanced */}
      <div className="absolute inset-0 pointer-events-none z-0">
        {/* Soft accent glow on right side - Theme adaptive */}
        <div className="absolute top-0 right-0 h-full w-[60%] bg-[radial-gradient(ellipse_at_right,_var(--tw-gradient-stops))] from-[var(--acc)]/12 via-[var(--acc)]/4 to-transparent blur-[80px] transition-colors duration-300" />
      </div>

      {/* Mouse Glow Effect - Scoped inside Hero section */}
      <div
        ref={glowRef}
        className="pointer-events-none absolute inset-0 z-0 mix-blend-screen transition-opacity duration-300"
      />

      {/* Note: The main background color, noise texture, and micro particles 
          are now seamlessly inherited from the global App.jsx theme (ParticleBackground and .noise-bg),
          matching the About Me section exactly in both Light and Dark mode. */}

      <div className="relative z-10 mx-auto w-full max-w-7xl flex flex-col lg:flex-row items-center justify-between min-h-[80vh] pointer-events-none gap-8">
        {/* Content Wrapper */}
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left mt-8 lg:mt-0 pointer-events-auto max-w-2xl w-full shrink-0">
          <div className="w-full">
            <m.span
              {...enter(0.05)}
              className="mb-4 block text-xs font-semibold uppercase tracking-[0.3em] text-[var(--acc)] sm:text-sm"
            >
              Welcome to my world
            </m.span>
            <m.h1
              {...enter(0.15)}
              className="mb-6 text-4xl font-bold leading-tight sm:text-5xl md:text-6xl lg:text-7xl tracking-tight"
            >
              <span className="sr-only">Prem M</span>
              {/* invisible copy reserves the final size, so nothing shifts while typing */}
              <span aria-hidden="true" className="relative inline-block whitespace-nowrap">
                <span className="invisible">{FULL_NAME}</span>
                <span className={`hero-name absolute left-0 top-0 ${nameDone ? 'hero-name--shine' : ''}`}>
                  {name}
                  <Caret visible={!nameDone} typing={typing && !nameDone} />
                </span>
                {/* brush-stroke underline that draws itself once the name is typed */}
                <svg
                  className="pointer-events-none absolute -bottom-[0.24em] left-0 h-[0.28em] w-full overflow-visible"
                  viewBox="0 0 400 20"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient id="hero-underline" x1="0" x2="1">
                      <stop offset="0%" stopColor="var(--acc)" stopOpacity="0.2" />
                      <stop offset="45%" stopColor="var(--acc2)" />
                      <stop offset="100%" stopColor="var(--acc)" stopOpacity="0.15" />
                    </linearGradient>
                  </defs>
                  <m.path
                    d="M4 14 C 90 5, 230 3, 396 9"
                    fill="none"
                    stroke="url(#hero-underline)"
                    strokeWidth="5"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={nameDone ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                    transition={{ duration: 0.9, ease: EASE }}
                    style={{ filter: 'drop-shadow(0 0 6px color-mix(in srgb, var(--acc2) 70%, transparent))' }}
                  />
                </svg>
              </span>
            </m.h1>
          </div>

          <m.div
            {...enter(0.25, 24)}
            className="mb-10 flex flex-nowrap items-center justify-center lg:justify-start gap-3 text-lg font-light md:text-xl text-[var(--txs)] transition-colors duration-300 w-full"
          >
            <span className="shrink-0">I am a</span>
            <span className="sr-only">{ROLES.join(', ')}</span>
            <span aria-hidden="true" className="relative inline-block whitespace-nowrap text-left font-medium">
              <span className="invisible">{LONGEST_ROLE}</span>
              <span className="absolute left-0 top-0 text-[var(--acc2)]">
                {role}
                <Caret visible={nameDone} typing={typing && nameDone} />
              </span>
            </span>
          </m.div>

          {/* Specular CTA Buttons */}
          <m.div
            {...enter(0.35, 28)}
            className="flex flex-col w-full sm:w-auto items-center justify-center lg:justify-start gap-4 sm:flex-row sm:gap-6"
          >
            <SpecularButton
              href="#projects"
              size="lg"
              radius={999}
              tint="var(--acc)"
              tintOpacity={1}
              textColor="var(--tx-on-acc)"
              lineColor="var(--tx)"
              baseColor="var(--acc2)"
              intensity={1}
              idleIntensity={0.35}
              shineSize={10}
              shineFade={34}
              thickness={1.2}
              glow={1}
              followMouse
              proximity={250}
              className="group w-full sm:w-auto px-8 py-4 text-base font-semibold shadow-[0_0_20px_var(--border2)]"
            >
              <span>View Projects</span>
              <ArrowRight
                size={18}
                className="transition-transform group-hover:translate-x-1"
              />
            </SpecularButton>

            <SpecularButton
              href="#contact"
              size="lg"
              radius={999}
              tint="var(--surf)"
              tintOpacity={0.78}
              blur={12}
              textColor="var(--tx)"
              lineColor="var(--acc)"
              baseColor="var(--acc2)"
              intensity={1}
              idleIntensity={0.35}
              shineSize={10}
              shineFade={34}
              thickness={1.2}
              glow={1}
              followMouse
              proximity={250}
              className="w-full sm:w-auto px-8 py-4 text-base font-medium"
            >
              <span>Contact Me</span>
              <Download size={18} />
            </SpecularButton>
          </m.div>
        </div>

        {/* Interactive 3D particle sculpture (pauses itself when off-screen) */}
        <div className="flex w-full max-w-[420px] lg:max-w-none flex-1 items-center justify-center pointer-events-auto">
          <HeroMorph3D />
        </div>
      </div>

      <m.div
        className="pointer-events-none absolute bottom-10 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: scrollIndicatorVisible ? 1 : 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden
      >
        <span
          className="uppercase text-[var(--txm)]"
          style={{ fontSize: 9, letterSpacing: '0.2em', transition: 'color 0.3s ease' }}
        >
          SCROLL
        </span>
        <div
          className="relative mx-auto w-px overflow-visible transition-colors duration-300 bg-[var(--acc)]/25"
          style={{
            height: 40,
          }}
        >
          <m.div
            className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 rounded-full transition-colors duration-300 bg-[var(--acc)] shadow-[0_0_10px_var(--acc)]"
            animate={{ y: [2, 30, 2] }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        </div>
      </m.div>
    </section>
  );
};

export default Hero;
