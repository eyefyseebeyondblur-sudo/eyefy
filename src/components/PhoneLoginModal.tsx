import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ConfirmationResult,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  LogOut,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { auth, syncPhoneProfileToFirestore } from '../firebase';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface PhoneLoginModalProps {
  open: boolean;
  authenticatedPhone: string | null;
  authToken: string | null;
  onClose: () => void;
  onAuthenticated: (phone: string, token: string) => void;
  onLogout: () => void;
}

function extractIndianTenDigits(raw: string): string {
  const digitsOnly = raw.replace(/\D/g, '');
  if (digitsOnly.length >= 12 && digitsOnly.startsWith('91')) {
    return digitsOnly.slice(2, 12);
  }
  if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
    return digitsOnly.slice(1, 11);
  }
  return digitsOnly.slice(0, 10);
}

function formatIndianPhoneDisplay(phone: string): string {
  const match = phone.match(/^\+91(\d{5})(\d{5})$/);
  if (match) {
    return `+91 ${match[1]} ${match[2]}`;
  }
  return phone;
}

function mapFirebasePhoneError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  switch (code) {
    case 'auth/invalid-phone-number':
      return 'Please enter a valid 10-digit Indian mobile number after +91.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
    case 'auth/billing-not-enabled':
      return 'Phone SMS sign-in must be enabled in Firebase Console (Authentication -> Sign-in method -> Phone) to send live SMS OTPs.';
    case 'auth/unauthorized-domain':
      return 'This preview domain needs to be added under Firebase Console -> Authentication -> Settings -> Authorized domains.';
    case 'auth/too-many-requests':
    case 'auth/quota-exceeded':
      return 'SMS limit reached temporarily. Please wait a few minutes and try again.';
    case 'auth/invalid-verification-code':
      return 'Incorrect OTP. Please check the 6-digit SMS code sent to your mobile number.';
    case 'auth/code-expired':
      return 'This OTP has expired. Please request a new code.';
    case 'auth/captcha-check-failed':
      return 'Security verification check did not complete. Please click Send OTP again.';
    default:
      return 'Could not send OTP to this number right now. Please try again shortly.';
  }
}

