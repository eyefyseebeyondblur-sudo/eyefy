import React, { useState } from 'react';
import { Check, AlertCircle } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

export const NewsletterSection: React.FC = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!trimmed || !emailPattern.test(trimmed)) {
      setStatus('error');
      setFeedback('Please enter a valid email address.');
      return;
    }

    setStatus('submitting');
    setFeedback('');

    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await response.json();

      if (!response.ok) {
        setStatus('error');
        setFeedback(data?.error || 'Unable to process your subscription right now.');
        return;
      }

      setStatus('success');
      setFeedback(
        data?.message || 'Thank you. You are subscribed to EYEFY optical dispatches.'
      );
      setEmail('');
    } catch {
      setStatus('error');
      setFeedback('Connection interrupted. Please verify your connection and try again.');
    }
  };

  return (
    <section
      aria-labelledby="newsletter-heading"
      className="py-14 sm:py-16 bg-[#F0E8DE] border-b border-[#E5DBCF]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
        <ScrollReveal yOffset={24} showSweep>
          <div className="bg-[#FAF6F0] border border-[#D8CEC0] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6">
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#9F8354] font-medium mb-1.5">
              Private Atelier Dispatches
            </p>
            <h2
              id="newsletter-heading"
              className="font-serif text-[24px] sm:text-[30px] tracking-[0.06em] uppercase text-[#111111] font-normal"
            >
              Stay in the Know
            </h2>
            <p className="mt-2.5 text-[13px] sm:text-[14px] text-[#5C544B] leading-relaxed max-w-md">
              Discover new optical editions, seasonal lens finishes, and eye health essays directly
              from the EYEFY studio.
            </p>
          </div>

          <div className="lg:col-span-6">
            <form onSubmit={handleSubmit} noValidate className="flex flex-col sm:flex-row gap-3">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status === 'error') setStatus('idle');
                }}
                placeholder="Enter your email address"
                disabled={status === 'submitting'}
                aria-invalid={status === 'error'}
                className="flex-1 min-h-[46px] px-4 bg-white border border-[#D6C2A0] text-[13px] text-[#111111] placeholder:text-[#777067] focus:outline-none focus:border-[#111111] transition-colors"
              />
              <button
                type="submit"
                disabled={status === 'submitting'}
                className="min-h-[46px] px-8 bg-[#111111] hover:bg-[#2A2622] disabled:opacity-60 text-[#F7F1E9] text-[11px] tracking-[0.2em] uppercase font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B69A68]"
              >
                {status === 'submitting' ? 'SUBSCRIBING...' : 'SUBSCRIBE'}
              </button>
            </form>

            {feedback && (
              <div
                role="status"
                aria-live="polite"
                className={`mt-3 flex items-start gap-2 text-[12px] ${
                  status === 'error' ? 'text-[#8C2D19]' : 'text-[#3F4A33]'
                }`}
              >
                {status === 'error' ? (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.6} />
                ) : (
                  <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#8C703E]" strokeWidth={1.6} />
                )}
                <span>{feedback}</span>
              </div>
            )}
          </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};
