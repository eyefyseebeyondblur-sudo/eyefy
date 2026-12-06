import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Eye, Monitor, Ruler, ShieldCheck, X } from 'lucide-react';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

interface EyeTestGuideModalProps {
  open: boolean;
  onClose: () => void;
  onStartTest: () => void;
}

const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const GUIDE_STEPS = [
  {
    number: '01.',
    icon: ShieldCheck,
    title: 'Unlock the Vision Screening',
    detail:
      'Click "Continue the Test" or "Begin Eye Test" on the page, complete the ₹29 UPI verification (or enter your Transaction ID / special code), and the calibrated test workspace opens right away.',
  },
  {
    number: '02.',
    icon: Ruler,
    title: 'Calibrate Your Screen & Distance',
    detail:
      'Match the on-screen card slider to any standard bank or ID card so letter sizes match true physical millimeters, then sit 50–65 cm away (comfortable arm’s length) with display brightness above 75%.',
  },
  {
    number: '03.',
    icon: Eye,
    title: 'Test Right Eye, Then Left Eye',
    detail:
      'Gently cover your left eye with a cupped palm (never press on the eyelid) to test your Right Eye (OD) clarity and red-green duochrome balance, then switch to cover your right eye and repeat for Left Eye (OS).',
  },
  {
    number: '04.',
    icon: Monitor,
    title: 'Review Your Clarity Report',
    detail:
      'Once both eyes are checked, your instant summary displays Right and Left Sphere (SPH), Cylinder (CYL), Axis orientation, and recommended lens index to share with an optometrist.',
  },
];

const QUICK_TIPS = [
  { label: 'Room Light', value: 'Soft even indoor light without glare behind you' },
  { label: 'Glasses Wear', value: 'Test bare-eyed for baseline or with current lenses' },
  { label: 'Duration', value: 'Takes about 2–3 unhurried minutes on phone or laptop' },
];

export const EyeTestGuideModal: React.FC<EyeTestGuideModalProps> = ({
  open,
  onClose,
  onStartTest,
}) => {
  const shouldReduceMotion = useReducedMotion();
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="eyefy-header-guide-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="eyefy-guide-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.01 : 0.28, ease: EDITORIAL_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <motion.div
            key="eyefy-header-guide-panel"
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
            className="relative w-full max-w-[680px] bg-[#F7F1E9] text-[#111111] border border-[#D6C2A0] shadow-2xl overflow-hidden my-auto"
          >
            {/* Top Champagne Sweep */}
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
                  Step-by-Step Guide
                </p>
                <h2
                  id="eyefy-guide-modal-title"
                  className="mt-1 font-serif text-[22px] sm:text-[26px] font-normal text-white leading-tight"
                >
                  How to Test Your Eyes on EYEFY
                </h2>
              </motion.div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close eye test guide"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center -mr-1 text-white/75 hover:text-white border border-white/15 hover:border-white/35 transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.6} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-7 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {GUIDE_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  return (
                    <motion.div
                      key={step.number}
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
                      className="bg-[#FAF6F0] border border-[#E5DBCF] hover:border-[#D6C2A0] p-5 flex flex-col justify-between transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#E5DBCF]">
                          <span className="font-serif text-[19px] text-[#9F8354] tabular-nums">
                            {step.number}
                          </span>
                          <Icon className="w-4 h-4 text-[#9F8354]" strokeWidth={1.5} />
                        </div>
                        <h3 className="font-serif text-[19px] text-[#111111] font-normal leading-snug">
                          {step.title}
                        </h3>
                        <p className="mt-2 text-[12.5px] leading-relaxed text-[#5C544B]">
                          {step.detail}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Quick Environment Notes */}
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: shouldReduceMotion ? 0.01 : 0.4,
                  delay: shouldReduceMotion ? 0 : 0.36,
                  ease: EDITORIAL_EASE,
                }}
                className="grid grid-cols-1 sm:grid-cols-3 border-t border-l border-[#E5DBCF]"
              >
                {QUICK_TIPS.map((tip) => (
                  <div
                    key={tip.label}
                    className="p-3.5 border-r border-b border-[#E5DBCF] bg-white/70"
                  >
                    <p className="text-[10px] tracking-[0.16em] uppercase text-[#9F8354] font-medium">
                      {tip.label}
                    </p>
                    <p className="mt-1 text-[12px] text-[#111111] leading-snug">{tip.value}</p>
                  </div>
                ))}
              </motion.div>

              {/* Footer Actions */}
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
                  onClick={onClose}
                  className="min-h-[44px] px-5 border border-[#D6C2A0] bg-[#FAF6F0] hover:border-[#111111] text-[#111111] text-[11px] tracking-[0.18em] uppercase transition-colors whitespace-nowrap"
                >
                  Close Guide
                </button>

                <button
                  type="button"
                  onClick={onStartTest}
                  className="min-h-[44px] px-6 bg-[#111111] hover:bg-[#2A2622] text-[#F7F1E9] text-[11px] tracking-[0.18em] uppercase font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <span>Begin Eye Test</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#D6C2A0]" strokeWidth={1.6} />
                </button>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
