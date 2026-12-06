import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  HelpCircle,
  Monitor,
  Ruler,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

interface OnlineEyeTestViewProps {
  onBack: () => void;
}

const EYE_TEST_PAGE_SRC =
  '/assets/aistudio/eyefy_screen_based_refractive_power_estimation__5__91ae52c1.html';

const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const TEST_INSTRUCTIONS = [
  {
    step: '01.',
    icon: Ruler,
    title: 'Calibrate Screen & Distance',
    description:
      'Adjust the on-screen card slider to match any standard bank or ID card, then sit about 50–65 cm (an arm’s length) from your screen at >75% brightness.',
  },
  {
    step: '02.',
    icon: Eye,
    title: 'Test One Eye at a Time',
    description:
      'Gently cup your palm over your left eye without pressing the eyelid to test your Right Eye (OD) first, then switch and repeat for your Left Eye (OS).',
  },
  {
    step: '03.',
    icon: Sparkles,
    title: 'Answer Without Squinting',
    description:
      'Read the letters and compare the red-green clarity steps naturally without squinting so your estimated visual profile reflects everyday sight.',
  },
  {
    step: '04.',
    icon: Monitor,
    title: 'Review Your Screening Summary',
    description:
      'After completing both eyes, review your estimated Sphere (SPH), Cylinder (CYL), Axis, and suggested optical guidance.',
  },
];

