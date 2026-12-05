import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { m } from 'framer-motion';
import { FaGithub, FaLinkedinIn, FaYoutube, FaXTwitter } from 'react-icons/fa6';

import Navbar from './components/Navbar';
import Hero from './components/Hero';
import LoadingScreen from './components/LoadingScreen';
import WelcomeRevealScreen from './components/WelcomeReveal3D';
import ErrorBoundary from './components/ErrorBoundary';
import GalaxyBackground from './components/effects/GalaxyBackground';
import ErrorPage from './pages/ErrorPage';
import { SceneActiveContext } from './context/SceneContext';

// Lazy loaded below-the-fold sections for faster initial load
const About = React.lazy(() => import('./components/About'));
const Journey = React.lazy(() => import('./components/Journey'));
const SkillsCarousel = React.lazy(() => import('./components/SkillsCarousel'));
const Certificates = React.lazy(() => import('./components/Certificates'));
const Projects = React.lazy(() => import('./components/Projects'));
const Testimonials = React.lazy(() => import('./components/Testimonials'));
const Contact = React.lazy(() => import('./components/Contact'));

const INTRO_SEEN_KEY = 'portfolio_intro_seen';

// Pages
const Review = React.lazy(() => import('./pages/Review'));
const AdminTestimonials = React.lazy(() => import('./pages/AdminTestimonials'));

const Portfolio = ({ visitorCount }) => (
  <>
    <Navbar />
    <main>
      <Hero />
      {/* One boundary per section so a slow chunk never holds back the others */}
      {[About, Journey, SkillsCarousel, Certificates, Projects, Testimonials, Contact].map((Section, i) => (
        <Suspense key={i} fallback={null}>
          <Section />
        </Suspense>
      ))}
    </main>

    <footer
      className="border-t backdrop-blur-md mt-10 transition-colors duration-300"
      style={{
        borderColor: 'var(--color-border)',
        backgroundColor: 'color-mix(in srgb, var(--color-background) 90%, transparent)',
      }}
    >
      <m.div
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <div className="flex flex-col gap-4 items-center sm:flex-row sm:items-center sm:justify-between text-center sm:text-left">
          <div>
            <p className="text-[var(--acc)] text-sm mb-1.5">
              © {new Date().getFullYear()} Prem M. All rights reserved.
            </p>
            <p className="text-[var(--acc)] text-sm">
              Released under the MIT License · Built with React & Tailwind CSS
            </p>

            {/* Live Visitor Counter */}
            {visitorCount !== null && (
              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="mt-4 inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[var(--acc)]/5 border border-[var(--acc)]/25 shadow-[0_0_15px_var(--border)] text-[var(--acc)] backdrop-blur-sm"
              >
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--acc)] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--acc)]"></span>
                </span>
                <span className="text-sm font-semibold tracking-wide">
                  {visitorCount.toLocaleString()}+ Visitors
                </span>
              </m.div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <a href="https://github.com/premwizard" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="group relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--surf)] to-[var(--bg)] border border-[var(--acc)]/20 shadow-[0_2px_12px_rgba(0,0,0,0.2)] hover:shadow-[0_0_18px_var(--border2)] hover:border-[var(--acc)]/60 transition-all duration-300">
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--acc)] opacity-0 group-hover:opacity-100 scale-0 group-hover:scale-100 transition-all duration-300 shadow-[0_0_6px_var(--acc)]" />
              <FaGithub size={20} className="text-[var(--acc)]/70 group-hover:text-[var(--acc)] transition-colors duration-300" />
            </a>
            <a href="https://www.linkedin.com/in/m-prem/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="group relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--surf)] to-[var(--bg)] border border-[var(--acc)]/20 shadow-[0_2px_12px_rgba(0,0,0,0.2)] hover:shadow-[0_0_18px_var(--border2)] hover:border-[var(--acc)]/60 transition-all duration-300">
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--acc)] opacity-0 group-hover:opacity-100 scale-0 group-hover:scale-100 transition-all duration-300 shadow-[0_0_6px_var(--acc)]" />
              <FaLinkedinIn size={20} className="text-[var(--acc)]/70 group-hover:text-[var(--acc)] transition-colors duration-300" />
            </a>
            <a href="https://x.com/MPrem2222" target="_blank" rel="noopener noreferrer" aria-label="Twitter" className="group relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--surf)] to-[var(--bg)] border border-[var(--acc)]/20 shadow-[0_2px_12px_rgba(0,0,0,0.2)] hover:shadow-[0_0_18px_var(--border2)] hover:border-[var(--acc)]/60 transition-all duration-300">
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--acc)] opacity-0 group-hover:opacity-100 scale-0 group-hover:scale-100 transition-all duration-300 shadow-[0_0_6px_var(--acc)]" />
              <FaXTwitter size={20} className="text-[var(--acc)]/70 group-hover:text-[var(--acc)] transition-colors duration-300" />
            </a>
            <a href="https://www.youtube.com/@InfinityAILabs-c7b" target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="group relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--surf)] to-[var(--bg)] border border-[var(--acc)]/20 shadow-[0_2px_12px_rgba(0,0,0,0.2)] hover:shadow-[0_0_18px_var(--border2)] hover:border-[var(--acc)]/60 transition-all duration-300">
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--acc)] opacity-0 group-hover:opacity-100 scale-0 group-hover:scale-100 transition-all duration-300 shadow-[0_0_6px_var(--acc)]" />
              <FaYoutube size={20} className="text-[var(--acc)]/70 group-hover:text-[var(--acc)] transition-colors duration-300" />
            </a>
          </div>
        </div>
      </m.div>
    </footer>
  </>
);

