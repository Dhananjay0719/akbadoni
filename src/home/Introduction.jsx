import Guilloche from '../components/Guilloche';
import { ArrowRight } from '../components/Icons';
import Split from '../components/Split';
import { Eyebrow, Reveal } from '../components/ui';
import { useLang } from '../lib/i18n';
import { gsap, useMotion } from '../lib/motion';
import { TLink } from '../lib/nav';

export default function Introduction({ s, no }) {
  const { c, hi } = useLang();
  const ref = useMotion(({ q, reduced }) => {
    if (reduced) return undefined;
    const photo = q('.intro-photo');
    gsap.fromTo(q('.intro-clip'), { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.7, ease: 'swing', scrollTrigger: { trigger: photo, start: 'top 76%', once: true } });
    gsap.fromTo(q('.intro-clip img'), { scale: 1.22, yPercent: -4 }, { scale: 1.06, yPercent: 4, ease: 'none', scrollTrigger: { trigger: photo, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo(q('.intro-frame'), { scaleX: 0, scaleY: 0 }, { scaleX: 1, scaleY: 1, duration: 1.8, ease: 'swing', delay: 0.15, scrollTrigger: { trigger: photo, start: 'top 76%', once: true } });
    gsap.to(q('.intro-rosette'), { rotate: 90, ease: 'none', scrollTrigger: { trigger: photo, start: 'top bottom', end: 'bottom top', scrub: 1 } });
    return undefined;
  });

  return (
    <section ref={ref} className="intro paper" aria-labelledby="intro-title">
      <div className="intro-rosette" aria-hidden="true">
        <Guilloche preset="outer" tone="ink" width={0.45} opacity={0.22} className="w-full" />
      </div>
      <div className="wrap relative grid gap-x-12 gap-y-16 lg:grid-cols-12">
        <div className="lg:col-span-7 xl:col-span-6">
          <Eyebrow no={no}>{c.home.introEyebrow}</Eyebrow>
          <h2 id="intro-title" className="sr-only">{c.home.introTitle(s.name)}</h2>
          <Split as="p" className="mt-7 font-display text-[2.5rem] leading-[1.08] tracking-[-0.012em] text-ink-900 text-balance sm:text-[3.4rem] lg:text-[3.9rem]">{c.home.introLead}</Split>
          <div className="mt-10 max-w-[40rem]">
            {(s.bio || []).slice(0, 2).map((p, i) => (
              <Reveal as="p" key={i} delay={i * 90} className={`body-text text-stone-600 text-pretty ${i ? 'mt-6' : hi ? '' : 'dropcap'}`}>{p}</Reveal>
            ))}
          </div>
          <Reveal className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
            <TLink to="/about" className="btn-ink">{c.home.introMore} <ArrowRight /></TLink>
            {s.roles?.[0] && <p className="max-w-xs font-display text-[1.15rem] italic leading-snug text-gold-700">{s.roles[0]}</p>}
          </Reveal>
        </div>

        <figure className="intro-photo lg:col-span-5 lg:col-start-8">
          <span className="intro-frame" aria-hidden="true" />
          <div className="intro-clip">
            <img
              src="/images/portrait-full-900.webp"
              srcSet="/images/portrait-full-540.webp 540w, /images/portrait-full-900.webp 900w"
              sizes="(min-width: 1024px) 34vw, 88vw"
              alt={c.about.photoAlt(s.name)}
              width="900"
              height="1200"
              loading="lazy"
              decoding="async"
            />
          </div>
          <Reveal as="figcaption" delay={250} className="mt-5 max-w-sm font-text text-[0.98rem] italic leading-snug text-stone-500">{c.about.photoCaption}</Reveal>
        </figure>
      </div>
    </section>
  );
}
