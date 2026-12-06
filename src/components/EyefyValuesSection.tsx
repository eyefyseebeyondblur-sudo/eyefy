import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import opticalBgPoster from '../assets/images/optical_bg_refraction_1796285029639.jpg';
import { ScrollReveal } from './ScrollReveal';

interface EyefyValuesSectionProps {
  onContinueTest: () => void;
}

const CORE_VALUES = [
  {
    index: '01.',
    title: 'Clinical Honesty',
    subtitle: 'Clarity before guesswork',
    body: 'Transparent preliminary vision checks with clear refractive ranges and plain-language guidance—built to prepare you thoughtfully for an optometrist consultation.',
  },
  {
    index: '02.',
    title: 'Accessible Precision',
    subtitle: 'Calibrated at home for ₹29',
    body: 'Screen-adapted logarithmic optotypes and astigmatic orientation checks make reliable preliminary vision awareness accessible from any quiet room.',
  },
  {
    index: '03.',
    title: 'Guided Eye Screening',
    subtitle: 'Acuity, duochrome & astigmatism',
    body: 'Step-by-step monocular checks measure distance letter sharpness, red-green focal balance, and clock-dial meridian clarity—mapping each response directly to your visual profile.',
  },
  {
    index: '04.',
    title: 'Instant Vision Insights',
    subtitle: 'Clear relation to your eye needs',
    body: 'Receive an immediate post-test summary translating your Snellen score into estimated diopter ranges and practical next-step guidance before visiting an optometrist.',
  },
];

const OPTICAL_BENCHMARKS = [
  { metric: '6 / 6', label: 'LogMAR Acuity Reference', detail: 'Calibrated to screen distance' },
  { metric: '0.25 D', label: 'Diopter Step Granularity', detail: 'Standard clinical increment' },
  { metric: '100%', label: 'UVA & UVB Filtration', detail: 'Across every optical tint' },
  { metric: '₹29', label: 'Fixed Screening Fee', detail: 'Verified one-time access' },
];

