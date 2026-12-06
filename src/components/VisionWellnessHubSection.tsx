import React, { useEffect, useState } from 'react';
import { ArrowRight, Eye, Pause, Play, RotateCcw } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

interface VisionWellnessHubSectionProps {
  onContinueTest: () => void;
}

const ERGONOMIC_SPECS = [
  { label: 'Ideal Screen Distance', value: '50 – 65 cm' },
  { label: 'Upper Screen Eye-Line', value: '10° – 15° Below' },
  { label: 'Natural Blink Cadence', value: '15 – 20 / min' },
  { label: 'Ambient Luminance', value: '300 – 500 Lux' },
];

export const VisionWellnessHubSection: React.FC<VisionWellnessHubSectionProps> = ({
  onContinueTest,
}) => {
  const [timerMode, setTimerMode] = useState<'focus' | 'break'>('break');
  const [secondsLeft, setSecondsLeft] = useState<number>(20);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  const totalDuration = timerMode === 'focus' ? 20 * 60 : 20;

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  const switchTimerMode = (mode: 'focus' | 'break') => {
    setTimerRunning(false);
    setTimerMode(mode);
    setSecondsLeft(mode === 'focus' ? 20 * 60 : 20);
  };

  const resetTimer = () => {
    setTimerRunning(false);
    setSecondsLeft(totalDuration);
  };

  const minutesDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secondsDisplay = String(secondsLeft % 60).padStart(2, '0');
  const progressPct = Math.round(((totalDuration - secondsLeft) / totalDuration) * 100);

  return (
    <section
      aria-labelledby="vision-hub-heading"
      className="py-14 sm:py-16 lg:py-[80px] bg-[#F0E8DE] border-b border-[#E5DBCF]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
        <ScrollReveal yOffset={20}>
          <div className="max-w-2xl mb-8 sm:mb-10">
            <h2
              id="vision-hub-heading"
              className="font-serif text-[28px] sm:text-[34px] lg:text-[38px] leading-[1.15] text-[#111111] font-normal"
            >
              Everyday Tools for Sharper Vision
            </h2>
            <p className="mt-2.5 text-[14px] text-[#5C544B] leading-relaxed">
              Give your eyes guided 20-20-20 distant gaze breaks between screen sessions to reduce
              digital fatigue and keep focus steady.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.08} yOffset={26} showSweep>
          <div className="w-full bg-[#FAF6F0] border border-[#D8CEC0] p-6 sm:p-10 lg:p-12 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Column: Title, Mode Selector & Ergonomic Specs */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#E5DBCF]">
                <div>
                  <p className="text-[11px] tracking-[0.18em] uppercase text-[#9F8354] font-medium mb-1.5">
                    Optical Ergonomics · Recovery Protocol
                  </p>
                  <h3 className="font-serif text-[26px] sm:text-[28px] leading-[1.15] text-[#111111] font-normal">
                    20-20-20 Eye Relief Timer
                  </h3>
                  <p className="text-[13px] text-[#5C544B] mt-1.5 leading-relaxed">
                    Every 20 minutes, gaze 20 feet away for 20 seconds
                  </p>
                </div>
                <Eye className="w-5 h-5 text-[#9F8354] shrink-0 mt-1" strokeWidth={1.5} />
              </div>

              {/* Mode Selector */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => switchTimerMode('break')}
                  className={`min-h-[44px] py-2 px-3 text-[11px] tracking-[0.12em] uppercase border transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B69A68] ${
                    timerMode === 'break'
                      ? 'bg-[#111111] text-[#F7F1E9] border-[#111111]'
                      : 'bg-white/75 text-[#111111] border-[#D8CEC0] hover:border-[#9F8354]'
                  }`}
                >
                  20-Sec Gaze Break
                </button>
                <button
                  type="button"
                  onClick={() => switchTimerMode('focus')}
                  className={`min-h-[44px] py-2 px-3 text-[11px] tracking-[0.12em] uppercase border transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B69A68] ${
                    timerMode === 'focus'
                      ? 'bg-[#111111] text-[#F7F1E9] border-[#111111]'
                      : 'bg-white/75 text-[#111111] border-[#D8CEC0] hover:border-[#9F8354]'
                  }`}
                >
                  20-Min Focus Cycle
                </button>
              </div>

              {/* Practical Daily Care Notes */}
              <div className="divide-y divide-[#E5DBCF] border-t border-b border-[#E5DBCF] text-[13px] text-[#5C544B]">
                {ERGONOMIC_SPECS.map((spec) => (
                  <div
                    key={spec.label}
                    className="flex items-center justify-between gap-4 py-2.5"
                  >
                    <span>{spec.label}</span>
                    <span className="text-[#111111] font-medium tabular-nums whitespace-nowrap">
                      {spec.value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={onContinueTest}
                  className="min-h-[44px] inline-flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase text-[#7A613A] hover:text-[#111111] border-b border-[#D6C2A0] hover:border-[#111111] pb-1 transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B69A68]"
                >
                  <span>Begin Calibrated Eye Test (₹29)</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                </button>
              </div>
            </div>

            {/* Right Column: Hairline-Partitioned Chronograph Display & Controls */}
            <div className="lg:col-span-7 border-t border-[#E5DBCF] pt-8 lg:border-t-0 lg:pt-0 lg:border-l lg:border-[#E5DBCF] lg:pl-12 text-center flex flex-col justify-center">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#9F8354] font-medium mb-3">
                {timerMode === 'break'
                  ? 'Distance Relaxation · 6m Horizon'
                  : 'Active Screen Session · 20m Cycle'}
              </p>
              <p className="font-serif text-[56px] sm:text-[72px] text-[#111111] tabular-nums leading-none tracking-[0.04em]">
                {minutesDisplay}:{secondsDisplay}
              </p>
              <p className="mt-4 text-[14px] text-[#5C544B] max-w-md mx-auto leading-relaxed">
                {secondsLeft === 0
                  ? timerMode === 'break'
                    ? 'Break complete — ciliary focus muscles refreshed for crisp viewing.'
                    : '20 minutes reached — switch to a 20-second distant gaze break.'
                  : timerMode === 'break'
                  ? 'Focus gently on a distant window or horizon 20 feet away to release near tension.'
                  : 'Screen focus timer active. Blink naturally every few seconds to keep tear film clear.'}
              </p>

              {/* Progress Hairline */}
              <div className="mt-7 w-full max-w-md mx-auto">
                <div className="flex items-center justify-between text-[11px] text-[#777067] tabular-nums mb-2">
                  <span>{timerRunning ? 'Timer Running' : secondsLeft === 0 ? 'Cycle Complete' : 'Ready'}</span>
                  <span>{progressPct}%</span>
                </div>
                <div className="h-1 bg-[#E5DBCF] overflow-hidden">
                  <div
                    className="h-full w-full origin-left bg-[#9F8354] transition-transform duration-200"
                    style={{ transform: `scaleX(${progressPct / 100})` }}
                  />
                </div>
              </div>

              <div className="mt-7 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (secondsLeft === 0) {
                      setSecondsLeft(totalDuration);
                    }
                    setTimerRunning((r) => !r);
                  }}
                  className="min-h-[44px] px-8 bg-[#111111] hover:bg-[#2A2622] text-[#F7F1E9] text-[11px] tracking-[0.18em] uppercase inline-flex items-center gap-2 transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B69A68]"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5 text-[#D6C2A0]" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 text-[#D6C2A0]" />
                      <span>{secondsLeft === 0 ? 'Restart' : 'Start'}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={resetTimer}
                  className="min-h-[44px] px-6 border border-[#D8CEC0] hover:border-[#111111] text-[#111111] text-[11px] tracking-[0.16em] uppercase inline-flex items-center gap-1.5 transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B69A68]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};
