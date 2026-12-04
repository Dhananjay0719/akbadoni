import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Emblem from './Emblem';
import LangToggle from './LangToggle';
import { ListenButton } from './ListenBar';
import { features } from '../lib/features';
import { Mail, Phone } from './Icons';
import { useLang } from '../lib/i18n';
import { navItems, useSite } from '../lib/site';
import { useFocusTrap, useScrollDirection, useScrolled } from '../lib/hooks';
import { telHref } from '../lib/format';
import { TLink, TNavLink } from '../lib/nav';

export default function Header() {
  const { data } = useSite();
  const { c } = useLang();
  const scrolled = useScrolled(24);
  const dir = useScrollDirection();
  const [open, setOpen] = useState(false);
  const panel = useRef(null);
  const { pathname } = useLocation();
  const items = navItems(data, c);
  const s = data?.settings || {};
  const contact = s.contact || {};
  const name = s.name || 'Ajay Kumar Badoni';
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => setOpen(false), [pathname]);
  useFocusTrap(panel, open, close);

  const solid = scrolled || open;
  const tucked = dir === 'down' && !open;

  return (
    <>
      <header className={`site-header ${solid ? 'is-solid' : ''} ${tucked ? 'is-tucked' : ''}`} data-noread="">
        <div className="wrap flex items-center justify-between gap-4 sm:gap-5">
          <TLink to="/" className="group flex min-w-0 items-center gap-2 text-ivory-50 sm:gap-3" aria-label={c.nav.homeLabel(name)}>
            <span className="header-emblem"><Emblem className="h-7 w-7 text-gold-300 sm:h-9 sm:w-9" /></span>
            <span className="min-w-0 leading-none">
              <span className="header-name block truncate font-name font-medium tracking-[0.01em]">{name}</span>
              <span className="caps mt-1.5 block text-[0.6rem] font-medium !tracking-[0.36em] text-gold-400">{s.designation || c.common.advocate}</span>
            </span>
          </TLink>

          <nav aria-label={c.nav.primary} className="hidden xl:block">
            <ul className="flex items-center gap-7">
              {items.filter((i) => i.to !== '/').map((item) => (
                <li key={item.to}>
                  <TNavLink to={item.to} end={item.end} className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
                    {item.label}
                  </TNavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {features.listen && <ListenButton className="max-sm:!hidden" />}
            <LangToggle />
            {contact.phone && (
              <a href={telHref(contact.phone)} className="header-call max-sm:!hidden" aria-label={c.call.aria(contact.phone)}>
                <Phone className="h-4 w-4" />
                <span className="hidden whitespace-nowrap 2xl:inline">{contact.phone}</span>
              </a>
            )}
            <button type="button" className={`burger xl:hidden ${open ? 'is-open' : ''}`} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? c.nav.close : c.nav.open} onClick={() => setOpen((v) => !v)}>
              <span /><span /><span />
            </button>
          </div>
        </div>
        <span className="header-hairline" aria-hidden="true" />
      </header>

      {/* Full-screen navigation — a sibling of <header>, whose transform would otherwise contain it. */}
      <div id="mobile-nav" ref={panel} className={`menu ${open ? 'is-open' : ''}`} aria-hidden={!open} inert={!open} data-lenis-prevent="" data-noread="">
        <span className="menu-cols" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        <nav aria-label={c.nav.mobile} className="wrap relative flex min-h-full flex-col pb-8 pt-28">
          <ul>
            {items.map((item, i) => (
              <li key={item.to} style={{ '--i': i }}>
                <TNavLink to={item.to} end={item.end} onClick={close} className={({ isActive }) => `menu-link ${isActive ? 'is-active' : ''}`}>
                  <span className="menu-num" aria-hidden="true">§ {i + 1}</span>
                  {item.label}
                </TNavLink>
              </li>
            ))}
          </ul>
          <div className="menu-foot" style={{ '--i': items.length }}>
            {contact.phone && <a href={telHref(contact.phone)} className="flex items-center gap-3 text-[1.15rem] text-gold-200"><Phone className="h-5 w-5" />{contact.phone}</a>}
            {contact.email && <a href={`mailto:${contact.email}`} className="flex items-center gap-3 break-all text-ivory-100/75"><Mail className="h-5 w-5 shrink-0" />{contact.email}</a>}
            {features.listen && <ListenButton withLabel className="self-start sm:!hidden" />}
          </div>
        </nav>
      </div>
    </>
  );
}
