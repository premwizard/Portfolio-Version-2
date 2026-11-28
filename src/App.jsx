import React, { useState, useEffect, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaGithub, FaLinkedinIn, FaYoutube, FaXTwitter } from 'react-icons/fa6';

import Navbar from './components/Navbar';
import Hero from './components/Hero';
import LoadingScreen from './components/LoadingScreen';

// Lazy loaded below-the-fold sections for faster initial load
const About = React.lazy(() => import('./components/About'));
const Journey = React.lazy(() => import('./components/Journey'));
const SkillsCarousel = React.lazy(() => import('./components/SkillsCarousel'));
const Certificates = React.lazy(() => import('./components/Certificates'));
const Projects = React.lazy(() => import('./components/Projects'));
const Testimonials = React.lazy(() => import('./components/Testimonials'));
const Contact = React.lazy(() => import('./components/Contact'));

// Lazy loaded ambient / interactive background effects
const ParticleBackground = React.lazy(() => import('./components/ParticleBackground'));
const ThreeLightning = React.lazy(() => import('./components/effects/ThreeLightning'));
const AudioToggle = React.lazy(() => import('./components/AudioToggle'));
const CustomCursor = React.lazy(() => import('./components/CustomCursor'));

// Pages
const Review = React.lazy(() => import('./pages/Review'));
const AdminTestimonials = React.lazy(() => import('./pages/AdminTestimonials'));

const Portfolio = ({ visitorCount }) => (
  <>
    <Navbar />
    <main>
      <Hero />
      <Suspense fallback={null}>
        <About />
        <Journey />
        <SkillsCarousel />
        <Certificates />
        <Projects />
        <Testimonials />
        <Contact />
      </Suspense>
    </main>

    <footer className="bg-[var(--bg)] border-t border-[var(--acc)]/15 mt-20">
      <div className="h-px w-full bg-gradient-to-r from-transparent via-[var(--acc)] to-transparent"></div>
      <motion.div
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <div className="flex flex-col gap-4 items-center sm:flex-row sm:items-center sm:justify-between text-center sm:text-left">
          <div>
            <div className="h-px w-16 bg-[var(--acc)]/20 mx-auto mb-4"></div>
            <p className="text-[var(--acc)] text-sm mb-2">
              © {new Date().getFullYear()} Prem M. All rights reserved.
            </p>
            <p className="text-[var(--acc)] text-sm">
              Released under the MIT License · Built with React & Tailwind CSS
            </p>

            {/* Live Visitor Counter */}
            {visitorCount !== null && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="mt-6 inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-[var(--acc)]/5 border border-[var(--acc)]/20 shadow-[0_0_15px_rgba(212,150,122,0.1)] text-[var(--acc)] backdrop-blur-sm"
              >
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--acc)] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--acc)]"></span>
                </span>
                <span className="text-sm font-semibold tracking-wide">
                  {visitorCount.toLocaleString()}+ Visitors
                </span>
              </motion.div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <a href="https://github.com/premwizard" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="group relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--surf)] to-[var(--bg)] border border-[var(--acc)]/20 shadow-[0_2px_12px_rgba(0,0,0,0.3)] hover:shadow-[0_0_18px_rgba(255,182,193,0.35)] hover:border-[var(--acc)]/60 transition-all duration-300">
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--acc)] opacity-0 group-hover:opacity-100 scale-0 group-hover:scale-100 transition-all duration-300 shadow-[0_0_6px_rgba(255,182,193,0.8)]" />
              <FaGithub size={20} className="text-[var(--acc)]/60 group-hover:text-[var(--acc)] transition-colors duration-300" />
            </a>
            <a href="https://www.linkedin.com/in/m-prem/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="group relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--surf)] to-[var(--bg)] border border-[var(--acc)]/20 shadow-[0_2px_12px_rgba(0,0,0,0.3)] hover:shadow-[0_0_18px_rgba(255,182,193,0.35)] hover:border-[var(--acc)]/60 transition-all duration-300">
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--acc)] opacity-0 group-hover:opacity-100 scale-0 group-hover:scale-100 transition-all duration-300 shadow-[0_0_6px_rgba(255,182,193,0.8)]" />
              <FaLinkedinIn size={20} className="text-[var(--acc)]/60 group-hover:text-[var(--acc)] transition-colors duration-300" />
            </a>
            <a href="https://x.com/MPrem2222" target="_blank" rel="noopener noreferrer" aria-label="Twitter" className="group relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--surf)] to-[var(--bg)] border border-[var(--acc)]/20 shadow-[0_2px_12px_rgba(0,0,0,0.3)] hover:shadow-[0_0_18px_rgba(255,182,193,0.35)] hover:border-[var(--acc)]/60 transition-all duration-300">
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--acc)] opacity-0 group-hover:opacity-100 scale-0 group-hover:scale-100 transition-all duration-300 shadow-[0_0_6px_rgba(255,182,193,0.8)]" />
              <FaXTwitter size={20} className="text-[var(--acc)]/60 group-hover:text-[var(--acc)] transition-colors duration-300" />
            </a>
            <a href="https://www.youtube.com/@InfinityAILabs-c7b" target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="group relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--surf)] to-[var(--bg)] border border-[var(--acc)]/20 shadow-[0_2px_12px_rgba(0,0,0,0.3)] hover:shadow-[0_0_18px_rgba(255,182,193,0.35)] hover:border-[var(--acc)]/60 transition-all duration-300">
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--acc)] opacity-0 group-hover:opacity-100 scale-0 group-hover:scale-100 transition-all duration-300 shadow-[0_0_6px_rgba(255,182,193,0.8)]" />
              <FaYoutube size={20} className="text-[var(--acc)]/60 group-hover:text-[var(--acc)] transition-colors duration-300" />
            </a>
          </div>
        </div>
      </motion.div>
    </footer>
  </>
);

function App() {
  const [effectsReady, setEffectsReady] = useState(false);
  const [visitorCount, setVisitorCount] = useState(null);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';

    if (window.location.hash) {
      window.location.hash = '';
    }

    window.scrollTo({
      top: 0,
      behavior: 'instant',
    });

    // Defer ambient effects and visitor counter until after initial paint
    const scheduleIdle = window.requestIdleCallback || ((cb) => window.setTimeout(cb, 150));
    const cancelIdle = window.cancelIdleCallback || window.clearTimeout;

    const idleId = scheduleIdle(() => {
      setEffectsReady(true);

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
  }, []);

  return (
    <div
      className="min-h-screen bg-background text-platinum relative selection:bg-primary/30 transition-colors duration-300"
      style={{ selectionBackgroundColor: 'var(--color-primary)', selectionColor: '#b8ccd8' }}
    >
      {effectsReady && (
        <Suspense fallback={null}>
          <CustomCursor />
          <ParticleBackground />
          <ThreeLightning />
          <AudioToggle />
        </Suspense>
      )}

      <div className="relative z-10">
        <Suspense fallback={<LoadingScreen isLoading />}>
          <Routes>
            <Route path="/" element={<Portfolio visitorCount={visitorCount} />} />
            <Route path="/review" element={<Review />} />
            <Route path="/admin/testimonials" element={<AdminTestimonials />} />
          </Routes>
        </Suspense>
      </div>
    </div>
  );
}

export default App;
