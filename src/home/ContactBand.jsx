import { useRef } from 'react';
import { GavelArt } from '../components/Gavel';
import { ArrowRight, Mail, MapPin, Social } from '../components/Icons';
import Split from '../components/Split';
import { Reveal } from '../components/ui';
import { useLang } from '../lib/i18n';
import { handleOf, telHref } from '../lib/format';
import { gsap, reducedMotion, ScrollTrigger, useMotion } from '../lib/motion';
import { TLink } from '../lib/nav';

/** Oxblood leather, the telephone number in foil, and a gavel that falls. */
export default function ContactBand({ s }) {
  const { c, lang } = useLang();
  const k = s.contact || {};
  const insta = s.social?.instagram;
  const strike = useRef(null);

  const ref = useMotion(({ q, reduced }) => {
    if (reduced) return undefined;
    const t = gsap.timeline({ paused: true });
    t.set(q('.gavel-hammer'), { rotate: 0 })
      .to(q('.gavel-hammer'), { rotate: 34, duration: 0.42, ease: 'power2.out' })
      .to(q('.gavel-hammer'), { rotate: 0, duration: 0.14, ease: 'power4.in' }, '+=0.06')
      .addLabel('hit')
      .to(q('.gavel-hammer'), { rotate: 8, duration: 0.14, ease: 'power2.out' }, 'hit')
      .to(q('.gavel-hammer'), { rotate: 0, duration: 0.12, ease: 'power2.in' }, 'hit+=0.14')
      .fromTo(q('.gavel-block'), { scaleY: 0.9, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.45, ease: 'elastic.out(1, 0.4)' }, 'hit')
      .fromTo(q('.band-ring'), { scale: 0.1, opacity: 0.9 }, { scale: 1, opacity: 0, duration: 1.5, ease: 'power2.out', stagger: 0.11 }, 'hit')
      .fromTo(q('.band-no'), { y: 0 }, { y: 3, duration: 0.05, repeat: 3, yoyo: true, ease: 'none' }, 'hit');
    strike.current = t;
    gsap.fromTo(q('.band-digit'), { yPercent: 110 }, { yPercent: 0, duration: 1.2, stagger: 0.03, scrollTrigger: { trigger: q('.band-no'), start: 'top 88%', once: true } });
    ScrollTrigger.create({ trigger: q('.band-gavel'), start: 'top 78%', once: true, onEnter: () => t.delay(0.5).restart(true) });
    return undefined;
  }, [lang]);

  const again = () => {
    const t = strike.current;
    if (t && !t.isActive() && !reducedMotion()) t.delay(0).restart();
  };

  return (
    <section ref={ref} className="band leather" aria-labelledby="band-title">
      <span className="band-stitch" aria-hidden="true" />
      <span className="band-vignette" aria-hidden="true" />
      <div className="wrap relative text-center">
        <span className="band-gavel" aria-hidden="true">
          <i className="band-ring" /><i className="band-ring" /><i className="band-ring" />
          <GavelArt className="relative h-28 w-40 sm:h-32 sm:w-48" />
        </span>
        <Split as="h2" id="band-title" className="mt-8 text-[2.1rem] text-ivory-50 sm:text-[3rem]">{c.home.contactTitle}</Split>
        {k.phone && (
          <a href={telHref(k.phone)} className="band-no" aria-label={c.call.aria(k.phone)} onPointerEnter={again}>
            {k.phone.split(' ').map((part, i) => (
              <span key={i} className="band-part" aria-hidden="true">
                {[...part].map((d, n) => <span key={n} className="band-digit foil">{d}</span>)}
              </span>
            ))}
          </a>
        )}
        {k.email && (
          <Reveal className="mt-5">
            <a href={`mailto:${k.email}`} className="band-mail"><Mail className="h-5 w-5 shrink-0" /><span>{k.email}</span></a>
          </Reveal>
        )}
        {(k.mapUrl || insta) && (
          <Reveal delay={60} className="band-links">
            {k.mapUrl && (
              <a href={k.mapUrl} target="_blank" rel="noopener noreferrer" className="band-link" aria-label={`${c.call.map} (${c.common.newTab})`}>
                <MapPin className="h-[1.1rem] w-[1.1rem] shrink-0" />
                <span>{c.call.map}</span>
              </a>
            )}
            {insta && (
              <a href={insta} target="_blank" rel="noopener noreferrer" className="band-link" aria-label={`${c.call.instagram} ${handleOf(insta)} (${c.common.newTab})`}>
                <Social.instagram className="h-[1.1rem] w-[1.1rem] shrink-0" />
                <span>{handleOf(insta) || c.call.instagram}</span>
              </a>
            )}
          </Reveal>
        )}
        <Reveal as="p" delay={120} className="mx-auto mt-8 max-w-2xl font-text text-[1.1rem] leading-relaxed text-ivory-100/75">{c.home.contactIntro}</Reveal>
        <Reveal delay={180} className="mt-9">
          <TLink to="/contact" className="btn-gold">{c.home.contactEnquiry} <ArrowRight /></TLink>
        </Reveal>
      </div>
    </section>
  );
}
