import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, Heart, X } from 'lucide-react';
import { Product } from '../data/catalog';
import { ProductVisual } from './EyewearStudioRender';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface QuickViewModalProps {
  product: Product | null;
  isWishlisted: boolean;
  onClose: () => void;
  onAddToBag: (product: Product, colorwayName: string) => void;
  onToggleWishlist: (productId: string) => void;
  onViewFullDetails: (productId: string) => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  isWishlisted,
  onClose,
  onAddToBag,
  onToggleWishlist,
  onViewFullDetails,
}) => {
  const [renderedProduct, setRenderedProduct] = useState<Product | null>(product);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef<number | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const isOpen = Boolean(product);
  const activeProduct = product ?? renderedProduct;
  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (product) {
      setRenderedProduct(product);
      setSelectedColorIdx(0);
      setJustAdded(false);
    }
  }, [product]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const activeColorway = activeProduct
    ? activeProduct.colorways[selectedColorIdx] ?? activeProduct.colorways[0]
    : null;

  const handleAdd = () => {
    if (!activeProduct || !activeColorway) return;
    onAddToBag(activeProduct, activeColorway.name);
    setJustAdded(true);
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      addedTimerRef.current = null;
      setJustAdded(false);
    }, 1600);
  };

  return (
    <AnimatePresence onExitComplete={() => setRenderedProduct(null)}>
      {isOpen && activeProduct && activeColorway && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quickview-title"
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
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.982 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: shouldReduceMotion ? 0.01 : 0.32, ease: EDITORIAL_EASE }}
            className="relative z-10 w-full max-w-3xl bg-[#F7F1E9] border border-[#E5DBCF] shadow-2xl grid grid-cols-1 md:grid-cols-12 overflow-hidden max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick view"
              className="absolute top-2.5 right-2.5 z-20 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#111111] hover:text-[#B69A68] transition-colors bg-[#F7F1E9]/85"
            >
              <X className="w-5 h-5" strokeWidth={1.4} />
            </button>

            {/* Image Side */}
            <div className="md:col-span-6 bg-[#F5EEE5] border-b md:border-b-0 md:border-r border-[#E5DBCF] aspect-[4/3] md:aspect-auto flex items-center justify-center">
              <ProductVisual
                name={activeProduct.name}
                silhouette={activeProduct.silhouette}
                colorway={activeColorway}
                primaryPhoto={activeProduct.primaryPhoto}
                usePhoto={selectedColorIdx === 0 && Boolean(activeProduct.primaryPhoto)}
              />
            </div>

            {/* Details Side */}
            <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-[#B69A68]">
                  {activeProduct.collectionLabel} COLLECTION
                </p>
                <h2
                  id="quickview-title"
                  className="mt-1.5 font-serif text-[28px] tracking-[0.04em] text-[#111111] font-normal"
                >
                  {activeProduct.name}
                </h2>
                <p className="mt-1 text-[16px] text-[#111111] tabular-nums">
                  ${activeProduct.price}
                </p>

                <p className="mt-4 text-[13px] leading-relaxed text-[#777067]">
                  {activeProduct.description}
                </p>

                {/* Colorway Switcher with 44px touch targets */}
                <div className="mt-5">
                  <p className="text-[10px] tracking-[0.16em] uppercase text-[#777067] mb-1">
                    Finish: <span className="text-[#111111]">{activeColorway.name}</span>
                  </p>
                  <div className="flex items-center -ml-2">
                    {activeProduct.colorways.map((cw, idx) => (
                      <button
                        key={cw.id}
                        type="button"
                        onClick={() => setSelectedColorIdx(idx)}
                        aria-label={`Select ${cw.name}`}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B69A68]"
                      >
                        <span
                          className={`w-6 h-6 rounded-full border transition-all block ${
                            idx === selectedColorIdx
                              ? 'border-[#111111] ring-1 ring-[#B69A68] ring-offset-2 ring-offset-[#F7F1E9]'
                              : 'border-[#D6C2A0]'
                          }`}
                          style={{ backgroundColor: cw.frameColor }}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-[#E5DBCF] text-[11px] text-[#777067] space-y-1">
                  <p>{activeProduct.material}</p>
                  <p className="tabular-nums">
                    Measurements: {activeProduct.dimensions.lensWidth} □{' '}
                    {activeProduct.dimensions.bridge} — {activeProduct.dimensions.temple} mm
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={handleAdd}
                    className="flex-1 min-h-[44px] bg-[#111111] hover:bg-[#2A2A2A] text-white text-[11px] tracking-[0.2em] uppercase flex items-center justify-center gap-2 transition-colors"
                  >
                    {justAdded ? (
                      <>
                        <Check className="w-4 h-4 text-[#D6C2A0]" strokeWidth={1.6} />
                        <span>ADDED TO BAG</span>
                      </>
                    ) : (
                      <span>ADD TO BAG</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleWishlist(activeProduct.id)}
                    aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                    className="min-w-[44px] min-h-[44px] border border-[#D6C2A0] hover:border-[#111111] flex items-center justify-center bg-[#F5EEE5] transition-colors"
                  >
                    <Heart
                      className="w-4 h-4"
                      strokeWidth={1.5}
                      fill={isWishlisted ? '#B69A68' : 'none'}
                      color={isWishlisted ? '#B69A68' : '#111111'}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewFullDetails(activeProduct.id);
                  }}
                  className="w-full min-h-[44px] py-2 text-[10px] tracking-[0.2em] uppercase text-[#111111] hover:text-[#B69A68] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>VIEW FULL SPECIFICATIONS</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
