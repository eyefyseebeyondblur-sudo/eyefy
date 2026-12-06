import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Search, X, ArrowRight } from 'lucide-react';
import { PRODUCTS } from '../data/catalog';
import { ProductVisual } from './EyewearStudioRender';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
  onSelectProduct: (id: string) => void;
  onBrowseAll: () => void;
}

export const SearchOverlay: React.FC<SearchOverlayProps> = ({
  open,
  onClose,
  onSelectProduct,
  onBrowseAll,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const shouldReduceMotion = useReducedMotion();
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRODUCTS.slice(0, 4);
    return PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.collectionLabel.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="Search Maison Élora"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: EDITORIAL_EASE }}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            onClick={onClose}
          />

          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -24 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -20 }}
            transition={{ duration: shouldReduceMotion ? 0.01 : 0.3, ease: EDITORIAL_EASE }}
            className="relative z-10 bg-[#F7F1E9] border-b border-[#E5DBCF] shadow-xl"
          >
            <div className="max-w-[1200px] mx-auto px-4 sm:px-8 lg:px-12 py-6 sm:py-8">
              <div className="flex items-center gap-4 border-b border-[#111111] pb-2">
                <Search className="w-5 h-5 text-[#777067] shrink-0" strokeWidth={1.4} />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search silhouettes, collections (Noir, Éclat, Azure), or materials..."
                  className="flex-1 min-h-[44px] bg-transparent text-[15px] sm:text-[17px] text-[#111111] placeholder:text-[#777067] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close search"
                  className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-[#111111] hover:text-[#B69A68] transition-colors"
                >
                  <X className="w-5 h-5" strokeWidth={1.4} />
                </button>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[#777067]">
                    {query.trim()
                      ? `${results.length} matching ${results.length === 1 ? 'frame' : 'frames'}`
                      : 'CURATED HIGHLIGHTS'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onBrowseAll();
                    }}
                    className="min-h-[44px] inline-flex items-center gap-1.5 text-[10px] tracking-[0.18em] uppercase text-[#111111] hover:text-[#B69A68] transition-colors"
                  >
                    <span>VIEW FULL CATALOGUE</span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>

                {results.length === 0 ? (
                  <p className="py-6 text-[13px] text-[#777067]">
                    No frames matched “{query}”. Try searching “tortoise”, “titanium”, “optical”, or “Elora”.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-h-[55vh] overflow-y-auto pb-2">
                    {results.slice(0, 8).map((prod) => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectProduct(prod.id);
                        }}
                        className="group text-left bg-[#F5EEE5] border border-[#E5DBCF] hover:border-[#B69A68] transition-colors p-3"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden mb-2.5">
                          <ProductVisual
                            name={prod.name}
                            silhouette={prod.silhouette}
                            colorway={prod.colorways[0]}
                            primaryPhoto={prod.primaryPhoto}
                            usePhoto={Boolean(prod.primaryPhoto)}
                          />
                        </div>
                        <p className="text-[9px] tracking-[0.18em] uppercase text-[#B69A68]">
                          {prod.collectionLabel}
                        </p>
                        <p className="text-[12px] tracking-[0.14em] uppercase text-[#111111] mt-0.5">
                          {prod.name}
                        </p>
                        <p className="text-[11px] text-[#777067] tabular-nums mt-0.5">
                          ${prod.price}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
