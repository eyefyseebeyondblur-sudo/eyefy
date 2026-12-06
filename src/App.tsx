import React, { Component, Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ArrowUp } from 'lucide-react';
import {
  CollectionId,
  FaceShapeId,
  PRODUCTS,
  Product,
} from './data/catalog';
import type { JournalArticle } from './data/editorial';
import { Header, NavTarget } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { NewsletterSection } from './components/NewsletterSection';
import { Footer } from './components/Footer';
import type { CatalogFilterMode, SortOption } from './components/CatalogView';
import type { CartItem, ReservationConfirmation } from './components/CartDrawer';
import { CreamShutter } from './components/CreamShutter';
import { EyefyValuesSection } from './components/EyefyValuesSection';
import { VisionWellnessHubSection } from './components/VisionWellnessHubSection';
import { OpticalDetailsSection } from './components/OpticalDetailsSection';
import { EyeCarePrepFaqSection } from './components/EyeCarePrepFaqSection';
import { EyeTestPaymentModal } from './components/EyeTestPaymentModal';

const CatalogView = lazy(() =>
  import('./components/CatalogView').then((m) => ({ default: m.CatalogView }))
);
const ProductDetailView = lazy(() =>
  import('./components/ProductDetailView').then((m) => ({ default: m.ProductDetailView }))
);
const QuickViewModal = lazy(() =>
  import('./components/QuickViewModal').then((m) => ({ default: m.QuickViewModal }))
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const WishlistDrawer = lazy(() =>
  import('./components/WishlistDrawer').then((m) => ({ default: m.WishlistDrawer }))
);
const SearchOverlay = lazy(() =>
  import('./components/SearchOverlay').then((m) => ({ default: m.SearchOverlay }))
);
const FaceShapeGuideView = lazy(() =>
  import('./components/FaceShapeGuideView').then((m) => ({ default: m.FaceShapeGuideView }))
);
const JournalView = lazy(() =>
  import('./components/JournalView').then((m) => ({ default: m.JournalView }))
);
const AccountDrawer = lazy(() =>
  import('./components/AccountInfoModal').then((m) => ({ default: m.AccountDrawer }))
);
const InfoPageView = lazy(() =>
  import('./components/AccountInfoModal').then((m) => ({ default: m.InfoPageView }))
);
const OnlineEyeTestView = lazy(() =>
  import('./components/OnlineEyeTestView').then((m) => ({ default: m.OnlineEyeTestView }))
);
const PhoneLoginModal = lazy(() =>
  import('./components/PhoneLoginModal').then((m) => ({ default: m.PhoneLoginModal }))
);
const MerchantVerificationModal = lazy(() =>
  import('./components/MerchantVerificationModal').then((m) => ({
    default: m.MerchantVerificationModal,
  }))
);
const WebsiteQrModal = lazy(() =>
  import('./components/WebsiteQrModal').then((m) => ({
    default: m.WebsiteQrModal,
  }))
);
const EyeTestGuideModal = lazy(() =>
  import('./components/EyeTestGuideModal').then((m) => ({
    default: m.EyeTestGuideModal,
  }))
);

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F1E9] text-[#111111] flex flex-col items-center justify-center p-6 text-center">
          <p className="text-[11px] tracking-[0.22em] uppercase text-[#9F8354]">EYEFY</p>
          <h1 className="mt-2 font-serif text-[28px] text-[#111111]">
            Unable to finish loading this view
          </h1>
          <p className="mt-2 text-[13px] text-[#5C544B] max-w-md">
            A temporary network interruption occurred while loading page resources.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 px-6 py-2.5 bg-[#111111] text-[#F7F1E9] text-[11px] tracking-[0.18em] uppercase hover:bg-[#2A2622] transition-colors"
          >
            Reload Website
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

type AppView =
  | { name: 'home' }
  | { name: 'catalog' }
  | { name: 'product'; productId: string }
  | { name: 'journal'; article: JournalArticle | null }
  | { name: 'face-guide' }
  | { name: 'eye-test' }
  | { name: 'info'; pageId: string };

const STORAGE_CART_KEY = 'maison_elora_cart_v1';
const STORAGE_WISHLIST_KEY = 'maison_elora_wishlist_v1';
const STORAGE_RESERVATIONS_KEY = 'maison_elora_reservations_v1';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const [view, setView] = useState<AppView>({ name: 'home' });

  // Catalog state
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilterMode>('all');
  const [catalogCollection, setCatalogCollection] = useState<CollectionId | 'all'>('all');
  const [catalogFaceShape, setCatalogFaceShape] = useState<FaceShapeId | 'all'>('all');
  const [catalogSort, setCatalogSort] = useState<SortOption>('featured');

  // Persistent Commerce State
  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>(STORAGE_CART_KEY, []));
  const [wishlist, setWishlist] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_WISHLIST_KEY, [])
  );
  const [reservations, setReservations] = useState<ReservationConfirmation[]>(() =>
    readStorage<ReservationConfirmation[]>(STORAGE_RESERVATIONS_KEY, [])
  );

  // Overlay States
  const [quickViewId, setQuickViewId] = useState<string | null>(null);
  const [quickViewMounted, setQuickViewMounted] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartMounted, setCartMounted] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [wishlistMounted, setWishlistMounted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMounted, setSearchMounted] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountMounted, setAccountMounted] = useState(false);
  const [testPaymentOpen, setTestPaymentOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginMounted, setLoginMounted] = useState(false);
  const [authPhone, setAuthPhone] = useState<string | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [merchantVerifyOpen, setMerchantVerifyOpen] = useState(false);
  const [merchantVerifyMounted, setMerchantVerifyMounted] = useState(false);
  const [merchantToken, setMerchantToken] = useState<string | null>(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrModalMounted, setQrModalMounted] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideMounted, setGuideMounted] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_RESERVATIONS_KEY, JSON.stringify(reservations));
    } catch {
      // Ignore storage quota errors
    }
  }, [reservations]);

  useEffect(() => {
    let rafId: number | null = null;
    const updateScrollFlags = () => {
      rafId = null;
      const y = window.scrollY;
      const scrolled = y > 18;
      const backTop = y > 520;
      setIsScrolled((prev) => (prev === scrolled ? prev : scrolled));
      setShowBackToTop((prev) => (prev === backTop ? prev : backTop));
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScrollFlags);
      }
    };

    updateScrollFlags();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  useEffect(() => {
    void import('./firebase');

    const checkMerchantRoute = () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get('merchant') === '1' || window.location.hash === '#merchant') {
        setMerchantVerifyMounted(true);
        setMerchantVerifyOpen(true);
      }
    };
    checkMerchantRoute();
    window.addEventListener('hashchange', checkMerchantRoute);
    return () => window.removeEventListener('hashchange', checkMerchantRoute);
  }, []);

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleNavigate = (target: NavTarget) => {
    if (target.type === 'home') {
      setView({ name: 'home' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (target.type === 'catalog') {
      setCatalogFilter(target.filter ?? 'all');
      setCatalogCollection(target.collection ?? 'all');
      setCatalogFaceShape('all');
      setView({ name: 'catalog' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (target.type === 'journal') {
      setView({ name: 'journal', article: null });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (target.type === 'face-guide') {
      setView({ name: 'face-guide' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (target.type === 'info') {
      setView({ name: 'info', pageId: target.pageId });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectProduct = (productId: string) => {
    setView({ name: 'product', productId });
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleAddToBag = (product: Product, colorwayName: string) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) => item.productId === product.id && item.colorwayName === colorwayName
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: Math.min(10, next[existingIdx].quantity + 1),
        };
        return next;
      }
      return [...prev, { productId: product.id, colorwayName, quantity: 1 }];
    });
    setCartMounted(true);
    setCartOpen(true);
  };

  const handleUpdateQuantity = (productId: string, colorwayName: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId && item.colorwayName === colorwayName) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: Math.min(10, nextQty) } : null;
          }
          return item;
        })
        .filter((entry): entry is CartItem => Boolean(entry))
    );
  };

  const handleRemoveCartItem = (productId: string, colorwayName: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.colorwayName === colorwayName)
      )
    );
  };

  const handleScrollToCommunity = () => {
    setView({ name: 'home' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const quickViewProduct = quickViewId
    ? PRODUCTS.find((p) => p.id === quickViewId) ?? null
    : null;

  const activeProduct =
    view.name === 'product'
      ? PRODUCTS.find((p) => p.id === view.productId) ?? PRODUCTS[0]
      : null;

  const viewKey =
    view.name === 'product'
      ? `product-${view.productId}`
      : view.name === 'journal'
      ? `journal-${view.article?.id ?? 'index'}`
      : view.name === 'info'
      ? `info-${view.pageId}`
      : view.name;

  return (
    <AppErrorBoundary>
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen flex flex-col bg-[#F7F1E9] text-[#111111]">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2.5 focus:bg-[#111111] focus:text-[#F7F1E9] focus:border focus:border-[#D6C2A0] focus:text-[11px] focus:tracking-[0.18em] focus:uppercase"
          >
            Skip to main content
          </a>
          <CreamShutter />
        <Header
          cartCount={totalCartCount}
          wishlistCount={wishlist.length}
          isScrolled={isScrolled}
          authenticatedPhone={authPhone}
          onNavigate={handleNavigate}
          onOpenSearch={() => {
            setSearchMounted(true);
            setSearchOpen(true);
          }}
          onOpenAccount={() => {
            setAccountMounted(true);
            setAccountOpen(true);
          }}
          onOpenWishlist={() => {
            setWishlistMounted(true);
            setWishlistOpen(true);
          }}
          onOpenCart={() => {
            setCartMounted(true);
            setCartOpen(true);
          }}
          onOpenLogin={() => {
            setLoginMounted(true);
            setLoginOpen(true);
          }}
          onOpenGuide={() => {
            setGuideMounted(true);
            setGuideOpen(true);
          }}
          onOpenQr={() => {
            setQrModalMounted(true);
            setQrModalOpen(true);
          }}
          onSelectProduct={handleSelectProduct}
        />

        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          <AnimatePresence initial={false} mode="wait">
            <motion.div
              key={viewKey}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              {view.name === 'home' && (
                <>
                  <HeroSection
                    onContinueTest={() => {
                      setTestPaymentOpen(true);
                    }}
                  />
                  <EyefyValuesSection
                    onContinueTest={() => setTestPaymentOpen(true)}
                  />
                  <VisionWellnessHubSection
                    onContinueTest={() => setTestPaymentOpen(true)}
                  />
                  <OpticalDetailsSection
                    onContinueTest={() => setTestPaymentOpen(true)}
                  />
                  <EyeCarePrepFaqSection
                    onContinueTest={() => setTestPaymentOpen(true)}
                  />
                  <NewsletterSection />
                </>
              )}

              <Suspense
                fallback={
                  view.name !== 'home' ? (
                    <div className="py-24 text-center text-[12px] tracking-[0.18em] uppercase text-[#777067]">
                      Loading…
                    </div>
                  ) : null
                }
              >
                {view.name === 'eye-test' && (
                  <OnlineEyeTestView onBack={() => handleNavigate({ type: 'home' })} />
                )}

                {view.name === 'catalog' && (
                  <>
                    <CatalogView
                      filterMode={catalogFilter}
                      selectedCollection={catalogCollection}
                      selectedFaceShape={catalogFaceShape}
                      sortBy={catalogSort}
                      wishlistIds={wishlist}
                      onFilterModeChange={setCatalogFilter}
                      onCollectionChange={setCatalogCollection}
                      onFaceShapeChange={setCatalogFaceShape}
                      onSortChange={setCatalogSort}
                      onToggleWishlist={handleToggleWishlist}
                      onQuickView={(id) => {
                        setQuickViewMounted(true);
                        setQuickViewId(id);
                      }}
                      onSelectProduct={handleSelectProduct}
                      onBackHome={() => handleNavigate({ type: 'home' })}
                    />
                    <NewsletterSection />
                  </>
                )}

                {view.name === 'product' && activeProduct && (
                  <>
                    <ProductDetailView
                      product={activeProduct}
                      wishlistIds={wishlist}
                      onAddToBag={handleAddToBag}
                      onToggleWishlist={handleToggleWishlist}
                      onSelectProduct={handleSelectProduct}
                      onQuickView={(id) => {
                        setQuickViewMounted(true);
                        setQuickViewId(id);
                      }}
                      onBack={() => handleNavigate({ type: 'catalog', filter: 'all' })}
                    />
                    <NewsletterSection />
                  </>
                )}

                {view.name === 'face-guide' && (
                  <>
                    <FaceShapeGuideView
                      wishlistIds={wishlist}
                      onToggleWishlist={handleToggleWishlist}
                      onQuickView={(id) => {
                        setQuickViewMounted(true);
                        setQuickViewId(id);
                      }}
                      onSelectProduct={handleSelectProduct}
                      onBack={() => handleNavigate({ type: 'home' })}
                    />
                    <NewsletterSection />
                  </>
                )}

                {view.name === 'journal' && (
                  <>
                    <JournalView
                      activeArticle={view.article}
                      wishlistIds={wishlist}
                      onSelectArticle={(article) => setView({ name: 'journal', article })}
                      onToggleWishlist={handleToggleWishlist}
                      onQuickView={(id) => {
                        setQuickViewMounted(true);
                        setQuickViewId(id);
                      }}
                      onSelectProduct={handleSelectProduct}
                      onBack={() => {
                        if (view.article) {
                          setView({ name: 'journal', article: null });
                        } else {
                          handleNavigate({ type: 'home' });
                        }
                      }}
                    />
                    <NewsletterSection />
                  </>
                )}

                {view.name === 'info' && (
                  <>
                    <InfoPageView
                      pageId={view.pageId}
                      onBack={() => handleNavigate({ type: 'home' })}
                      onBrowseCatalog={() => handleNavigate({ type: 'catalog', filter: 'all' })}
                    />
                    <NewsletterSection />
                  </>
                )}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>

      <Footer
        onNavigate={handleNavigate}
        onScrollToCommunity={handleScrollToCommunity}
        onOpenMerchantVerify={() => {
          setMerchantVerifyMounted(true);
          setMerchantVerifyOpen(true);
        }}
      />

      {/* Interactive Modals & Drawers (Exit-animated & lazy-loaded on first use) */}
      <EyeTestPaymentModal
        open={testPaymentOpen}
        onClose={() => setTestPaymentOpen(false)}
        onPaymentComplete={() => {
          setTestPaymentOpen(false);
          setView({ name: 'eye-test' });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <Suspense fallback={null}>
        {(quickViewId || quickViewMounted) && (
          <QuickViewModal
            product={quickViewProduct}
            isWishlisted={quickViewProduct ? wishlist.includes(quickViewProduct.id) : false}
            onClose={() => setQuickViewId(null)}
            onAddToBag={handleAddToBag}
            onToggleWishlist={handleToggleWishlist}
            onViewFullDetails={(id) => handleSelectProduct(id)}
          />
        )}

        {(cartOpen || cartMounted) && (
          <CartDrawer
            open={cartOpen}
            items={cart}
            onClose={() => setCartOpen(false)}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveCartItem}
            onClearCart={() => setCart([])}
            onReservationCreated={(res) => setReservations((prev) => [res, ...prev])}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {(wishlistOpen || wishlistMounted) && (
          <WishlistDrawer
            open={wishlistOpen}
            wishlistIds={wishlist}
            onClose={() => setWishlistOpen(false)}
            onRemove={(id) => setWishlist((prev) => prev.filter((item) => item !== id))}
            onMoveToBag={(prod) => {
              setWishlistOpen(false);
              handleAddToBag(prod, prod.colorways[0].name);
            }}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {(searchOpen || searchMounted) && (
          <SearchOverlay
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            onSelectProduct={handleSelectProduct}
            onBrowseAll={() => handleNavigate({ type: 'catalog', filter: 'all' })}
          />
        )}

        {(accountOpen || accountMounted) && (
          <AccountDrawer
            open={accountOpen}
            wishlistCount={wishlist.length}
            cartCount={totalCartCount}
            reservations={reservations}
            onClose={() => setAccountOpen(false)}
            onOpenWishlist={() => {
              setWishlistMounted(true);
              setWishlistOpen(true);
            }}
            onOpenCart={() => {
              setCartMounted(true);
              setCartOpen(true);
            }}
          />
        )}

        {(loginOpen || loginMounted) && (
          <PhoneLoginModal
            open={loginOpen}
            authenticatedPhone={authPhone}
            authToken={authToken}
            onClose={() => setLoginOpen(false)}
            onAuthenticated={(phone, token) => {
              setAuthPhone(phone);
              setAuthToken(token);
            }}
            onLogout={() => {
              setAuthPhone(null);
              setAuthToken(null);
            }}
          />
        )}

        {(merchantVerifyOpen || merchantVerifyMounted) && (
          <MerchantVerificationModal
            open={merchantVerifyOpen}
            merchantToken={merchantToken}
            onAuthenticated={(token) => setMerchantToken(token)}
            onLogout={() => setMerchantToken(null)}
            onClose={() => setMerchantVerifyOpen(false)}
          />
        )}

        {(qrModalOpen || qrModalMounted) && (
          <WebsiteQrModal
            open={qrModalOpen}
            onClose={() => setQrModalOpen(false)}
          />
        )}

        {(guideOpen || guideMounted) && (
          <EyeTestGuideModal
            open={guideOpen}
            onClose={() => setGuideOpen(false)}
            onStartTest={() => {
              setGuideOpen(false);
              setTestPaymentOpen(true);
            }}
          />
        )}
      </Suspense>

        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          title="Back to top"
          className={`fixed bottom-5 right-5 z-30 w-11 h-11 bg-[#111111]/90 hover:bg-[#111111] text-[#D6C2A0] hover:text-white border border-[#D6C2A0]/40 backdrop-blur-sm flex items-center justify-center shadow-lg transition-all duration-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D6C2A0] ${
            showBackToTop
              ? 'opacity-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 translate-y-3 pointer-events-none'
          }`}
        >
          <ArrowUp className="w-4 h-4" strokeWidth={1.6} />
        </button>
        </div>
      </MotionConfig>
    </AppErrorBoundary>
  );
}
