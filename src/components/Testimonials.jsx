import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, isSupabaseReachable, markSupabaseNetworkError } from '../lib/supabase';
import { FaQuoteLeft, FaStar, FaLinkedin } from 'react-icons/fa';
import Avatar from './Avatar';
import DepthCarousel from './DepthCarousel';

const formatLinkedinUrl = (url) => {
  if (!url) return '';
  const cleaned = url.trim();
  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    return cleaned;
  }
  if (cleaned.startsWith('linkedin.com') || cleaned.startsWith('www.linkedin.com')) {
    return `https://${cleaned}`;
  }
  return `https://www.linkedin.com/in/${cleaned}`;
};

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

  const fetchTestimonials = async () => {
    if (!supabase || !isSupabaseReachable()) {
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('testimonials')
        .select('*')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (error) {
        markSupabaseNetworkError(error);
        return;
      }
      setTestimonials(Array.isArray(data) ? data : []);
    } catch (error) {
      markSupabaseNetworkError(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTestimonials();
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
            background: isLightMode
              ? 'linear-gradient(155deg, #f9f3eb 0%, #eadbce 100%)'
              : 'linear-gradient(155deg, #1b1316 0%, #0b080a 100%)',
            border: isLightMode
              ? '1px solid rgba(181, 98, 42, 0.3)'
              : '1px solid rgba(212, 150, 122, 0.28)',
            borderRadius: 'inherit',
            color: 'var(--tx, #f0ece8)',
          }}
        >
          {/* Top row: Stars + Decorative quote mark */}
          <div className="flex shrink-0 items-start justify-between mb-4">
            <div className="flex gap-2">
              {[...Array(rating)].map((_, i) => (
                <FaStar key={i} style={{ color: 'var(--acc, #d4967a)' }} className="text-xl" />
              ))}
            </div>
            <FaQuoteLeft
              className="text-5xl opacity-15"
              style={{ color: 'var(--acc2, #c8845e)' }}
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
                color: isLightMode ? '#1a0e0a' : '#f4efe9',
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
      <section id="testimonials" className="py-20 px-4 md:px-8 max-w-7xl mx-auto text-center relative z-10" style={{ color: 'var(--tx, #f0ece8)' }}>
        <h2 className="text-4xl md:text-5xl font-bold mb-4" style={{ color: 'var(--acc, #d4967a)' }}>Testimonials</h2>
        <p className="text-lg opacity-80 mb-8" style={{ color: 'var(--pt, #b8ccd8)' }}>Be the first to leave a review!</p>
        <button
          onClick={() => navigate('/review')}
          className="px-8 py-4 rounded-xl font-bold text-[#080507] hover:scale-105 transition-transform"
          style={{ backgroundColor: 'var(--acc, #d4967a)' }}
        >
          Write a Review
        </button>
      </section>
    );
  }

  return (
    <section
      id="testimonials"
      className="py-20 px-4 md:px-8 max-w-7xl mx-auto relative z-10"
      style={{ backgroundColor: 'transparent', color: 'var(--tx, #f0ece8)' }}
    >
      <div className="text-center mb-8">
        <h2 className="text-4xl md:text-5xl font-bold mb-4" style={{ color: 'var(--acc, #d4967a)' }}>
          Testimonials
        </h2>
        <p className="text-lg opacity-80" style={{ color: 'var(--pt, #b8ccd8)' }}>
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
          tint={isLightMode ? '#e6d8c8' : '#05060a'}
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
                  <h4
                    className="text-lg sm:text-xl font-bold tracking-wide"
                    style={{ color: 'var(--pt, #b8ccd8)' }}
                  >
                    {currentTestimonial.name}
                  </h4>
                  {currentTestimonial.linkedin && (
                    <a
                      href={formatLinkedinUrl(currentTestimonial.linkedin)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-transform hover:scale-105"
                      style={{
                        color: 'var(--acc, #d4967a)',
                        borderColor: 'var(--border2, rgba(212,150,122,0.25))',
                        backgroundColor: 'color-mix(in srgb, var(--acc) 10%, transparent)',
                      }}
                      aria-label={`${currentTestimonial.name}'s LinkedIn`}
                    >
                      <FaLinkedin className="text-sm" />
                      <span>LinkedIn</span>
                    </a>
                  )}
                </div>
                {(currentTestimonial.role || currentTestimonial.company) && (
                  <p
                    className="text-sm tracking-wide mt-0.5"
                    style={{ color: isLightMode ? '#5a4035' : 'rgba(184, 204, 216, 0.78)' }}
                  >
                    {currentTestimonial.role}
                    {currentTestimonial.company ? ` • ${currentTestimonial.company}` : ''}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <button
          onClick={() => navigate('/review')}
          className="px-8 py-4 rounded-xl font-bold text-[#080507] hover:scale-105 transition-transform shadow-[0_0_20px_rgba(212,150,122,0.4)]"
          style={{ backgroundColor: 'var(--acc, #d4967a)' }}
        >
          Worked with me? Share Your Experience
        </button>
      </div>
    </section>
  );
};

export default Testimonials;
