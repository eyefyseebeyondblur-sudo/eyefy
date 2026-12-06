import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import atelierBgImg from '../assets/images/hero_atelier_luxury_bg_1796057813601.jpg';
import glassesChassisImg from '../assets/images/hero_eyefy_macro_chassis.png';
import glassesArmLeftImg from '../assets/images/hero_eyefy_macro_arm_left.png';
import glassesArmRightImg from '../assets/images/hero_eyefy_macro_arm_right.png';

interface HeroSectionProps {
  onContinueTest?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onContinueTest }) => {
  const prefersReducedMotion = useReducedMotion();
  const [frameOpen, setFrameOpen] = useState(false);
  const [scrollPhase, setScrollPhase] = useState<'open' | 'folded' | 'popped'>('open');
  const [isHovered, setIsHovered] = useState(false);
  const lastScrollY = useRef(0);
  const settleTimer = useRef<number | null>(null);
  const rafId = useRef<number | null>(null);

  // Opening choreography when the website loads
  useEffect(() => {
    const t = window.setTimeout(() => {
      setFrameOpen(true);
      setScrollPhase('open');
    }, 80);
    return () => window.clearTimeout(t);
  }, []);

  // RAF-throttled scroll-reactive unfolding + subtle elevation on scroll up
  useEffect(() => {
    lastScrollY.current = window.scrollY;

    const processScroll = () => {
      rafId.current = null;
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY.current;

      if (Math.abs(delta) > 6) {
        if (delta < 0) {
          setFrameOpen(true);
          setScrollPhase((prev) => (prev === 'popped' ? prev : 'popped'));
        } else if (currentY > 40) {
          setScrollPhase((prev) => (prev === 'folded' ? prev : 'folded'));
        }
        lastScrollY.current = currentY;
      }

      if (settleTimer.current !== null) {
        window.clearTimeout(settleTimer.current);
      }
      settleTimer.current = window.setTimeout(() => {
        if (window.scrollY <= 16) {
          setFrameOpen(true);
          setScrollPhase((prev) => (prev === 'open' ? prev : 'open'));
        }
      }, 650);
    };

    const handleScroll = () => {
      if (rafId.current === null) {
        rafId.current = window.requestAnimationFrame(processScroll);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId.current !== null) {
        window.cancelAnimationFrame(rafId.current);
      }
      if (settleTimer.current !== null) {
        window.clearTimeout(settleTimer.current);
      }
    };
  }, []);

  const isExpanded = prefersReducedMotion || (frameOpen && scrollPhase !== 'folded');
  const isPopped = !prefersReducedMotion && scrollPhase === 'popped';

  // Smooth compositor scale across open, scroll-up elevation, and hover states
  const frameScale = prefersReducedMotion
    ? 1
    : isPopped
    ? isHovered
      ? 1.15
      : 1.12
    : isExpanded
    ? isHovered
      ? 1.09
      : 1.03
    : 0.92;

  const frameY = prefersReducedMotion
    ? 0
    : isPopped
    ? -14
    : isExpanded
    ? isHovered
      ? -6
      : 0
    : 10;

  return (
    <section
      aria-label="EYEFY Precision Optical Showcase"
      className="relative w-full overflow-hidden bg-[#EFE8DE] border-b border-[#E5DBCF]"
    >
      {/* Enhanced Editorial Parisian Atelier Background */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
        <img
          src={atelierBgImg}
          alt=""
          loading="eager"
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-bottom"
        />
        {/* Gentle daylight scrim preserving organic texture while keeping headline contrast crisp */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#F7F1E9]/45 via-[#F7F1E9]/10 to-transparent" />
      </div>

      <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 pt-10 pb-[52px] sm:pt-14 sm:pb-[64px] lg:pt-16 lg:pb-[70px] min-h-[580px] sm:min-h-[660px] flex flex-col items-center justify-end text-center">
        {/* Synchronized Headline: Smooth compositor reveal without layout-thrashing letterSpacing or remount flicker */}
        <motion.div
          initial={
            prefersReducedMotion
              ? false
              : { opacity: 0, y: 14, scale: 0.985 }
          }
          animate={
            prefersReducedMotion
              ? { opacity: 1, y: 0, scale: 1 }
              : isPopped
              ? {
                  opacity: 1,
                  y: -6,
                  scale: 1.03,
                }
              : isExpanded
              ? {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                }
              : {
                  opacity: 0.78,
                  y: 6,
                  scale: 0.975,
                }
          }
          transition={{
            duration: 0.62,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="w-full max-w-[580px] mx-auto flex flex-col items-center"
        >
          <h1 className="font-serif text-[32px] sm:text-[44px] lg:text-[52px] tracking-[0.08em] leading-[1.1] font-normal text-[#111111] uppercase">
            SEE BEYOND THE BLUR
          </h1>

          {/* Expanding Champagne Hairline Rule */}
          <motion.div
            aria-hidden="true"
            initial={prefersReducedMotion ? false : { scaleX: 0.15, opacity: 0 }}
            animate={
              prefersReducedMotion
                ? { scaleX: 1, opacity: 1 }
                : isExpanded
                ? { scaleX: 1, opacity: 1 }
                : { scaleX: 0.4, opacity: 0.45 }
            }
            transition={{ duration: 0.68, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 h-[1px] w-44 sm:w-60 bg-gradient-to-r from-transparent via-[#9F8354] to-transparent origin-center"
          />
        </motion.div>

        {/* Photorealistic Front-Only Macro Optical Frame Aligned Above the Travertine Ledge */}
        <div
          className="mt-6 sm:mt-10 w-full max-w-[440px] sm:max-w-[540px] flex flex-col items-center justify-center relative"
          style={{ perspective: '1200px' }}
        >
          {/* Main 3D Zoom & Unfolding Assembly (Front Orientation Only) */}
          <motion.div
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, scale: 0.88, y: 18, rotateX: 8 }
            }
            animate={{
              opacity: isExpanded ? 1 : 0.94,
              scale: frameScale,
              y: frameY,
              rotateX: prefersReducedMotion ? 0 : isPopped ? -3 : isExpanded ? 0 : 6,
              rotateY: prefersReducedMotion ? 0 : isHovered ? -2.2 : 0,
            }}
            transition={{
              type: 'spring',
              stiffness: 180,
              damping: 22,
              mass: 0.9,
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={() => {
              setFrameOpen(true);
              setScrollPhase((prev) => (prev === 'popped' ? 'open' : 'popped'));
            }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative w-full aspect-[1376/768] cursor-pointer select-none"
          >
            {/* Left Hinged Temple Arm */}
            <motion.div
              aria-hidden="true"
              initial={prefersReducedMotion ? false : { rotateY: 78, opacity: 0.5 }}
              animate={
                prefersReducedMotion
                  ? { rotateY: 0, opacity: 1 }
                  : isExpanded
                  ? { rotateY: 0, opacity: 1 }
                  : { rotateY: 76, opacity: 0.5 }
              }
              transition={{
                type: 'spring',
                stiffness: 160,
                damping: 20,
                delay: isExpanded ? 0.06 : 0,
              }}
              style={{
                transformOrigin: '9.5% 32%',
                transformStyle: 'preserve-3d',
              }}
              className="absolute inset-0 pointer-events-none"
            >
              <img
                src={glassesArmLeftImg}
                alt=""
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain contrast-[1.05] saturate-[1.06] brightness-[1.01] drop-shadow-[0_10px_14px_rgba(17,17,17,0.12)]"
              />
            </motion.div>

            {/* Right Hinged Temple Arm */}
            <motion.div
              aria-hidden="true"
              initial={prefersReducedMotion ? false : { rotateY: -78, opacity: 0.5 }}
              animate={
                prefersReducedMotion
                  ? { rotateY: 0, opacity: 1 }
                  : isExpanded
                  ? { rotateY: 0, opacity: 1 }
                  : { rotateY: -76, opacity: 0.5 }
              }
              transition={{
                type: 'spring',
                stiffness: 160,
                damping: 20,
                delay: isExpanded ? 0.06 : 0,
              }}
              style={{
                transformOrigin: '90.5% 32%',
                transformStyle: 'preserve-3d',
              }}
              className="absolute inset-0 pointer-events-none"
            >
              <img
                src={glassesArmRightImg}
                alt=""
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain contrast-[1.05] saturate-[1.06] brightness-[1.01] drop-shadow-[0_10px_14px_rgba(17,17,17,0.12)]"
              />
            </motion.div>

            {/* Subtle Anti-Reflective Clear Glass Reflections Clipped Strictly Inside Lens Openings */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1376 768"
              className="absolute inset-0 w-full h-full pointer-events-none z-[5]"
            >
              <defs>
                <linearGradient id="lens-glass-tint" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                  <stop offset="38%" stopColor="#F5FBF8" stopOpacity="0.06" />
                  <stop offset="72%" stopColor="#E6F4EE" stopOpacity="0.04" />
                  <stop offset="100%" stopColor="#E6EEF4" stopOpacity="0.14" />
                </linearGradient>
                <linearGradient id="lens-ar-sweep" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                  <stop offset="44%" stopColor="#FFFFFF" stopOpacity="0.46" />
                  <stop offset="56%" stopColor="#D6C2A0" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="lens-crystal-sheen" x1="0%" y1="0%" x2="80%" y2="60%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
                  <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.04" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </linearGradient>
                <clipPath id="photo-lens-l">
                  <path d="M168 205 C255 186 445 186 565 205 C598 214 612 246 604 295 L562 480 C545 544 495 572 395 572 C292 572 215 540 190 480 L152 290 C144 244 148 214 168 205 Z" />
                </clipPath>
                <clipPath id="photo-lens-r">
                  <path d="M1208 205 C1121 186 931 186 811 205 C778 214 764 246 772 295 L814 480 C831 544 881 572 981 572 C1084 572 1161 540 1186 480 L1224 290 C1232 244 1228 214 1208 205 Z" />
                </clipPath>
              </defs>

              <path
                d="M168 205 C255 186 445 186 565 205 C598 214 612 246 604 295 L562 480 C545 544 495 572 395 572 C292 572 215 540 190 480 L152 290 C144 244 148 214 168 205 Z"
                fill="url(#lens-glass-tint)"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1.5"
              />
              <path
                d="M1208 205 C1121 186 931 186 811 205 C778 214 764 246 772 295 L814 480 C831 544 881 572 981 572 C1084 572 1161 540 1186 480 L1224 290 C1232 244 1228 214 1208 205 Z"
                fill="url(#lens-glass-tint)"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1.5"
              />
              <path
                d="M178 218 C255 202 380 200 470 208 C355 232 245 280 185 352 L166 286 C160 250 164 226 178 218 Z"
                fill="url(#lens-crystal-sheen)"
              />
              <path
                d="M826 218 C905 202 1030 200 1120 208 C1005 232 895 280 835 352 L816 286 C810 250 814 226 826 218 Z"
                fill="url(#lens-crystal-sheen)"
              />

              {!prefersReducedMotion && (
                <>
                  <g clipPath="url(#photo-lens-l)">
                    <motion.rect
                      x="-220"
                      y="110"
                      width="175"
                      height="560"
                      transform="rotate(24 380 380)"
                      fill="url(#lens-ar-sweep)"
                      initial={{ x: -220 }}
                      animate={{ x: 740 }}
                      transition={{ duration: 0.9, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </g>
                  <g clipPath="url(#photo-lens-r)">
                    <motion.rect
                      x="540"
                      y="110"
                      width="175"
                      height="560"
                      transform="rotate(24 995 380)"
                      fill="url(#lens-ar-sweep)"
                      initial={{ x: 540 }}
                      animate={{ x: 1420 }}
                      transition={{ duration: 0.9, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </g>
                </>
              )}
            </svg>

            {/* Macro Photorealistic Matte-Black Frame PNG Cutout */}
            <img
              src={glassesChassisImg}
              alt="Photorealistic matte-black rectangular optical glasses with clear anti-reflective lenses and brushed champagne-rose hinges"
              loading="eager"
              decoding="async"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              className="relative z-10 w-full h-full object-contain contrast-[1.06] saturate-[1.08] brightness-[1.01] drop-shadow-[0_18px_26px_rgba(17,17,17,0.22)] pointer-events-none"
            />
          </motion.div>

          {/* Grounded Contact Shadow Resting Directly on the Honed Travertine Ledge */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? { scaleX: 1, opacity: 0.28 }
                : isPopped
                ? { scaleX: 1.12, opacity: 0.16, y: 8 }
                : isExpanded
                ? { scaleX: isHovered ? 1.07 : 1, opacity: 0.26, y: 1 }
                : { scaleX: 0.88, opacity: 0.34, y: -3 }
            }
            transition={{ type: 'spring', stiffness: 190, damping: 22 }}
            className="-mt-6 sm:-mt-8 h-3.5 w-[74%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(20,17,14,0.46)_0%,rgba(20,17,14,0)_74%)] blur-[3px] pointer-events-none"
          />
        </div>

        {onContinueTest && (
          <button
            type="button"
            onClick={onContinueTest}
            className="mt-3 sm:mt-5 min-h-[44px] inline-flex items-center gap-2.5 px-7 py-2.5 bg-[#111111] text-[#F7F1E9] text-[11px] tracking-[0.22em] uppercase hover:bg-[#2A2622] transition-colors whitespace-nowrap shrink-0 shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B69A68]"
          >
            <span>CONTINUE THE TEST</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#D6C2A0]" strokeWidth={1.6} />
          </button>
        )}
      </div>
    </section>
  );
};
