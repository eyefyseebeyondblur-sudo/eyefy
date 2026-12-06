import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, Phone, QrCode } from 'lucide-react';
import { CollectionId } from '../data/catalog';
import { ScrollProgressBar } from './ScrollReveal';

export type NavTarget =
  | { type: 'home' }
  | { type: 'catalog'; filter?: 'all' | 'new' | 'sunglasses' | 'optical' | 'bestsellers'; collection?: CollectionId }
  | { type: 'journal' }
  | { type: 'info'; pageId: string }
  | { type: 'face-guide' };

interface HeaderProps {
  cartCount: number;
  wishlistCount: number;
  isScrolled: boolean;
  authenticatedPhone?: string | null;
  onNavigate: (target: NavTarget) => void;
  onOpenSearch: () => void;
  onOpenAccount: () => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onOpenLogin?: () => void;
  onOpenGuide?: () => void;
  onOpenQr?: () => void;
  onSelectProduct?: (productId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  isScrolled,
  authenticatedPhone,
  onNavigate,
  onOpenLogin,
  onOpenGuide,
  onOpenQr,
}) => {
  const [logoMenuOpen, setLogoMenuOpen] = useState<'left' | 'center' | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!logoMenuOpen) return;

    const handleOutside = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setLogoMenuOpen(null);
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLogoMenuOpen(null);
      }
    };

    document.addEventListener('pointerdown', handleOutside, true);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutside, true);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [logoMenuOpen]);

  const handleToggleMenu = (anchor: 'left' | 'center') => {
    setLogoMenuOpen((prev) => (prev === anchor ? null : anchor));
  };

  const handleSelectLogin = () => {
    setLogoMenuOpen(null);
    if (onOpenLogin) {
      onOpenLogin();
    } else {
      onNavigate({ type: 'home' });
    }
  };

  const handleSelectGuide = () => {
    setLogoMenuOpen(null);
    onOpenGuide?.();
  };

  const renderLogoMenu = (align: 'left' | 'center') => (
    <AnimatePresence>
      {logoMenuOpen === align && (
        <motion.div
          role="menu"
          aria-label="Brand options"
          initial={{ opacity: 0, y: -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className={`absolute top-full mt-2.5 w-[240px] bg-[#141413] border border-[#D6C2A0]/45 shadow-2xl z-50 overflow-hidden ${
            align === 'left' ? 'left-0' : 'left-1/2 -translate-x-1/2'
          }`}
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleSelectLogin}
            className="w-full px-4 py-3.5 text-left flex items-start gap-3 hover:bg-white/5 border-b border-white/10 transition-colors focus-visible:outline-none focus-visible:bg-white/10"
          >
            <Phone className="w-4 h-4 text-[#D6C2A0] shrink-0 mt-0.5" strokeWidth={1.6} />
            <span className="min-w-0">
              <span className="block text-[11px] tracking-[0.18em] uppercase text-white font-medium">
                {authenticatedPhone ? 'Account' : 'Login'}
              </span>
              <span className="block text-[11px] text-white/65 mt-0.5 truncate tabular-nums">
                {authenticatedPhone ? `Signed in (${authenticatedPhone})` : 'Sign in with phone number'}
              </span>
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={handleSelectGuide}
            className="w-full px-4 py-3.5 text-left flex items-start gap-3 hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:bg-white/10"
          >
            <BookOpen className="w-4 h-4 text-[#D6C2A0] shrink-0 mt-0.5" strokeWidth={1.6} />
            <span className="min-w-0">
              <span className="block text-[11px] tracking-[0.18em] uppercase text-white font-medium">
                Eye Test Guide
              </span>
              <span className="block text-[11px] text-white/65 mt-0.5">
                How to test your eyes
              </span>
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 bg-[#111111] text-white transition-shadow duration-300 ${
        isScrolled ? 'shadow-md border-b border-white/10' : 'border-b border-white/10'
      }`}
    >
      {/* Main Header Row */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 h-[56px] lg:h-[68px] grid grid-cols-3 items-center">
        {/* Left: Brand Eye Emblem Logo */}
        <div className="relative flex items-center justify-start">
          <button
            type="button"
            onClick={() => handleToggleMenu('left')}
            aria-haspopup="menu"
            aria-expanded={logoMenuOpen === 'left'}
            aria-label="Open brand menu with Login and Eye Test Guide"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center text-white/90 hover:opacity-85 transition-opacity focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B69A68]"
          >
            <img
              src="/assets/aistudio/Bold_Geometric_Eye_Emblem_592a0176.webp"
              alt="EYEFY logo"
              width={32}
              height={32}
              decoding="async"
              className="w-7 h-7 lg:w-8 lg:h-8 object-contain invert contrast-200 mix-blend-screen pointer-events-none"
            />
          </button>
          {renderLogoMenu('left')}
        </div>

        {/* Center: Brand Logo (Opens Login & Eye Test Guide Menu) */}
        <div className="relative flex flex-col items-center justify-center">
          <button
            type="button"
            onClick={() => handleToggleMenu('center')}
            aria-haspopup="menu"
            aria-expanded={logoMenuOpen === 'center'}
            aria-label="Open EYEFY menu with Login and Eye Test Guide"
            className="group min-h-[44px] inline-flex flex-col items-center justify-center whitespace-nowrap shrink-0 py-1 px-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B69A68]"
          >
            <span className="inline-flex items-center gap-3 sm:gap-4">
              <span
                aria-hidden="true"
                className="w-4 sm:w-6 h-[1px] bg-[#B69A68]/70 group-hover:w-7 group-hover:bg-[#D6C2A0] transition-all duration-300"
              />
              <span className="font-serif text-[23px] sm:text-[28px] lg:text-[31px] tracking-[0.42em] pl-[0.42em] uppercase font-normal text-[#F7F1E9] group-hover:text-[#D6C2A0] transition-colors duration-300">
                EYEFY
              </span>
              <span
                aria-hidden="true"
                className="w-4 sm:w-6 h-[1px] bg-[#B69A68]/70 group-hover:w-7 group-hover:bg-[#D6C2A0] transition-all duration-300"
              />
            </span>
          </button>
          {renderLogoMenu('center')}
        </div>

        {/* Right: Website QR & Signed-In Status Indicator */}
        <div className="flex items-center justify-end gap-2 sm:gap-3">
          {authenticatedPhone && (
            <button
              type="button"
              onClick={handleSelectLogin}
              className="min-h-[44px] px-2 text-[10px] tracking-[0.16em] uppercase text-[#D6C2A0] hover:text-white transition-colors tabular-nums hidden sm:inline-flex items-center"
            >
              {authenticatedPhone}
            </button>
          )}
          {onOpenQr && (
            <button
              type="button"
              onClick={onOpenQr}
              aria-label="Open website QR code"
              title="Website QR Code"
              className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-[#D6C2A0] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B69A68]"
            >
              <QrCode className="w-5 h-5" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0 overflow-hidden">
        <ScrollProgressBar />
      </div>
    </header>
  );
};
