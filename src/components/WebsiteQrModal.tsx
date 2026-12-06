import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Copy, Download, QrCode, X } from 'lucide-react';
import {
  downloadWebsiteQrPng,
  generateWebsiteQrDataUrl,
  resolveWebsiteUrls,
} from '../utils/websiteQr';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface WebsiteQrModalProps {
  open: boolean;
  onClose: () => void;
}

export const WebsiteQrModal: React.FC<WebsiteQrModalProps> = ({ open, onClose }) => {
  const urls = useMemo(() => resolveWebsiteUrls(), []);
  const [linkMode, setLinkMode] = useState<'public' | 'current'>('public');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const activeUrl = linkMode === 'public' ? urls.publicUrl : urls.currentUrl;
  useBodyScrollLock(open);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    let active = true;
    generateWebsiteQrDataUrl(activeUrl, 560)
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [open, activeUrl]);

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

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeUrl);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopied(false);
      }, 2400);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      await downloadWebsiteQrPng(activeUrl);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="qr-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="website-qr-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: EDITORIAL_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <motion.div
            key="qr-modal-panel"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.982 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: shouldReduceMotion ? 0.01 : 0.32, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] bg-[#F7F1E9] border border-[#D6C2A0] shadow-2xl p-6 sm:p-7 text-[#111111] my-auto"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E5DBCF]">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-[#9F8354] font-medium">
                  Direct Mobile Access
                </p>
                <h2
                  id="website-qr-modal-title"
                  className="mt-1 font-serif text-[24px] leading-tight text-[#111111] font-normal"
                >
                  Scan Website QR Code
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close QR code modal"
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 flex items-center justify-center text-[#777067] hover:text-[#111111] transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.6} />
              </button>
            </div>

            {urls.hasSeparateCurrentUrl && (
              <div className="mt-4 grid grid-cols-2 border border-[#D8CEC0] bg-[#FAF6F0] p-1">
                <button
                  type="button"
                  onClick={() => setLinkMode('public')}
                  className={`min-h-[40px] py-1.5 text-[10px] tracking-[0.12em] uppercase transition-colors ${
                    linkMode === 'public'
                      ? 'bg-[#111111] text-[#F7F1E9] font-medium'
                      : 'text-[#5C544B] hover:text-[#111111]'
                  }`}
                >
                  Public Link
                </button>
                <button
                  type="button"
                  onClick={() => setLinkMode('current')}
                  className={`min-h-[40px] py-1.5 text-[10px] tracking-[0.12em] uppercase transition-colors ${
                    linkMode === 'current'
                      ? 'bg-[#111111] text-[#F7F1E9] font-medium'
                      : 'text-[#5C544B] hover:text-[#111111]'
                  }`}
                >
                  Preview Link
                </button>
              </div>
            )}

            <div className="mt-5 mx-auto max-w-[260px] bg-white border border-[#E5DBCF] p-3 aspect-square flex items-center justify-center">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR code linking directly to ${activeUrl}`}
                  width={260}
                  height={260}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain block"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 text-[#777067]">
                  <QrCode className="w-10 h-10" strokeWidth={1.3} />
                  <span className="text-[11px] tracking-[0.14em] uppercase">Generating QR</span>
                </div>
              )}
            </div>

            <p className="mt-3 text-center text-[11px] tracking-[0.16em] uppercase text-[#777067]">
              Point phone camera to open EYEFY directly
            </p>

            <div className="mt-4 px-3 py-2 bg-[#FAF6F0] border border-[#E5DBCF] text-[11px] font-mono text-[#111111] truncate text-center">
              {activeUrl}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[44px] px-3 border border-[#D6C2A0] bg-[#FAF6F0] hover:border-[#111111] text-[#111111] text-[11px] tracking-[0.14em] uppercase inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#8C703E]" strokeWidth={1.7} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.6} />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={isDownloading || !qrDataUrl}
                className="min-h-[44px] px-3 bg-[#111111] hover:bg-[#2A2622] disabled:opacity-50 text-[#F7F1E9] text-[11px] tracking-[0.14em] uppercase inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#D6C2A0]" strokeWidth={1.6} />
                <span>{isDownloading ? 'Saving…' : 'Download'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
