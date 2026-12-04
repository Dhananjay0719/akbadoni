import { useEffect, useState } from 'react';
import AreaIcon from '../components/AreaIcon';
import { ArrowRight, Mail, Phone } from '../components/Icons';
import Split from '../components/Split';
import { EmptyState, PageHeader, Reveal } from '../components/ui';
import { useLang } from '../lib/i18n';
import { areasOf, roman, telHref } from '../lib/format';
import { usePageMeta } from '../lib/hooks';
import { TLink } from '../lib/nav';
import { useSite } from '../lib/site';
import { scrollToY } from '../lib/smooth';

export default function PracticeAreas() {
  const { data } = useSite();
  const { c } = useLang();
  const p = c.practice;
  const s = data.settings;
  const areas = s.practiceAreas || [];
  const contact = s.contact || {};
  const [active, setActive] = useState(areas[0]?.id);
  usePageMeta(p.meta(s.name));

  // The index follows the reader down the page.
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        const on = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (on) setActive(on.target.id);
      },
      { rootMargin: '-35% 0px -50% 0px' },
    );
    document.querySelectorAll('.area-row').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [areas.length]);

  const jump = (e, id) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    window.history.replaceState(window.history.state, '', `#${id}`);
    scrollToY(el, { offset: -110 });
  };

  return (
    <>
      <PageHeader eyebrow={p.eyebrow} title={p.title} intro={p.intro} crumbs={[[p.crumb]]} vignette="colonnade" />
      <section className="paper py-16 sm:py-24">
        <div className="wrap">
          {areas.length ? (
            <div className="grid gap-12 lg:grid-cols-12">
              <nav className="hidden lg:col-span-4 lg:block xl:col-span-3" aria-label={p.title} data-noread="">
                <ol className="area-index">
                  {areas.map((a, i) => (
                    <li key={a.id}>
                      <a href={`#${a.id}`} className={active === a.id ? 'is-active' : ''} aria-current={active === a.id ? 'true' : undefined} onClick={(e) => jump(e, a.id)}>
                        <span aria-hidden="true">{roman(i)}</span>
                        {a.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
              <ol className="lg:col-span-8 xl:col-span-9">
                {areas.map((a, i) => {
                  const keys = areasOf(a.legalArea);
                  const count = keys.length ? data.judgements.filter((j) => keys.includes(j.legalArea)).length : 0;
                  return (
                    <li key={a.id} id={a.id} className="area-row">
                      <Reveal className="area-medal"><AreaIcon area={a} className="h-14 w-14 sm:h-16 sm:w-16" /></Reveal>
                      <div>
                        <span className="font-display text-[1.1rem] text-gold-600" aria-hidden="true">{roman(i)}</span>
                        <Split as="h2" className="mt-1 text-[2rem] sm:text-[2.6rem]">{a.title}</Split>
                        <Reveal as="p" delay={90} className="body-text mt-4 max-w-[40rem] text-stone-600 text-pretty">{a.description}</Reveal>
                        {count > 0 && (
                          <Reveal delay={140} className="mt-5">
                            <TLink to={`/judgements?area=${encodeURIComponent(keys[0])}`} className="link-arrow text-gold-700 hover:text-ink-900">{c.home.related(count)} <ArrowRight /></TLink>
                          </Reveal>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : (
            <EmptyState title={p.empty} />
          )}

          {(contact.phone || contact.email) && (
            <Reveal className="mt-14 flex flex-wrap items-center gap-x-10 gap-y-4 border-y border-gold-600/30 py-7">
              {contact.phone && <a href={telHref(contact.phone)} className="figures inline-flex items-center gap-3 text-[1.7rem] text-ink-900 hover:text-gold-700"><Phone className="h-5 w-5 text-gold-600" />{contact.phone}</a>}
              {contact.email && <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-3 break-all text-[1.1rem] text-ink-900 hover:text-gold-700"><Mail className="h-5 w-5 shrink-0 text-gold-600" />{contact.email}</a>}
            </Reveal>
          )}
          <p className="mt-10 max-w-3xl text-[0.92rem] leading-relaxed text-stone-500">{c.common.bci}</p>
        </div>
      </section>
    </>
  );
}
