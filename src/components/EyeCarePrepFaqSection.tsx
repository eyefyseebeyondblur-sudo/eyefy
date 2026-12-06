import React, { useState } from 'react';
import { ArrowRight, Check, ChevronDown } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

interface EyeCarePrepFaqSectionProps {
  onContinueTest: () => void;
}

const PREP_CHECKLIST = [
  {
    id: 'distance',
    title: 'Maintain 50 – 65 cm Distance',
    detail: 'Sit at comfortable arm’s length with your screen centered at eye level.',
  },
  {
    id: 'brightness',
    title: 'Set Screen Brightness Above 75%',
    detail: 'Higher contrast keeps fine optotype strokes sharp without eye strain.',
  },
  {
    id: 'lighting',
    title: 'Reduce Direct Glare Behind You',
    detail: 'Avoid bright window reflections on glass displays while reading letters.',
  },
  {
    id: 'monocular',
    title: 'Cover One Eye Gently Without Pressing',
    detail: 'Use a clean card or cupped palm so neither eye squints during checks.',
  },
];

const VIEWING_PRESETS = [
  { device: 'Desktop / Laptop', distance: '50 – 65 cm' },
  { device: 'Tablet Display', distance: '45 – 55 cm' },
  { device: 'Mobile Phone', distance: '35 – 42 cm' },
];

const OPTICAL_FAQS = [
  {
    id: 'accuracy',
    question: 'How does the EYEFY online check compare with a clinic exam?',
    answer:
      'EYEFY provides a calibrated preliminary acuity, duochrome focal balance, and astigmatic meridian screening from home. It prepares you with clear clarity ranges and optical recommendations, while a licensed optometrist performs full prescription refraction.',
  },
  {
    id: 'glasses',
    question: 'Should I keep my current glasses or contact lenses on?',
    answer:
      'You may test bare-eyed to gauge your natural baseline clarity, or wear your everyday lenses to check whether your current optical correction still feels sharp at normal reading and viewing distances.',
  },
  {
    id: 'included',
    question: 'What is included after unlocking the screening?',
    answer:
      'You receive guided right-eye and left-eye Snellen/LogMAR steps, chromatic duochrome balance, clock-dial astigmatism orientation, and an immediate summary showing your estimated visual profile and recommended lens index.',
  },
  {
    id: 'duration',
    question: 'How long does the calibration and screening take?',
    answer:
      'Card calibration and both monocular eye checks typically take 3 to 5 minutes in a quiet, evenly lit room. There are no timers rushing your visual decisions.',
  },
  {
    id: 'devices',
    question: 'Can I complete the vision check on a phone, tablet, or laptop?',
    answer:
      'Yes. You calibrate screen pixel density with any standard payment or ID card slider so optotype sizes stay geometrically true across mobile, tablet, and desktop displays.',
  },
  {
    id: 'index-choice',
    question: 'Which lens index should I choose if my screening shows ±2.00 D or higher?',
    answer:
      'Higher refractive powers benefit from thin high-index 1.60 or ultra-thin 1.67 aspheric lenses paired with 7-layer anti-reflective and UV400 coatings to eliminate edge distortion and reduce weight.',
  },
  {
    id: 'privacy',
    question: 'Are my vision screening responses kept private?',
    answer:
      'Yes. Your eye test inputs and clarity summary remain inside your browser session and are not published or shared with third-party advertisers.',
  },
];

