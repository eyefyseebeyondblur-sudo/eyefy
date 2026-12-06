import { useEffect } from 'react';

let activeScrollLocks = 0;
let savedOverflow = '';
let savedPaddingRight = '';

function acquireBodyScrollLock() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (activeScrollLocks === 0) {
    savedOverflow = document.body.style.overflow;
    savedPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
  }
  activeScrollLocks += 1;
}

function releaseBodyScrollLock() {
  if (typeof document === 'undefined' || activeScrollLocks === 0) return;
  activeScrollLocks = Math.max(0, activeScrollLocks - 1);
  if (activeScrollLocks === 0) {
    document.body.style.overflow = savedOverflow;
    document.body.style.paddingRight = savedPaddingRight;
  }
}

export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    acquireBodyScrollLock();
    return () => {
      releaseBodyScrollLock();
    };
  }, [locked]);
}
