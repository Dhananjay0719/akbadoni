// Language of the whole interface: English or Hindi. English ships with the site; the Hindi
// interface copy and content are downloaded only when Hindi is chosen.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import en from '../i18n/en';
import { reducedMotion } from './motion';

const KEY = 'akb.lang';
const LangContext = createContext(null);
const cache = { en: { copy: en, content: null } };

const valid = (l) => l === 'hi' || l === 'en';
const storage = (kind, run) => {
  try {
    return run(window[kind]);
  } catch {
    return null; // private browsing: the choice lasts until the page is closed
  }
};

/** ?lang= in the address wins (and lasts for the visit), then the last choice, then the browser's language. */
export function preferredLang() {
  const q = new URLSearchParams(window.location.search).get('lang');
  if (valid(q)) {
    storage('sessionStorage', (s) => s.setItem(KEY, q));
    return q;
  }
  const saved = storage('sessionStorage', (s) => s.getItem(KEY)) || storage('localStorage', (s) => s.getItem(KEY));
  if (valid(saved)) return saved;
  return (navigator.language || '').toLowerCase().startsWith('hi') ? 'hi' : 'en';
}

export async function loadLang(lang) {
  if (cache[lang]) return cache[lang];
  const [copy, content] = await Promise.all([import('../i18n/hi'), import('../i18n/content.hi')]);
  cache.hi = { copy: copy.default, content };
  return cache.hi;
}

export const htmlLang = (lang) => (lang === 'hi' ? 'hi-IN' : 'en-IN');

export function LangProvider({ initial = 'en', children }) {
  const [lang, setState] = useState(cache[initial] ? initial : 'en');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.documentElement.lang = htmlLang(lang);
  }, [lang]);

  const setLang = useCallback(
    async (next, origin) => {
      if (next === lang || busy) return;
      setBusy(true);
      try {
        await loadLang(next);
        storage('localStorage', (x) => x.setItem(KEY, next));
        storage('sessionStorage', (x) => x.removeItem(KEY));
        // A shared ?lang= link should not override the choice just made.
        const url = new URL(window.location.href);
        if (url.searchParams.has('lang')) {
          url.searchParams.delete('lang');
          window.history.replaceState(window.history.state, '', url);
        }
        const apply = () => {
          document.documentElement.lang = htmlLang(next);
          flushSync(() => setState(next));
        };
        if (!document.startViewTransition || reducedMotion()) {
          apply();
          return;
        }
        // The new language opens outwards from the toggle.
        const r = origin?.getBoundingClientRect?.();
        const x = r ? r.left + r.width / 2 : window.innerWidth / 2;
        const y = r ? r.top + r.height / 2 : 0;
        const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        const vt = document.startViewTransition(apply);
        await vt.ready;
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 900, easing: 'cubic-bezier(0.76, 0, 0.24, 1)', pseudoElement: '::view-transition-new(root)' },
        );
        await vt.finished;
      } catch {
        /* the dictionary could not be downloaded: stay in the current language */
      } finally {
        setBusy(false);
      }
    },
    [lang, busy],
  );

  const value = useMemo(() => ({ lang, hi: lang === 'hi', c: cache[lang].copy, content: cache[lang].content, setLang, busy }), [lang, setLang, busy]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used inside LangProvider');
  return ctx;
}
