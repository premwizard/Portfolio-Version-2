import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { sanitizeLinkedinUrl } from '../utils/sanitize';
import { FaQuoteLeft, FaStar, FaLinkedin } from 'react-icons/fa';
import Avatar from './Avatar';
import DepthCarousel from './DepthCarousel';
import SpecularButton from './SpecularButton';

const Testimonials = () => {
  const navigate = useNavigate();
  const [testimonials, setTestimonials] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLightMode, setIsLightMode] = useState(
    () => typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light'
  );

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsLightMode(document.documentElement.getAttribute('data-theme') === 'light');
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  // Supabase (~50 KB gz) is imported on demand, once the browser is idle, to keep it off the critical path
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const { supabase, isSupabaseReachable, markSupabaseNetworkError } = await import('../lib/supabase');
        if (!supabase || !isSupabaseReachable()) return;
        try {
          const { data, error } = await supabase
            .from('testimonials')
            .select('id, name, role, company, feedback, linkedin, rating, created_at')
            .eq('status', 'approved')
            .order('created_at', { ascending: false });
          if (error) {
            markSupabaseNetworkError(error);
            return;
          }
          if (!cancelled) setTestimonials(Array.isArray(data) ? data : []);
        } catch (error) {
          markSupabaseNetworkError(error);
        }
      } catch {
        // chunk failed to load (offline) — section shows its empty state
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    const scheduleIdle = window.requestIdleCallback || ((cb) => window.setTimeout(cb, 200));
    const cancelIdle = window.cancelIdleCallback || window.clearTimeout;
    const id = scheduleIdle(run);
    return () => {
      cancelled = true;
      cancelIdle(id);
    };
  }, []);

  const handleCarouselChange = useCallback((index) => {
    setCurrentIndex(index);
  }, []);

  const renderTestimonialCard = useCallback(
    (item) => {
      const quote = item.feedback || item.text || '';
      const rating = Math.max(1, Math.min(5, Number(item.rating) || 5));

      return (
        <div
          className="relative flex h-full w-full flex-col p-8 sm:p-10 select-none"
          style={{
            background: 'linear-gradient(155deg, var(--surf2) 0%, var(--bg) 100%)',
            border: '1px solid var(--border2)',
            borderRadius: 'inherit',
            color: 'var(--tx)',
          }}
        >
          {/* Top row: Stars + Decorative quote mark */}
          <div className="flex shrink-0 items-start justify-between mb-4">
            <div className="flex gap-2">
              {[...Array(rating)].map((_, i) => (
                <FaStar key={i} style={{ color: 'var(--acc)' }} className="text-xl" />
              ))}
            </div>
            <FaQuoteLeft
              className="text-5xl opacity-15"
              style={{ color: 'var(--acc2)' }}
            />
          </div>

          {/* Scrollable testimonial quote only */}
          <div
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-3 touch-pan-y"
            style={{ scrollbarGutter: 'stable' }}
            onWheel={(e) => {
              const el = e.currentTarget;
              if (el.scrollHeight > el.clientHeight) {
                e.stopPropagation();
              }
            }}
          >
            <p
              className="text-lg sm:text-xl font-normal leading-[1.75] tracking-[0.02em] break-words py-1"
              style={{
                color: 'var(--tx)',
              }}
            >
              &ldquo;{quote}&rdquo;
            </p>
          </div>
        </div>
      );
    },
    [isLightMode]
  );

  const currentTestimonial = testimonials[currentIndex] || testimonials[0];

  if (isLoading) {
    return (
      <section id="testimonials" className="py-20 flex justify-center items-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-[var(--acc)] border-t-transparent rounded-full animate-spin"></div>
      </section>
    );
  }

  if (testimonials.length === 0) {
    return (
      <section id="testimonials" className="relative z-10 py-20 sm:py-24 px-4 sm:px-6 lg:px-8 overflow-x-clip bg-transparent text-center text-[var(--tx)]">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[var(--tx)]">
            Client <span className="text-primary italic font-serif text-glow">Testimonials</span>
          </h2>
          <div className="mx-auto mt-4 mb-4 h-px w-28 bg-gradient-to-r from-transparent via-[var(--acc)] to-transparent" />
          <p className="text-sm sm:text-base mb-8 text-[var(--txs)]">Be the first to leave a review!</p>
          <SpecularButton
            onClick={() => navigate('/review')}
            size="md"
            radius={12}
            tint="var(--acc)"
            tintOpacity={1}
            textColor="var(--tx-on-acc)"
            lineColor="var(--tx)"
            baseColor="var(--acc2)"
            className="px-8 py-4 font-bold shadow-[0_0_20px_var(--border2)]"
          >
            Write a Review
          </SpecularButton>
        </div>
      </section>
    );
  }

  return (
    <section
      id="testimonials"
      className="relative z-10 py-20 sm:py-24 px-4 sm:px-6 lg:px-8 overflow-x-clip bg-transparent text-[var(--tx)]"
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-10 sm:mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[var(--tx)]">
            Client <span className="text-primary italic font-serif text-glow">Testimonials</span>
          </h2>
          <div className="mx-auto mt-4 mb-4 h-px w-28 bg-gradient-to-r from-transparent via-[var(--acc)] to-transparent" />
          <p className="mx-auto max-w-2xl text-sm sm:text-base leading-relaxed text-[var(--txs)]">
            What others say about working with me
          </p>
        </div>

      {/* Stacked 3D DepthCarousel (Testimonial text inside card) */}
      <div className="relative w-full h-[560px] sm:h-[600px]">
        <DepthCarousel
          items={testimonials}
          renderItem={renderTestimonialCard}
          cardWidth={640}
          cardHeight={480}
          radius={22}
          tint={isLightMode ? '#e6d8c8' : '#080507'}
          depth={220}
          spread={90}
          tilt={22}
          tiltDirection="right"
          perspective={1400}
          visibleCards={4}
          falloff={0.2}
          blur={6}
          autoplay={testimonials.length > 1}
          autoplayDelay={3800}
          loop={testimonials.length > 1}
          captureWheel={false}
          onChange={handleCarouselChange}
        />
      </div>

      {/* Reviewer details below the card */}
      <div className="max-w-2xl mx-auto flex flex-col items-center text-center gap-6 mt-4">
        {currentTestimonial && (
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center gap-3">
              <div className="shrink-0 [&>div]:mb-0 [&>div]:w-11 [&>div]:h-11 [&>div]:text-base">
                <Avatar name={currentTestimonial.name} size="sm" isActive={true} />
              </div>
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <h4 className="text-lg sm:text-xl font-bold tracking-wide text-[var(--tx)]">
                    {currentTestimonial.name}
                  </h4>
                  {(() => {
                    const safeLinkedin = sanitizeLinkedinUrl(currentTestimonial.linkedin);
                    if (!safeLinkedin) return null;
                    return (
                      <a
                        href={safeLinkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border border-[var(--border2)] text-[var(--acc)] bg-[var(--acc)]/10 transition-transform hover:scale-105"
                        aria-label={`${currentTestimonial.name}'s LinkedIn`}
                      >
                        <FaLinkedin className="text-sm" />
                        <span>LinkedIn</span>
                      </a>
                    );
                  })()}
                </div>
                {(currentTestimonial.role || currentTestimonial.company) && (
                  <p className="text-sm tracking-wide mt-0.5 text-[var(--txs)]">
                    {currentTestimonial.role}
                    {currentTestimonial.company ? ` • ${currentTestimonial.company}` : ''}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <SpecularButton
          onClick={() => navigate('/review')}
          size="md"
          radius={12}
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
          className="px-8 py-4 font-bold shadow-[0_0_20px_var(--border2)]"
        >
          Worked with me? Share Your Experience
        </SpecularButton>
      </div>
      </div>
    </section>
  );
};

export default Testimonials;