export const PhoneLoginModal: React.FC<PhoneLoginModalProps> = ({
  open,
  authenticatedPhone,
  authToken,
  onClose,
  onAuthenticated,
  onLogout,
}) => {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [normalizedPhone, setNormalizedPhone] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [autoSendPending, setAutoSendPending] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [authChannel, setAuthChannel] = useState<'server' | 'firebase'>('firebase');

  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const otpInputRef = useRef<HTMLInputElement | null>(null);
  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const confirmationResultRef = useRef<ConfirmationResult | null>(null);
  const autoSentDigitsRef = useRef<string | null>(null);
  const autoSendTimerRef = useRef<number | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useBodyScrollLock(open);

  const clearAutoSendTimer = useCallback(() => {
    if (autoSendTimerRef.current !== null) {
      window.clearTimeout(autoSendTimerRef.current);
      autoSendTimerRef.current = null;
    }
    setAutoSendPending(false);
  }, []);

  const clearRecaptcha = useCallback(() => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {
        // Ignore cleanup errors when DOM unmounted
      }
      recaptchaVerifierRef.current = null;
    }
    if (recaptchaContainerRef.current) {
      recaptchaContainerRef.current.innerHTML = '';
    }
  }, []);

  useEffect(() => {
    if (!open) {
      clearAutoSendTimer();
      clearRecaptcha();
      return;
    }

    const focusTimer = window.setTimeout(() => {
      if (!authenticatedPhone) {
        if (step === 'phone') {
          phoneInputRef.current?.focus();
        } else {
          otpInputRef.current?.focus();
        }
      }
    }, 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, authenticatedPhone, step, onClose, clearAutoSendTimer, clearRecaptcha]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = window.setTimeout(() => setCooldownSec((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldownSec]);

  const dispatchOtpForDigits = useCallback(
    async (digits: string) => {
      if (!/^[6-9]\d{9}$/.test(digits)) {
        setErrorMsg('Please enter a valid 10-digit Indian mobile number after +91.');
        return;
      }

      clearAutoSendTimer();
      autoSentDigitsRef.current = digits;

      const fullPhone = `+91${digits}`;
      setErrorMsg(null);
      setStatusMsg(null);
      setIsSubmitting(true);

      try {
        // Check whether a custom server SMS gateway (Fast2SMS / 2Factor / MSG91 / Twilio) is configured
        const configRes = await fetch('/api/auth/sms-config').catch(() => null);
        const configData = configRes?.ok
          ? ((await configRes.json().catch(() => ({}))) as {
              serverSmsConfigured?: boolean;
              firebaseConfigured?: boolean;
            })
          : {};

        if (configData.serverSmsConfigured) {
          const resp = await fetch('/api/auth/send-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: fullPhone }),
          });
          const data = (await resp.json().catch(() => ({}))) as {
            status?: string;
            phone?: string;
            error?: string;
          };

          if (resp.ok && data.status === 'sent' && data.phone) {
            setAuthChannel('server');
            setNormalizedPhone(data.phone);
            setOtpInput('');
            setStep('otp');
            setCooldownSec(30);
            setStatusMsg(`Verification code sent to ${formatIndianPhoneDisplay(data.phone)}.`);
            setIsSubmitting(false);
            return;
          }

          if (resp.status !== 503) {
            setErrorMsg(data.error || 'Could not send OTP. Please check your mobile number.');
            setIsSubmitting(false);
            return;
          }
        }

        // Firebase Phone Authentication (live SMS OTP)
        if (!recaptchaContainerRef.current) {
          setErrorMsg('Verification container is not ready. Please try again.');
          setIsSubmitting(false);
          return;
        }

        clearRecaptcha();
        const verifier = new RecaptchaVerifier(auth, recaptchaContainerRef.current, {
          size: 'invisible',
        });
        recaptchaVerifierRef.current = verifier;

        const confirmation = await signInWithPhoneNumber(auth, fullPhone, verifier);
        confirmationResultRef.current = confirmation;
        setAuthChannel('firebase');
        setNormalizedPhone(fullPhone);
        setOtpInput('');
        setStep('otp');
        setCooldownSec(30);
        setStatusMsg(`Verification code sent to ${formatIndianPhoneDisplay(fullPhone)}.`);
        setIsSubmitting(false);
      } catch (err) {
        clearRecaptcha();
        setErrorMsg(mapFirebasePhoneError(err));
        setIsSubmitting(false);
      }
    },
    [clearAutoSendTimer, clearRecaptcha]
  );

  // Automatically send OTP shortly (1.2s, well within 10s) after all 10 valid digits are entered
  useEffect(() => {
    if (!open || authenticatedPhone || step !== 'phone' || isSubmitting) {
      clearAutoSendTimer();
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      clearAutoSendTimer();
      if (phoneDigits.length < 10) {
        autoSentDigitsRef.current = null;
      }
      return;
    }

    if (autoSentDigitsRef.current === phoneDigits) {
      return;
    }

    setAutoSendPending(true);
    setErrorMsg(null);
    autoSendTimerRef.current = window.setTimeout(() => {
      autoSendTimerRef.current = null;
      setAutoSendPending(false);
      void dispatchOtpForDigits(phoneDigits);
    }, 1200);

    return () => {
      if (autoSendTimerRef.current !== null) {
        window.clearTimeout(autoSendTimerRef.current);
        autoSendTimerRef.current = null;
      }
    };
  }, [open, authenticatedPhone, step, isSubmitting, phoneDigits, clearAutoSendTimer, dispatchOtpForDigits]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const digits = extractIndianTenDigits(phoneDigits);
    await dispatchOtpForDigits(digits);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedOtp = otpInput.replace(/\D/g, '').trim();
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setErrorMsg('Please enter the 6-digit OTP sent to your mobile number.');
      return;
    }

    const digits = extractIndianTenDigits(phoneDigits);
    const targetPhone = normalizedPhone || (digits ? `+91${digits}` : '');
    if (!targetPhone) {
      setErrorMsg('Please enter your mobile number first.');
      setStep('phone');
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      if (authChannel === 'firebase' && confirmationResultRef.current) {
        const cred = await confirmationResultRef.current.confirm(cleanedOtp);
        const idToken = await cred.user.getIdToken();
        const verifiedPhone = cred.user.phoneNumber || targetPhone;

        void syncPhoneProfileToFirestore(cred.user.uid, verifiedPhone).catch(() => undefined);

        const sessionRes = await fetch('/api/auth/firebase-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        });
        const sessionData = (await sessionRes.json().catch(() => ({}))) as {
          status?: string;
          phone?: string;
          token?: string;
          error?: string;
        };

        if (!sessionRes.ok || sessionData.status !== 'authenticated' || !sessionData.token || !sessionData.phone) {
          setErrorMsg(sessionData.error || 'Could not finalize verified session.');
          setIsSubmitting(false);
          return;
        }

        setIsSubmitting(false);
        onAuthenticated(sessionData.phone, sessionData.token);
        setStep('phone');
        setPhoneDigits('');
        setNormalizedPhone('');
        setOtpInput('');
        autoSentDigitsRef.current = null;
        confirmationResultRef.current = null;
        clearRecaptcha();
        onClose();
        return;
      }

      const resp = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: targetPhone, otp: cleanedOtp }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        status?: string;
        phone?: string;
        token?: string;
        error?: string;
      };

      if (!resp.ok || data.status !== 'authenticated' || !data.token || !data.phone) {
        setErrorMsg(data.error || 'Invalid or expired OTP.');
        setIsSubmitting(false);
        return;
      }

      setIsSubmitting(false);
      onAuthenticated(data.phone, data.token);
      setStep('phone');
      setPhoneDigits('');
      setNormalizedPhone('');
      setOtpInput('');
      autoSentDigitsRef.current = null;
      onClose();
    } catch (err) {
      setErrorMsg(
        authChannel === 'firebase'
          ? mapFirebasePhoneError(err)
          : 'Unable to verify OTP right now. Please try again.'
      );
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      if (authToken) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      }
      await signOut(auth).catch(() => undefined);
    } catch {
      // Clear client session state even if network fails
    }
    setStep('phone');
    setPhoneDigits('');
    setNormalizedPhone('');
    setOtpInput('');
    autoSentDigitsRef.current = null;
    confirmationResultRef.current = null;
    clearRecaptcha();
    onLogout();
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="phone-login-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="eyefy-login-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: EDITORIAL_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <motion.div
            key="phone-login-panel"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.982 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: shouldReduceMotion ? 0.01 : 0.32, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] bg-[#FAF6F0] text-[#111111] border border-[#D8CEC0] shadow-2xl overflow-hidden my-auto"
          >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#111111] text-white border-b border-white/10">
          <div>
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#D6C2A0]">
              EYEFY Member Access
            </p>
            <h2
              id="eyefy-login-title"
              className="font-serif text-[18px] sm:text-[20px] font-normal tracking-wide text-white mt-0.5"
            >
              {authenticatedPhone ? 'Signed-In Account' : 'Phone Number Log In'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-white/75 hover:text-white border border-white/15 hover:border-white/35 transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Body */}
        {authenticatedPhone ? (
          <div className="p-6 space-y-5 text-center">
            <div className="w-12 h-12 mx-auto border border-[#B69A68] bg-white flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-[#9F8354]" strokeWidth={1.6} />
            </div>
            <div className="space-y-1">
              <p className="text-[10px] tracking-[0.18em] uppercase text-[#777067]">
                Verified Phone Session
              </p>
              <p className="text-[16px] font-medium text-[#111111] tabular-nums">
                {formatIndianPhoneDisplay(authenticatedPhone)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#111111] text-[#F7F1E9] text-[11px] tracking-[0.2em] uppercase hover:bg-[#2A2622] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 text-[#D6C2A0]" strokeWidth={1.6} />
              <span>Log Out</span>
            </button>
          </div>
        ) : step === 'phone' ? (
          <form onSubmit={handleSendOtp} noValidate className="p-5 sm:p-6 space-y-4">
            <p className="text-[12px] leading-relaxed text-[#5C544B]">
              Country code <strong className="text-[#111111] font-medium">+91</strong> is
              pre-applied. Enter your 10-digit mobile number and your OTP will be sent
              automatically.
            </p>

            <div className="space-y-1.5">
              <label
                htmlFor="login-phone-input"
                className="block text-[10px] tracking-[0.16em] uppercase text-[#5C544B] font-medium"
              >
                Mobile Number <span className="text-[#DC2626]">*</span>
              </label>
              <div
                className={`flex items-stretch bg-white border transition-colors ${
                  errorMsg
                    ? 'border-[#DC2626] focus-within:border-[#DC2626]'
                    : 'border-[#D8CEC0] focus-within:border-[#111111]'
                }`}
              >
                <span
                  aria-label="India country code +91"
                  className="inline-flex items-center gap-2 px-3 sm:px-3.5 bg-[#EFE8DE] border-r border-[#D8CEC0] text-[13px] font-medium text-[#111111] tabular-nums select-none shrink-0"
                >
                  <Phone className="w-3.5 h-3.5 text-[#9F8354]" strokeWidth={1.6} />
                  <span>+91</span>
                </span>
                <input
                  ref={phoneInputRef}
                  id="login-phone-input"
                  type="tel"
                  inputMode="numeric"
                  required
                  autoComplete="tel-national"
                  maxLength={14}
                  value={phoneDigits}
                  onChange={(e) => {
                    const nextDigits = extractIndianTenDigits(e.target.value);
                    setPhoneDigits(nextDigits);
                    if (nextDigits !== phoneDigits) {
                      autoSentDigitsRef.current = null;
                    }
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Enter 10-digit mobile number"
                  className="flex-1 min-w-0 px-3 py-2.5 bg-white text-[13px] sm:text-[14px] tracking-[0.06em] tabular-nums text-[#111111] placeholder:text-[#9A9186] placeholder:tracking-normal focus:outline-none"
                />
              </div>

              {autoSendPending && !errorMsg && (
                <p className="flex items-center gap-1.5 text-[11px] text-[#5C544B] pt-0.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9F8354]" strokeWidth={1.8} />
                  <span>
                    Sending OTP to {formatIndianPhoneDisplay(`+91${phoneDigits}`)} automatically...
                  </span>
                </p>
              )}

              {errorMsg && (
                <p
                  role="alert"
                  className="flex items-start gap-1.5 text-[11px] font-medium text-[#DC2626] pt-0.5"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={2} />
                  <span>{errorMsg}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2.5 px-6 py-3 bg-[#111111] text-[#F7F1E9] text-[11px] tracking-[0.2em] uppercase hover:bg-[#2A2622] disabled:opacity-75 transition-colors shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#D6C2A0]" strokeWidth={1.8} />
                  <span>Sending OTP...</span>
                </>
              ) : (
                <>
                  <span>Send OTP</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#D6C2A0]" strokeWidth={1.6} />
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[10px] text-[#777067] pt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#9F8354]" strokeWidth={1.6} />
              <span>One-time password verification via SMS (+91)</span>
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} noValidate className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between text-[11px] text-[#5C544B] bg-[#EFE8DE] px-3 py-2 border border-[#D8CEC0]">
              <span>
                Sent to{' '}
                <strong className="text-[#111111] tabular-nums">
                  {formatIndianPhoneDisplay(normalizedPhone)}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  clearAutoSendTimer();
                  setStep('phone');
                  setErrorMsg(null);
                  setStatusMsg(null);
                }}
                className="min-h-[44px] px-2 text-[10px] tracking-[0.14em] uppercase text-[#9F8354] hover:text-[#111111] underline underline-offset-4 transition-colors"
              >
                Change
              </button>
            </div>

            {statusMsg && !errorMsg && (
              <p className="text-[11px] text-[#5C544B]">{statusMsg}</p>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="login-otp-input"
                className="block text-[10px] tracking-[0.16em] uppercase text-[#5C544B] font-medium"
              >
                Enter 6-Digit OTP <span className="text-[#DC2626]">*</span>
              </label>
              <input
                ref={otpInputRef}
                id="login-otp-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={otpInput}
                onChange={(e) => {
                  setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Enter 6-digit OTP"
                className={`w-full px-3 py-2.5 bg-white border text-[15px] tracking-[0.35em] text-center font-mono text-[#111111] placeholder:text-[12px] placeholder:tracking-normal placeholder:font-sans placeholder:text-[#9A9186] focus:outline-none transition-colors ${
                  errorMsg
                    ? 'border-[#DC2626] focus:border-[#DC2626]'
                    : 'border-[#D8CEC0] focus:border-[#111111]'
                }`}
              />
              {errorMsg && (
                <p
                  role="alert"
                  className="flex items-start gap-1.5 text-[11px] font-medium text-[#DC2626] pt-0.5"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={2} />
                  <span>{errorMsg}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2.5 px-6 py-3 bg-[#111111] text-[#F7F1E9] text-[11px] tracking-[0.2em] uppercase hover:bg-[#2A2622] disabled:opacity-75 transition-colors shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#D6C2A0]" strokeWidth={1.8} />
                  <span>Verifying OTP...</span>
                </>
              ) : (
                <>
                  <span>Verify &amp; Log In</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#D6C2A0]" strokeWidth={1.6} />
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-[11px] pt-1">
              <span className="text-[#777067]">Didn&apos;t receive the code?</span>
              <button
                type="button"
                disabled={cooldownSec > 0 || isSubmitting}
                onClick={() => void handleSendOtp()}
                className="min-h-[44px] px-2 text-[10px] tracking-[0.16em] uppercase text-[#9F8354] hover:text-[#111111] disabled:text-[#9A9186] disabled:cursor-not-allowed transition-colors"
              >
                {cooldownSec > 0 ? `Resend in ${cooldownSec}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

            {/* Hidden Firebase invisible reCAPTCHA mount point */}
            <div ref={recaptchaContainerRef} className="sr-only" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