export const EyefyValuesSection: React.FC<EyefyValuesSectionProps> = ({
  onContinueTest,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldLoadVideo(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadVideo(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldLoadVideo || videoError) return;
    const vid = videoRef.current;
    if (!vid) return;
    vid.play().catch(() => {});
  }, [shouldLoadVideo, videoError]);

  useEffect(() => {
    if (!selectedCard) return;

    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const cardEl = target?.closest('[data-article-card]');
      const cardId = cardEl?.getAttribute('data-article-card');
      if (!cardEl || cardId !== selectedCard) {
        setSelectedCard(null);
        setHoveredCard(null);
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCard(null);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown, true);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown, true);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [selectedCard]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="eyefy-values-heading"
      className="relative overflow-hidden py-12 sm:py-16 lg:py-[72px] bg-[#111111] border-b border-[#2A2622]"
    >
      {/* Full-bleed HD Copyright-Free Background Video & Static Studio Poster */}
      <figure
        aria-hidden="true"
        className="absolute inset-0 m-0 pointer-events-none select-none overflow-hidden"
      >
        <img
          src={opticalBgPoster}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover scale-[1.02]"
        />
        {!videoError && (
          <video
            ref={videoRef}
            autoPlay
            loop
            muted
            playsInline
            preload={shouldLoadVideo ? 'metadata' : 'none'}
            poster={opticalBgPoster}
            src={shouldLoadVideo ? '/assets/eyefy_optical_showcase_hd.mp4' : undefined}
            onError={() => setVideoError(true)}
            className="absolute inset-0 w-full h-full object-cover motion-reduce:hidden"
          />
        )}
        <span className="block absolute inset-0 bg-gradient-to-b from-[#0B0B0B]/74 via-[#0B0B0B]/48 to-[#0B0B0B]/82" />
      </figure>

      <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
        {/* Editorial Heading */}
        <ScrollReveal yOffset={20}>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 mb-8 border-b border-white/15">
            <div className="max-w-2xl">
              <p className="text-[11px] tracking-[0.22em] uppercase text-[#D6C2A0] font-medium">
                Our Principles &amp; Optical Standard
              </p>
              <h2
                id="eyefy-values-heading"
                className="mt-2 font-serif text-[28px] sm:text-[34px] lg:text-[38px] leading-[1.15] text-white font-normal drop-shadow-[0_1px_12px_rgba(0,0,0,0.45)]"
              >
                Built on Clarity, Craft &amp; Honest Optical Care
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={onContinueTest}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#F7F1E9] hover:bg-[#D6C2A0] text-[#111111] text-[11px] tracking-[0.18em] uppercase font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <span>Begin Eye Test</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#111111]" strokeWidth={1.6} />
              </button>
            </div>
          </div>
        </ScrollReveal>

        {/* 4 Core Value Pillars — Translucent Obsidian Glass Over HD Video */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {CORE_VALUES.map((pillar, idx) => {
            const isSelected = selectedCard === pillar.title;
            const isHovered = hoveredCard === pillar.title;
            const isElevated = isSelected || isHovered;

            return (
              <ScrollReveal
                key={pillar.title}
                delay={idx * 0.09}
                yOffset={26}
                showSweep
                className="flex"
              >
                <motion.div
                  data-article-card={pillar.title}
                  tabIndex={0}
                  aria-expanded={isSelected}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') {
                      setHoveredCard(pillar.title);
                    }
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType === 'mouse') {
                      setHoveredCard((prev) => (prev === pillar.title ? null : prev));
                      setSelectedCard((prev) => (prev === pillar.title ? null : prev));
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCard((prev) => (prev === pillar.title ? null : pillar.title));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedCard((prev) => (prev === pillar.title ? null : pillar.title));
                    }
                  }}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : isSelected
                      ? {
                          scale: 1.055,
                          y: -11,
                          boxShadow: '0 26px 54px rgba(0, 0, 0, 0.7)',
                        }
                      : isHovered
                      ? {
                          scale: 1.03,
                          y: -6,
                          boxShadow: '0 16px 32px rgba(0, 0, 0, 0.48)',
                        }
                      : {
                          scale: 1,
                          y: 0,
                          boxShadow: '0 0px 0px rgba(0, 0, 0, 0)',
                        }
                  }
                  transition={{ type: 'spring', stiffness: 260, damping: 26, mass: 0.8 }}
                  style={{ zIndex: isSelected ? 30 : isHovered ? 20 : 1 }}
                  className={`relative w-full p-6 sm:p-7 border backdrop-blur-md transition-colors duration-300 flex flex-col justify-between cursor-pointer select-none will-change-transform focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D6C2A0] ${
                    isSelected
                      ? 'border-[#D6C2A0] bg-[#0B0B0A]/90'
                      : isElevated
                      ? 'border-[#D6C2A0]/70 bg-[#0D0D0C]/76'
                      : 'border-white/20 bg-[#0D0D0C]/55'
                  }`}
                >
                  <div>
                    <span className="font-serif text-[21px] text-[#D6C2A0] tabular-nums tracking-[0.04em] inline-block pb-2 mb-3 border-b border-[#D6C2A0]/35">
                      {pillar.index}
                    </span>
                    <h3 className="font-serif text-[21px] text-white font-normal leading-snug">
                      {pillar.title}
                    </h3>
                    <p className="mt-1 text-[11px] tracking-[0.12em] uppercase text-[#D6C2A0]">
                      {pillar.subtitle}
                    </p>
                    <p className="mt-3.5 text-[13px] leading-relaxed text-white/85">
                      {pillar.body}
                    </p>
                  </div>
                </motion.div>
              </ScrollReveal>
            );
          })}
        </div>

        {/* 4-Column Optical Benchmarks Strip */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 pt-6 border-t border-white/15">
          {OPTICAL_BENCHMARKS.map((item, idx) => (
            <ScrollReveal key={item.label} delay={0.12 + idx * 0.06} yOffset={16}>
              <div className="space-y-1">
                <p className="font-serif text-[26px] sm:text-[30px] text-[#F7F1E9] tabular-nums leading-none">
                  {item.metric}
                </p>
                <p className="text-[12px] font-medium text-white pt-1">{item.label}</p>
                <p className="text-[11px] text-white/70">{item.detail}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
};