export const EyeCarePrepFaqSection: React.FC<EyeCarePrepFaqSectionProps> = ({
  onContinueTest,
}) => {
  const [checkedIds, setCheckedIds] = useState<string[]>(['distance']);
  const [openFaqId, setOpenFaqId] = useState<string | null>('accuracy');

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((entry) => entry !== id) : [...prev, id]
    );
  };

  return (
    <section
      aria-labelledby="eyecare-prep-faq-heading"
      className="py-14 sm:py-16 lg:py-[80px] bg-[#FAF6F0] border-b border-[#E5DBCF]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          {/* Left: Interactive Room Readiness Checklist */}
          <ScrollReveal yOffset={24} showSweep className="lg:col-span-5 flex">
            <div className="w-full bg-[#F7F1E9] border border-[#D8CEC0] p-6 sm:p-8 flex flex-col justify-between space-y-6 shadow-sm">
            <div className="space-y-5">
              <div className="space-y-3 pb-4 border-b border-[#E5DBCF]">
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <p className="text-[11px] tracking-[0.2em] uppercase text-[#9F8354] font-medium">
                      Pre-Test Preparation
                    </p>
                    <h2
                      id="eyecare-prep-faq-heading"
                      className="mt-1.5 font-serif text-[26px] sm:text-[28px] leading-[1.15] text-[#111111] font-normal"
                    >
                      Room Readiness Checklist
                    </h2>
                  </div>
                  <span className="text-[11px] tracking-[0.14em] uppercase text-[#5C544B] tabular-nums whitespace-nowrap shrink-0">
                    {checkedIds.length} / {PREP_CHECKLIST.length} Ready
                  </span>
                </div>
                <div className="h-0.5 w-full bg-[#E5DBCF] overflow-hidden">
                  <div
                    className="h-full w-full origin-left bg-[#9F8354] transition-transform duration-200"
                    style={{
                      transform: `scaleX(${checkedIds.length / PREP_CHECKLIST.length})`,
                    }}
                  />
                </div>
              </div>

              <div className="divide-y divide-[#E5DBCF] border-b border-[#E5DBCF]">
                {PREP_CHECKLIST.map((step) => {
                  const isChecked = checkedIds.includes(step.id);
                  return (
                    <button
                      key={step.id}
                      type="button"
                      role="checkbox"
                      aria-checked={isChecked}
                      onClick={() => toggleCheck(step.id)}
                      className={`w-full min-h-[44px] text-left py-3.5 px-2.5 flex items-start gap-3 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B69A68] ${
                        isChecked ? 'bg-white/70' : 'hover:bg-white/40'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 w-4 h-4 border flex items-center justify-center shrink-0 transition-colors duration-200 ${
                          isChecked
                            ? 'bg-[#111111] border-[#111111] text-[#D6C2A0]'
                            : 'bg-white border-[#C8BEB0]'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3" strokeWidth={2.2} />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-medium text-[#111111]">
                          {step.title}
                        </span>
                        <span className="block mt-0.5 text-[12px] text-[#5C544B] leading-relaxed">
                          {step.detail}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-5 pt-1">
              {/* Calibrated Device Distance Matrix */}
              <div>
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#9F8354] mb-3">
                  Calibrated Viewing Distances
                </p>
                <div className="grid grid-cols-3 divide-x divide-[#E5DBCF] border border-[#E5DBCF] bg-white/60 text-center">
                  {VIEWING_PRESETS.map((preset) => (
                    <div key={preset.device} className="px-2 py-2.5">
                      <p className="text-[11px] text-[#777067] truncate">{preset.device}</p>
                      <p className="mt-0.5 text-[12px] font-medium text-[#111111] tabular-nums">
                        {preset.distance}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onContinueTest}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#111111] hover:bg-[#2A2622] text-[#F7F1E9] text-[11px] tracking-[0.2em] uppercase font-medium transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B69A68]"
              >
                <span>Continue to Vision Check</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#D6C2A0]" strokeWidth={1.6} />
              </button>
            </div>
            </div>
          </ScrollReveal>

          {/* Right: Optical FAQ Accordion */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <ScrollReveal delay={0.06} yOffset={20}>
              <div className="pb-4 border-b border-[#E5DBCF]">
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#9F8354] font-medium">
                  Atelier Consultation &amp; Guidance
                </p>
                <h3 className="mt-1.5 font-serif text-[28px] sm:text-[32px] leading-[1.15] text-[#111111] font-normal">
                  Guidance Before Your Screening
                </h3>
              </div>
            </ScrollReveal>

            <div className="flex-1 divide-y divide-[#E5DBCF] border-b border-[#E5DBCF]">
              {OPTICAL_FAQS.map((faq, idx) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <ScrollReveal key={faq.id} delay={0.08 + idx * 0.045} yOffset={14}>
                    <div>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqId((prev) => (prev === faq.id ? null : faq.id))}
                        className="w-full min-h-[56px] py-4 sm:py-[18px] flex items-center justify-between gap-4 text-left group focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B69A68]"
                      >
                        <span className="font-serif text-[19px] sm:text-[21px] leading-snug text-[#111111] group-hover:text-[#7A613A] transition-colors duration-200">
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#9F8354] shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          strokeWidth={1.6}
                        />
                      </button>
                      <div
                        className={`grid transition-[grid-template-rows] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <p className="pb-5 pr-8 text-[13px] sm:text-[14px] leading-relaxed text-[#5C544B]">
                            {faq.answer}
                          </p>
                        </div>
                      </div>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
