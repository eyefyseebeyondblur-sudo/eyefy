import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

interface OpticalDetailsSectionProps {
  onContinueTest: () => void;
}

const ACUITY_REFERENCE_ROWS = [
  {
    snellen: '6 / 6',
    logmar: '0.00',
    powerRange: '0.00 to -0.25 D',
    clarityProfile: 'Full sharp distance resolution',
    guidance: 'Maintain routine annual eye checkups and UV400 outdoor protection.',
  },
  {
    snellen: '6 / 9',
    logmar: '0.18',
    powerRange: '-0.50 to -0.75 D',
    clarityProfile: 'Mild night or road-sign softening',
    guidance: 'Consider thin anti-reflective lenses for night driving and extended screens.',
  },
  {
    snellen: '6 / 12',
    logmar: '0.30',
    powerRange: '-1.00 to -1.50 D',
    clarityProfile: 'Noticeable distance blur & squinting',
    guidance: 'Full optometrist refraction recommended for daily optical correction.',
  },
  {
    snellen: '6 / 18 – 6 / 24',
    logmar: '0.48 – 0.60',
    powerRange: '-1.75 to -3.00 D',
    clarityProfile: 'Clear near focus, blurred room details',
    guidance: 'High-index 1.60 thin aspheric optics preserve edge clarity and lightness.',
  },
  {
    snellen: '6 / 36+',
    logmar: '0.78+',
    powerRange: '-3.25 to -6.00+ D',
    clarityProfile: 'Strong distance blur beyond arm’s reach',
    guidance: 'Ultra-thin 1.67 aspheric lenses keep rim thickness minimal and balanced.',
  },
];

export const OpticalDetailsSection: React.FC<OpticalDetailsSectionProps> = ({
  onContinueTest,
}) => {
  const prefersReducedMotion = useReducedMotion();
  return (
    <section
      aria-labelledby="optical-details-heading"
      className="py-14 sm:py-16 lg:py-[84px] bg-[#F7F1E9] border-b border-[#E5DBCF]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12 space-y-10 sm:space-y-12">
        {/* Section Header */}
        <ScrollReveal yOffset={20}>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E5DBCF]">
            <div className="max-w-2xl">
              <h2
                id="optical-details-heading"
                className="font-serif text-[28px] sm:text-[34px] lg:text-[40px] leading-[1.14] text-[#111111] font-normal"
              >
                Refractive Screening Guide &amp; Optical Architecture
              </h2>
              <p className="mt-3 text-[14px] sm:text-[15px] text-[#5C544B] leading-relaxed">
                Calibrated reference standards explaining how Snellen acuity rows map to spherical
                diopter ranges, how optical coatings eliminate glare, and how each frame is crafted.
              </p>
            </div>

            <div className="flex items-center">
              <button
                type="button"
                onClick={onContinueTest}
                className="min-h-[44px] inline-flex items-center gap-2.5 px-7 py-2.5 bg-[#111111] hover:bg-[#2A2622] text-[#F7F1E9] text-[11px] tracking-[0.2em] uppercase transition-colors duration-200 whitespace-nowrap shrink-0 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B69A68]"
              >
                <span>Start ₹29 Eye Test</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#D6C2A0]" strokeWidth={1.6} />
              </button>
            </div>
          </div>
        </ScrollReveal>

        {/* Visual Acuity & Diopter Reference Table */}
        <ScrollReveal delay={0.08} yOffset={26} showSweep>
          <div className="bg-[#111111] text-[#F7F1E9] border border-[#D6C2A0]/35 p-6 sm:p-9 lg:p-11 space-y-6 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3">
              <div>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#D6C2A0] mb-1.5">
                  Ophthalmic Reference Scale
                </p>
                <h3 className="font-serif text-[24px] sm:text-[28px] text-white font-normal leading-tight">
                  Snellen Acuity &amp; Estimated Diopter Matrix
                </h3>
              </div>
              <span className="text-[12px] text-[#D6C2A0]/90 tracking-[0.01em]">
                Preliminary screening orientation · Final prescription requires clinical refraction
              </span>
            </div>

            <div className="overflow-x-auto border-t border-b border-white/15">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-white/15 text-[11px] tracking-[0.14em] uppercase text-[#D6C2A0]">
                    <th className="py-4 pr-5 font-medium text-white">Snellen Score</th>
                    <th className="py-4 px-5 font-medium">LogMAR</th>
                    <th className="py-4 px-5 font-medium">Typical Spherical Offset</th>
                    <th className="py-4 px-5 font-medium">Perceived Vision</th>
                    <th className="py-4 pl-5 font-medium">Practical Recommendation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-[13px] sm:text-[14px] text-[#F7F1E9] tracking-[0.01em]">
                  {ACUITY_REFERENCE_ROWS.map((row, idx) => (
                    <motion.tr
                      key={row.snellen}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{
                        duration: 0.45,
                        delay: prefersReducedMotion ? 0 : 0.08 + idx * 0.055,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="hover:bg-white/[0.03] transition-colors duration-150"
                    >
                      <td className="py-4 pr-5 font-serif text-[17px] text-white tabular-nums whitespace-nowrap">
                        {row.snellen}
                      </td>
                      <td className="py-4 px-5 text-white/75 tabular-nums whitespace-nowrap">
                        {row.logmar}
                      </td>
                      <td className="py-4 px-5 text-[#D6C2A0] font-medium tabular-nums whitespace-nowrap">
                        {row.powerRange}
                      </td>
                      <td className="py-4 px-5 text-white/90">{row.clarityProfile}</td>
                      <td className="py-4 pl-5 text-white/80 leading-relaxed">{row.guidance}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};
