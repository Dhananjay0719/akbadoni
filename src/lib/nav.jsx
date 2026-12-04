// Page changes: a colonnade rises over the page, the page changes behind it, and the columns part.
import { createContext, forwardRef, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Link, NavLink, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import Curtain from '../components/Curtain';
import { coverStage, reducedMotion, ScrollTrigger, uncoverStage } from './motion';
import { holdScroll, scrollToY } from './smooth';

const NavContext = createContext({ go: null });
const frames = (n) => new Promise((r) => {
  const step = (k) => (k ? requestAnimationFrame(() => step(k - 1)) : r());
  step(n);
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function NavProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const curtain = useRef(null);
  const busy = useRef(false);
  const committed = useRef(null);

  useLayoutEffect(() => {
    committed.current?.();
    committed.current = null;
  }, [location.key]);

  const go = useCallback(
    async (to, opts) => {
      const url = new URL(to, window.location.href);
      const path = url.pathname + url.search + url.hash;
      if (reducedMotion() || url.pathname === window.location.pathname || !curtain.current) {
        navigate(path, opts);
        return;
      }
      if (busy.current) return;
      busy.current = true;
      coverStage();
      const release = holdScroll();
      try {
        await curtain.current.close();
        const done = new Promise((r) => {
          committed.current = r;
        });
        navigate(path, opts);
        await Promise.race([done, wait(1200)]);
        await frames(2);
        ScrollTrigger.refresh();
        release();
        const opening = curtain.current.open();
        uncoverStage();
        await opening;
      } finally {
        release();
        uncoverStage();
        busy.current = false;
      }
    },
    [navigate],
  );

  const value = useMemo(() => ({ go }), [go]);
  return (
    <NavContext.Provider value={value}>
      {children}
      <Curtain ref={curtain} />
    </NavContext.Provider>
  );
}

export const useGo = () => useContext(NavContext).go;

const plain = (e, rest) => e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (rest.target && rest.target !== '_self');

function useTransitionClick(to, onClick, replace, rest) {
  const go = useGo();
  return (e) => {
    onClick?.(e);
    if (!go || plain(e, rest)) return;
    e.preventDefault();
    go(typeof to === 'string' ? to : `${to.pathname || ''}${to.search || ''}${to.hash || ''}`, { replace });
  };
}

/** Link with the page transition. */
export const TLink = forwardRef(function TLink({ to, onClick, replace, ...rest }, ref) {
  return <Link ref={ref} to={to} onClick={useTransitionClick(to, onClick, replace, rest)} {...rest} />;
});

export const TNavLink = forwardRef(function TNavLink({ to, onClick, replace, ...rest }, ref) {
  return <NavLink ref={ref} to={to} onClick={useTransitionClick(to, onClick, replace, rest)} {...rest} />;
});

const positions = new Map();

/** New pages start at the top; Back and Forward return to where the visitor was. */
export function ScrollManager() {
  const location = useLocation();
  const type = useNavigationType();
  const last = useRef(location.pathname);
  const first = useRef(true);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const auto = () => {
      window.history.scrollRestoration = 'auto'; // lets the browser restore the place on reload
    };
    window.addEventListener('pagehide', auto);
    return () => window.removeEventListener('pagehide', auto);
  }, []);

  useEffect(() => {
    const save = () => positions.set(location.key, window.scrollY);
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, [location.key]);

  useLayoutEffect(() => {
    const changed = last.current !== location.pathname;
    last.current = location.pathname;
    if (location.hash) {
      const id = requestAnimationFrame(() => {
        const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (el) scrollToY(el, { immediate: changed, offset: -100 });
      });
      return () => cancelAnimationFrame(id);
    }
    if (first.current) {
      first.current = false;
      return undefined;
    }
    if (type === 'POP') {
      const y = positions.get(location.key) || 0;
      scrollToY(y, { immediate: true });
      const id = requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        scrollToY(y, { immediate: true });
      });
      return () => cancelAnimationFrame(id);
    }
    if (changed) scrollToY(0, { immediate: true });
    return undefined;
  }, [location, type]);

  return null;
}
