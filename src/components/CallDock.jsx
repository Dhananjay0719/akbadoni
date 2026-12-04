import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Mail, Phone } from './Icons';
import { useLang } from '../lib/i18n';
import { useSite } from '../lib/site';
import { telHref } from '../lib/format';

/** Phones only: call or write from anywhere on the page. Steps aside at the top and at the footer. */
export default function CallDock() {
  const { c, lang } = useLang();
  const { data } = useSite();
  const k = data?.settings?.contact || {};
  const { pathname } = useLocation();
  const [away, setAway] = useState(false); // past the top of the page
  const [near, setNear] = useState(false); // the number is already on screen
  useEffect(() => {
    const on = () => setAway(window.scrollY > window.innerHeight * 0.7);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined;
    const seen = new Set();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
      setNear(seen.size > 0);
    });
    document.querySelectorAll('.site-footer, .band, .contact-lines, .letter').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname, lang]);
  const show = away && !near;
  if (!k.phone && !k.email) return null;
  return (
    <div className={`call-dock no-print ${show ? 'is-up' : ''}`} inert={!show} data-noread="">
      {k.phone && <a href={telHref(k.phone)} className="call-dock-main foil-fill" aria-label={c.call.aria(k.phone)}><Phone className="h-5 w-5" /><span>{k.phone}</span></a>}
      {k.email && <a href={`mailto:${k.email}`} className="call-dock-mail" aria-label={c.call.mailAria(k.email)}><Mail className="h-5 w-5" /></a>}
    </div>
  );
}
