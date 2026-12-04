import { useEffect, useRef, useState } from 'react';
import { onStage } from './motion';
import { holdScroll } from './smooth';

/** Adds `is-visible` once the element scrolls into view (CSS handles the transition). */
export function useReveal(threshold = 0.12) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) {
      el.classList.add('is-visible');
      return undefined;
    }
    let io;
    const off = onStage(() => {
      io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            el.classList.add('is-visible');
            io.disconnect();
          }
        },
        { threshold, rootMargin: '0px 0px -6% 0px' },
      );
      io.observe(el);
    });
    return () => {
      off();
      io?.disconnect();
    };
  }, [threshold]);
  return ref;
}

/** True while (or once, with `once`) the element is within `margin` of the viewport. */
export function useInView({ margin = '0px', once = false, threshold = 0 } = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) {
      setInView(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && once) io.disconnect();
      },
      { rootMargin: margin, threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin, once, threshold]);
  return [ref, inView];
}

export function useScrolled(offset = 24) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > offset);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [offset]);
  return scrolled;
}

/** 'up' | 'down' — used to tuck the header away while reading down the page. */
export function useScrollDirection(threshold = 8) {
  const [dir, setDir] = useState('up');
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < threshold) return;
      setDir(y > last && y > 160 ? 'down' : 'up');
      last = y;
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [threshold]);
  return dir;
}

/** Keeps document title / description in sync during client-side navigation. */
export function usePageMeta(title, description) {
  useEffect(() => {
    if (title) document.title = title;
    if (description) {
      const m = document.querySelector('meta[name="description"]');
      if (m) m.setAttribute('content', description);
    }
  }, [title, description]);
}

/** Traps focus inside `ref` while `active`, closes on Escape, restores focus afterwards. */
export function useFocusTrap(ref, active, onClose) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!active) return undefined;
    const prev = document.activeElement;
    const node = ref.current;
    const focusables = () =>
      Array.from(node?.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') || []).filter(
        (n) => n.offsetParent !== null || n === document.activeElement,
      );
    const first = node?.querySelector('[data-autofocus]') || focusables()[0];
    (first || node)?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape' && close.current) {
        e.preventDefault();
        close.current();
      } else if (e.key === 'Tab') {
        const els = focusables();
        if (!els.length) return;
        const a = els[0];
        const z = els[els.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const release = holdScroll();
    return () => {
      document.removeEventListener('keydown', onKey);
      release();
      if (prev && prev.focus) prev.focus({ preventScroll: true });
    };
  }, [ref, active]);
}
