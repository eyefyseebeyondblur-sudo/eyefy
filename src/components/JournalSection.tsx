import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { JOURNAL_ARTICLES, JournalArticle } from '../data/editorial';

interface JournalSectionProps {
  onSelectArticle: (article: JournalArticle) => void;
  onViewAllStories?: () => void;
}

export const JournalSection: React.FC<JournalSectionProps> = ({ onSelectArticle }) => {
  const prefersReducedMotion = useReducedMotion();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [touchedId, setTouchedId] = useState<string | null>(null);

  return (
    <section className="py-12 sm:py-16 lg:py-[72px] bg-[#F7F1E9] border-b border-[#E5DBCF]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 lg:px-12">
        {/* 3 Editorial Photo Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {JOURNAL_ARTICLES.map((article) => {
            const isPoppedOut = hoveredId === article.id || touchedId === article.id;
            return (
              <motion.article
                key={article.id}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') {
                    setHoveredId(article.id);
                  }
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse') {
                    setHoveredId((prev) => (prev === article.id ? null : prev));
                  } else {
                    setTouchedId((prev) => (prev === article.id ? null : prev));
                  }
                }}
                onPointerDown={(e) => {
                  if (e.pointerType !== 'mouse') {
                    setTouchedId(article.id);
                  }
                }}
                onPointerUp={(e) => {
                  if (e.pointerType !== 'mouse') {
                    setTouchedId((prev) => (prev === article.id ? null : prev));
                  }
                }}
                onPointerCancel={() =>
                  setTouchedId((prev) => (prev === article.id ? null : prev))
                }
                animate={
                  prefersReducedMotion
                    ? undefined
                    : isPoppedOut
                    ? { scale: 1.035, y: -6, boxShadow: '0 18px 34px rgba(17, 17, 17, 0.14)' }
                    : { scale: 1, y: 0, boxShadow: '0 0px 0px rgba(17, 17, 17, 0)' }
                }
                transition={{ type: 'spring', stiffness: 260, damping: 26, mass: 0.8 }}
                style={{ zIndex: isPoppedOut ? 10 : 1 }}
                className="relative group bg-[#F5EEE5] border border-[#E5DBCF] hover:border-[#B69A68] transition-colors duration-300 flex flex-col will-change-transform"
              >
                <button
                  type="button"
                  onClick={() => onSelectArticle(article)}
                  aria-label={article.title}
                  className="text-left flex flex-col h-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111]"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE0D2]">
                    <img
                      src={article.image}
                      alt={article.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      style={{ objectPosition: article.imagePosition || 'center' }}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                </button>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