function App() {
  const location = useLocation();
  // Intro plays once per browser session, and never when someone deep-links to a section
  const [introDone, setIntroDone] = useState(() => {
    if (window.location.hash) return true;
    try {
      return sessionStorage.getItem(INTRO_SEEN_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [revealStarted, setRevealStarted] = useState(false);
  const [visitorCount, setVisitorCount] = useState(null);

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // private mode — intro will simply show again next load
    }
  }, []);

  const showIntro = location.pathname === '/' && !introDone;
  // Scenes behind the intro only need to render once the reveal starts uncovering them
  const scenesActive = !showIntro || revealStarted;
  const handleRevealStart = useCallback(() => setRevealStarted(true), []);

  // Start at the top unless the URL points at a section (e.g. /#projects)
  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Deep links on first load: sections are lazy-loaded, so wait for the target to exist.
  // (Later in-page nav clicks are native anchor scrolls and need no help.)
  const deepLinkDone = useRef(false);
  useEffect(() => {
    if (deepLinkDone.current || showIntro || location.pathname !== '/') return undefined;
    deepLinkDone.current = true;
    if (!location.hash) return undefined;
    const id = decodeURIComponent(location.hash.slice(1));
    let misses = 0;
    let hits = 0;
    let timer = 0;
    const attempt = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: hits === 0 ? 'instant' : 'smooth', block: 'start' });
        hits += 1;
        // sections above may still be loading and push the target down — correct once more
        if (hits < 2) timer = window.setTimeout(attempt, 700);
      } else if (misses++ < 25) {
        timer = window.setTimeout(attempt, 120); // retry for ~3s while the chunk loads
      }
    };
    attempt();
    return () => window.clearTimeout(timer);
  }, [showIntro, location.pathname, location.hash]);

  // Visitor counter: non-critical, so wait until the intro is gone and the browser is idle
  useEffect(() => {
    if (showIntro) return undefined;
    const scheduleIdle = window.requestIdleCallback || ((cb) => window.setTimeout(cb, 300));
    const cancelIdle = window.cancelIdleCallback || window.clearTimeout;
    const idleId = scheduleIdle(() => {
      import('./utils/visitorCounter')
        .then(({ incrementVisitorCount }) => incrementVisitorCount())
        .then((count) => {
          if (count !== null) setVisitorCount(count);
        })
        .catch(() => {
          // Non-critical telemetry; fail silently
        });
    });
    return () => cancelIdle(idleId);
  }, [showIntro]);

  return (
    <div className="min-h-screen bg-background text-pearl relative selection:bg-primary/30 selection:text-pearl transition-colors duration-300">
      {showIntro && <WelcomeRevealScreen onComplete={handleIntroComplete} onRevealStart={handleRevealStart} />}
      {scenesActive && <GalaxyBackground />}

      <SceneActiveContext.Provider value={scenesActive}>
      <div className="relative z-10">
        <ErrorBoundary>
          <Suspense fallback={<LoadingScreen isLoading />}>
            <Routes>
              <Route path="/" element={<Portfolio visitorCount={visitorCount} />} />
              <Route path="/review" element={<Review />} />
              <Route path="/admin/testimonials" element={<AdminTestimonials />} />
              <Route path="*" element={<ErrorPage statusCode="404" />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </div>
      </SceneActiveContext.Provider>
    </div>
  );
}

export default App;
