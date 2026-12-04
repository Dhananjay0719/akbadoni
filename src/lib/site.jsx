import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLang } from './i18n';
import { localise } from './localise';

const SiteContext = createContext(null);

function readInitial() {
  try {
    const el = document.getElementById('__SITE__');
    return el ? JSON.parse(el.textContent) : null;
  } catch {
    return null;
  }
}

export function SiteProvider({ children }) {
  const { lang, content } = useLang();
  const [raw, setRaw] = useState(readInitial);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/site', { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setRaw(await res.json());
      setError(null);
    } catch (e) {
      setError(e);
    }
  }, []);

  useEffect(() => {
    if (!raw) refresh();
  }, [raw, refresh]);

  const data = useMemo(() => localise(raw, lang, content), [raw, lang, content]);
  const value = useMemo(() => ({ data, raw, error, refresh }), [data, raw, error, refresh]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}

/** Navigation adapts to the content that actually exists. */
export function navItems(data, c) {
  const items = [
    { to: '/', label: c.nav.home, end: true },
    { to: '/about', label: c.nav.about },
    { to: '/practice-areas', label: c.nav.practice },
    { to: '/judgements', label: c.nav.judgements },
  ];
  if (data?.media?.length) items.push({ to: '/media', label: c.nav.media });
  if (data?.gallery?.length) items.push({ to: '/gallery', label: c.nav.gallery });
  if (data?.testimonials?.length) items.push({ to: '/testimonials', label: c.nav.testimonials });
  items.push({ to: '/contact', label: c.nav.contact });
  return items;
}
