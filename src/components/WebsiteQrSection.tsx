import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, QrCode, Share2 } from 'lucide-react';
import {
  downloadWebsiteQrPng,
  generateWebsiteQrDataUrl,
  resolveWebsiteUrls,
} from '../utils/websiteQr';

export const WebsiteQrSection: React.FC = () => {
  const urls = useMemo(() => resolveWebsiteUrls(), []);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const activeUrl = urls.publicUrl;
  const canWebShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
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
  }, [activeUrl]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyLink = async () => {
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

  const handleNativeShare = async () => {
    if (!canWebShare) {
      await handleCopyLink();
      return;
    }
    try {
      await navigator.share({
        title: 'EYEFY · See Beyond the Blur',
        text: 'Open EYEFY directly on your phone:',
        url: activeUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <section
      id="website-qr-section"
      aria-labelledby="website-qr-heading"
      className="py-14 sm:py-16 bg-[#F7F1E9] border-b border-[#E5DBCF]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left: Direct Access Copy & Share Controls */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#9F8354] font-medium">
                Direct Mobile Access
              </p>
              <h2
                id="website-qr-heading"
                className="mt-2 font-serif text-[28px] sm:text-[34px] leading-[1.15] text-[#111111] font-normal"
              >
                Scan to Open EYEFY on Any Phone
              </h2>
              <p className="mt-2.5 text-[14px] sm:text-[15px] text-[#5C544B] leading-relaxed max-w-xl">
                Point any smartphone camera or QR scanner at this code to launch the EYEFY website
                directly—no typing required. Download the high-resolution card to share or print at
                your desk.
              </p>
            </div>

            {/* Clean Inline Metadata */}
            <div className="flex items-center gap-2 text-[12px] text-[#777067]">
              <span className="text-[#111111] font-medium">Public Share Link</span>
              <span aria-hidden="true">·</span>
              <span>Ready for mobile camera</span>
            </div>

            {/* Direct Link Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 max-w-2xl">
              <div className="flex-1 min-w-0 px-4 py-2.5 bg-[#FAF6F0] border border-[#D8CEC0] text-[12px] font-mono text-[#111111] truncate">
                {activeUrl}
              </div>
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[44px] px-5 border border-[#D6C2A0] bg-[#FAF6F0] hover:border-[#111111] text-[#111111] text-[11px] tracking-[0.16em] uppercase inline-flex items-center justify-center gap-2 transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B69A68]"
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
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleDownload}
                disabled={isDownloading || !qrDataUrl}
                className="min-h-[44px] px-7 bg-[#111111] hover:bg-[#2A2622] disabled:opacity-50 text-[#F7F1E9] text-[11px] tracking-[0.18em] uppercase font-medium inline-flex items-center gap-2 transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B69A68]"
              >
                <Download className="w-3.5 h-3.5 text-[#D6C2A0]" strokeWidth={1.6} />
                <span>{isDownloading ? 'Preparing PNG…' : 'Download QR PNG'}</span>
              </button>

              {canWebShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="min-h-[44px] px-6 border border-[#111111] hover:bg-[#111111] hover:text-[#F7F1E9] text-[#111111] text-[11px] tracking-[0.18em] uppercase inline-flex items-center gap-2 transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B69A68]"
                >
                  <Share2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>Share Website</span>
                </button>
              )}
            </div>
          </div>

          {/* Right: Crisp Scannable QR Display Frame */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-[300px] bg-[#FAF6F0] border border-[#D8CEC0] p-6 text-center shadow-sm">
              <div className="bg-white p-3.5 aspect-square flex items-center justify-center">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR code linking directly to ${activeUrl}`}
                    width={260}
                    height={260}
                    loading="lazy"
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
              <p className="mt-4 font-serif text-[17px] tracking-[0.28em] pl-[0.28em] uppercase text-[#111111]">
                EYEFY
              </p>
              <p className="mt-1 text-[11px] tracking-[0.16em] uppercase text-[#777067]">
                Scan With Camera
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