export const OnlineEyeTestView: React.FC<OnlineEyeTestViewProps> = ({ onBack }) => {
  const [frameHeight, setFrameHeight] = useState<number>(680);
  const [showDisclaimerModal, setShowDisclaimerModal] = useState<boolean>(true);
  const shouldReduceMotion = useReducedMotion();
  useBodyScrollLock(showDisclaimerModal);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; height?: unknown } | null;
      if (
        data &&
        data.type === 'eyefy-test-height' &&
        typeof data.height === 'number' &&
        Number.isFinite(data.height) &&
        data.height >= 300
      ) {
        setFrameHeight(Math.ceil(data.height));
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    if (!showDisclaimerModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowDisclaimerModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showDisclaimerModal]);

  return (
    <section className="bg-[#F7F1E9] text-[#111111]">
      <div className="bg-[#FAF6F0] border-b border-[#D8CEC0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase text-[#5C544B] hover:text-[#111111] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Back to Showcase</span>
          </button>

          <div className="flex items-center gap-3 sm:gap-4">
            <span className="hidden sm:inline text-[11px] tracking-[0.2em] uppercase text-[#9F8354] font-medium">
              EYEFY Refractive Power Estimation
            </span>
            <button
              type="button"
              onClick={() => setShowDisclaimerModal(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D8CEC0] bg-white hover:border-[#111111] text-[10px] tracking-[0.16em] uppercase text-[#111111] transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#9F8354]" strokeWidth={1.6} />
              <span>How to Test &amp; Disclaimer</span>
            </button>
          </div>
        </div>
      </div>

      <iframe
        src={EYE_TEST_PAGE_SRC}
        title="EYEFY Screen-Based Refractive Power Estimation"
        style={{ height: `${frameHeight}px` }}
        className="w-full border-0 block bg-[#F7F1E9]"
      />

      <AnimatePresence>
        {showDisclaimerModal && (
          <motion.div
            key="eyefy-test-guide-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="eyefy-test-start-disclaimer-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0.01 : 0.28, ease: EDITORIAL_EASE }}
            onClick={() => setShowDisclaimerModal(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          >
            <motion.div
              key="eyefy-test-guide-panel"
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 24, scale: 0.98 }
              }
              animate={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 1, y: 0, scale: 1 }
              }
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 14, scale: 0.985 }
              }
              transition={{ duration: shouldReduceMotion ? 0.01 : 0.44, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[660px] bg-[#FAF6F0] text-[#111111] border border-[#D6C2A0] shadow-2xl overflow-hidden my-auto"
            >
              {/* Top Champagne Loading Sweep */}
              {!shouldReduceMotion && (
                <motion.div
                  aria-hidden="true"
                  initial={{ scaleX: 0, opacity: 0.95 }}
                  animate={{ scaleX: 1, opacity: [0.95, 0.95, 0] }}
                  transition={{
                    duration: 0.9,
                    times: [0, 0.68, 1],
                    ease: EDITORIAL_EASE,
                  }}
                  style={{ originX: 0 }}
                  className="pointer-events-none absolute top-0 left-0 right-0 z-20 h-[2px] bg-gradient-to-r from-[#9F8354] via-[#D6C2A0] to-transparent"
                />
              )}

              {/* Header */}
              <div className="flex items-start justify-between gap-4 px-6 py-5 bg-[#111111] text-white border-b border-white/10">
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: shouldReduceMotion ? 0.01 : 0.38,
                    delay: shouldReduceMotion ? 0 : 0.06,
                    ease: EDITORIAL_EASE,
                  }}
                >
                  <p className="text-[10px] tracking-[0.22em] uppercase text-[#D6C2A0]">
                    Payment Verified · Before You Begin
                  </p>
                  <h2
                    id="eyefy-test-start-disclaimer-title"
                    className="mt-1 font-serif text-[22px] sm:text-[25px] font-normal text-white leading-tight"
                  >
                    How to Test Your Eyes With Us
                  </h2>
                </motion.div>
                <button
                  type="button"
                  onClick={() => setShowDisclaimerModal(false)}
                  aria-label="Close guide and start eye test"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center -mr-1 text-white/75 hover:text-white border border-white/15 hover:border-white/35 transition-colors"
                >
                  <X className="w-4 h-4" strokeWidth={1.6} />
                </button>
              </div>

              {/* Body */}
              <div className="p-5 sm:p-6 space-y-5">
                {/* 4-Step Guide with Smooth Staggered Entrance */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {TEST_INSTRUCTIONS.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <motion.div
                        key={item.step}
                        initial={
                          shouldReduceMotion
                            ? false
                            : { opacity: 0, y: 12, scale: 0.988 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                        transition={{
                          duration: shouldReduceMotion ? 0.01 : 0.4,
                          delay: shouldReduceMotion ? 0 : 0.08 + idx * 0.06,
                          ease: EDITORIAL_EASE,
                        }}
                        className="bg-white border border-[#E5DBCF] hover:border-[#D6C2A0] p-4 flex flex-col justify-between transition-colors"
                      >
                        <div>
                          <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[#EFE8DE]">
                            <span className="font-serif text-[17px] text-[#9F8354] tabular-nums">
                              {item.step}
                            </span>
                            <Icon className="w-4 h-4 text-[#9F8354]" strokeWidth={1.5} />
                          </div>
                          <h3 className="font-serif text-[17px] text-[#111111] font-normal leading-snug">
                            {item.title}
                          </h3>
                          <p className="mt-1.5 text-[12px] leading-relaxed text-[#5C544B]">
                            {item.description}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Screening Disclaimer */}
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: shouldReduceMotion ? 0.01 : 0.4,
                    delay: shouldReduceMotion ? 0 : 0.36,
                    ease: EDITORIAL_EASE,
                  }}
                  className="bg-[#EFE8DE] border border-[#D8CEC0] p-4 flex items-start gap-3"
                >
                  <ShieldAlert className="w-4 h-4 text-[#9F8354] shrink-0 mt-0.5" strokeWidth={1.7} />
                  <div className="text-[12px] leading-relaxed text-[#5C544B]">
                    <p className="text-[10px] tracking-[0.18em] uppercase text-[#111111] font-semibold mb-1">
                      Vision Screening Disclaimer
                    </p>
                    EYEFY’s online test provides a preliminary screen-based clarity and refractive
                    estimate for personal optical guidance. It is not a medical diagnosis and does not
                    replace a comprehensive in-person exam by a licensed optometrist or
                    ophthalmologist—please seek clinical care promptly if you experience sudden vision
                    changes, eye pain, or persistent blur.
                  </div>
                </motion.div>

                {/* Action Footer */}
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: shouldReduceMotion ? 0.01 : 0.35,
                    delay: shouldReduceMotion ? 0 : 0.42,
                    ease: EDITORIAL_EASE,
                  }}
                  className="pt-2 border-t border-[#E5DBCF] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={onBack}
                    className="min-h-[44px] px-5 border border-[#D8CEC0] bg-white hover:border-[#111111] text-[#5C544B] hover:text-[#111111] text-[11px] tracking-[0.18em] uppercase transition-colors"
                  >
                    Back to Home
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDisclaimerModal(false)}
                    className="min-h-[44px] px-6 bg-[#111111] hover:bg-[#2A2622] text-[#F7F1E9] text-[11px] tracking-[0.18em] uppercase font-medium inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
                  >
                    <span>I Understand · Start Eye Test</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#D6C2A0]" strokeWidth={1.6} />
                  </button>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
