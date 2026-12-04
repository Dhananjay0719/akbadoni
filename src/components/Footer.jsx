import { Link } from 'react-router-dom';
import Courthouse from './Courthouse';
import Emblem from './Emblem';
import { Lock, Mail, MapPin, Phone, Social } from './Icons';
import Split from './Split';
import { useLang } from '../lib/i18n';
import { navItems, useSite } from '../lib/site';
import { telHref } from '../lib/format';
import { TLink } from '../lib/nav';

const SOCIAL_LABELS = { youtube: 'YouTube', instagram: 'Instagram', linkedin: 'LinkedIn', facebook: 'Facebook', x: 'X' };

export default function Footer() {
  const { data } = useSite();
  const { c } = useLang();
  const s = data?.settings || {};
  const contact = s.contact || {};
  const social = Object.entries(s.social || {}).filter(([, v]) => v);
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer dark-texture grain">
      <div className="wrap relative z-10 pt-20 sm:pt-28">
        <figure className="mx-auto max-w-4xl text-center">
          <Split as="blockquote" className="font-display text-[1.55rem] font-normal italic leading-[1.35] text-ivory-50 sm:text-[2.2rem]">{c.footer.article}</Split>
          <figcaption className="eyebrow mt-6 text-gold-400">{c.footer.articleCite}</figcaption>
        </figure>
        <Courthouse className="mt-12 block w-full text-gold-400/70 sm:mt-16" />
      </div>
      <div className="hairline" aria-hidden="true" />

      <div className="wrap relative z-10 grid gap-12 py-14 md:grid-cols-12 md:py-16">
        <div className="md:col-span-5">
          <TLink to="/" className="inline-flex items-center gap-4">
            <Emblem className="h-12 w-12 text-gold-300" />
            <span>
              <span className="block font-name text-[1.6rem] font-medium leading-tight text-ivory-50">{s.name}</span>
              <span className="caps mt-1 block text-[0.64rem] !tracking-[0.34em] text-gold-400">{s.designation || c.common.advocate}</span>
            </span>
          </TLink>
          <p className="mt-6 max-w-sm font-text text-[1.04rem] leading-relaxed text-ivory-100/70">{c.footer.years(s.experienceYears, s.location)}</p>
          {s.roles?.[0] && <p className="mt-3 max-w-sm font-text text-[1.04rem] italic leading-relaxed text-gold-200/85">{s.roles[0]}</p>}
          {social.length > 0 && (
            <ul className="mt-6 flex gap-2" aria-label={c.footer.social}>
              {social.map(([k, url]) => {
                const Icon = Social[k];
                return (
                  <li key={k}>
                    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 w-10 items-center justify-center border border-ivory-100/15 text-ivory-100/80 transition-colors hover:border-gold-400 hover:text-gold-300" aria-label={`${SOCIAL_LABELS[k]} (${c.common.newTab})`}>
                      {Icon ? <Icon className="h-[1.1rem] w-[1.1rem]" /> : null}
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <nav aria-label={c.footer.navigate} className="md:col-span-3" data-noread="">
          <h2 className="eyebrow mb-5 font-sans text-gold-400">{c.footer.navigate}</h2>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[0.98rem] md:grid-cols-1">
            {navItems(data, c).map((i) => (
              <li key={i.to}>
                <TLink to={i.to} className="footer-link">{i.to === '/practice-areas' ? c.nav.practiceFull : i.label}</TLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-4">
          <h2 className="eyebrow mb-5 font-sans text-gold-400">{c.footer.contact}</h2>
          <ul className="space-y-3.5 text-[1rem] text-ivory-100/80">
            {contact.phone && (
              <li className="flex gap-3">
                <Phone className="mt-1.5 h-4 w-4 shrink-0 text-gold-400" />
                <a href={telHref(contact.phone)} className="footer-link figures text-[1.35rem] !text-ivory-50">{contact.phone}</a>
              </li>
            )}
            {contact.email && (
              <li className="flex gap-3">
                <Mail className="mt-1.5 h-4 w-4 shrink-0 text-gold-400" />
                <a href={`mailto:${contact.email}`} className="footer-link break-all">{contact.email}</a>
              </li>
            )}
            <li className="flex gap-3">
              <MapPin className="mt-1.5 h-4 w-4 shrink-0 text-gold-400" />
              {contact.mapUrl ? (
                <a href={contact.mapUrl} target="_blank" rel="noopener noreferrer" className="footer-link whitespace-pre-line" aria-label={`${contact.address || s.location}: ${c.call.map} (${c.common.newTab})`}>{contact.address || s.location}</a>
              ) : (
                <span className="whitespace-pre-line">{contact.address || s.location}</span>
              )}
            </li>
            <li><TLink to="/contact" className="link-arrow mt-2 text-gold-300 hover:text-gold-200">{c.footer.enquiry}</TLink></li>
          </ul>
        </div>
      </div>

      <div className="relative z-10 border-t border-ivory-100/10">
        <div className="wrap py-7 text-[0.84rem] leading-relaxed text-ivory-100/55">
          <p className="max-w-4xl">{c.footer.bci}</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>{c.footer.rights(year, s.name)}</p>
            <ul className="flex flex-wrap items-center gap-x-6 gap-y-2" data-noread="">
              <li><TLink to="/disclaimer" className="footer-link">{c.footer.disclaimer}</TLink></li>
              <li><TLink to="/privacy" className="footer-link">{c.footer.privacy}</TLink></li>
              <li><Link to="/diary" rel="nofollow" className="footer-link inline-flex items-center gap-1.5"><Lock className="h-3.5 w-3.5" />{c.footer.signin}</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
