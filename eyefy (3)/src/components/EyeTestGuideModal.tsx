import React, { useEffect } from 'react';
import { ArrowRight, Eye, Monitor, Ruler, ShieldCheck, X } from 'lucide-react';

interface EyeTestGuideModalProps {
  open: boolean;
  onClose: () => void;
  onStartTest: () => void;
}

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

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="eyefy-guide-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[680px] bg-[#F7F1E9] text-[#111111] border border-[#D6C2A0] shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 bg-[#111111] text-white border-b border-white/10">
          <div>
            <p className="text-[10px] tracking-[0.22em] uppercase text-[#D6C2A0]">
              Step-by-Step Guide
            </p>
            <h2
              id="eyefy-guide-modal-title"
              className="mt-1 font-serif text-[22px] sm:text-[26px] font-normal text-white leading-tight"
            >
              How to Test Your Eyes on EYEFY
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close eye test guide"
            className="p-2 -mr-1 text-white/75 hover:text-white border border-white/15 hover:border-white/35 transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {GUIDE_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="bg-[#FAF6F0] border border-[#E5DBCF] p-5 flex flex-col justify-between"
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
                </div>
              );
            })}
          </div>

          {/* Quick Environment Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-l border-[#E5DBCF]">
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
          </div>

          {/* Footer Actions */}
          <div className="pt-2 border-t border-[#E5DBCF] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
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
          </div>
        </div>
      </div>
    </div>
  );
};
