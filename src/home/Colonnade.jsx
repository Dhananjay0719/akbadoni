import { useEffect, useState } from 'react';
import AreaIcon from '../components/AreaIcon';
import { ArrowRight, Plus } from '../components/Icons';
import { Reveal, SectionHeading } from '../components/ui';
import { useLang } from '../lib/i18n';
import { areasOf, roman } from '../lib/format';
import { gsap, useMotion } from '../lib/motion';
import { TLink } from '../lib/nav';

const useWide = () => {
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1200px)').matches);
  useEffect(() => {
    const m = window.matchMedia('(min-width: 1200px)');
    const on = () => setWide(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
};

/** Every area of practice is a pillar; pointing at one opens it. An accordion on small screens. */
export default function Colonnade({ areas, judgements, no }) {
  const { c, lang } = useLang();
  const wide = useWide();
  const [open, setOpen] = useState(0);

  const ref = useMotion(({ el, q, reduced }) => {
    if (reduced || !wide) return undefined;
    const t = gsap.timeline({ scrollTrigger: { trigger: q('.colonnade')[0] || el, start: 'top 78%', once: true } });
    t.fromTo(q('.colonnade-top'), { scaleX: 0, transformOrigin: '50% 100%' }, { scaleX: 1, duration: 1.3, ease: 'swing' }, 0)
      .fromTo(q('.pillar'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, ease: 'swing', stagger: { each: 0.055, from: 'center' }, clearProps: 'clipPath' }, 0.15)
      .fromTo(q('.colonnade-steps i'), { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'swing', stagger: 0.1 }, 0.2);
    return undefined;
  }, [wide, lang]);

  if (!areas.length) return null;
  return (
    <section ref={ref} className="practice-band" aria-labelledby="practice-title">
      <div className="wrap relative">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHeading no={no} id="practice-title" tone="dark" eyebrow={c.home.practiceEyebrow} title={c.home.practiceTitle} intro={c.home.practiceIntro} />
          <Reveal className="shrink-0"><TLink to="/practice-areas" className="link-arrow text-gold-300 hover:text-gold-200">{c.home.practiceAll} <ArrowRight /></TLink></Reveal>
        </div>

        <div className="colonnade">
          <div className="colonnade-top" aria-hidden="true"><i /><i /><i /></div>
          <ol className="pillars">
            {areas.map((a, i) => {
              const keys = areasOf(a.legalArea);
              const count = keys.length ? judgements.filter((j) => keys.includes(j.legalArea)).length : 0;
              const on = open === i;
              return (
                <li
                  key={a.id}
                  className={`pillar ${on ? 'is-open' : ''}`}
                  onPointerEnter={wide ? (e) => e.pointerType === 'mouse' && setOpen(i) : undefined}
                >
                  <span className="pillar-cap" aria-hidden="true" />
                  <span className="pillar-shaft" aria-hidden="true" />
                  <h3 className="m-0">
                    <button
                      type="button"
                      className="pillar-btn"
                      aria-expanded={on}
                      aria-controls={`area-${a.id}`}
                      onClick={() => setOpen(on && !wide ? -1 : i)}
                      onFocus={wide ? () => setOpen(i) : undefined}
                    >
                      <span className="pillar-no" aria-hidden="true">{roman(i)}</span>
                      <AreaIcon area={a} className="pillar-icon" />
                      <span className="pillar-title">{a.title}</span>
                      <Plus className="pillar-plus" />
                    </button>
                  </h3>
                  <div id={`area-${a.id}`} className="pillar-panel" inert={!on}>
                    <div className="pillar-inner">
                      <p className="pillar-big" aria-hidden="true" data-noread="">{a.title}</p>
                      <p className="pillar-text">{a.description}</p>
                      {count > 0 ? (
                        <TLink to={`/judgements?area=${encodeURIComponent(keys[0])}`} className="link-arrow mt-6 text-gold-300 hover:text-gold-200">{c.home.related(count)} <ArrowRight /></TLink>
                      ) : (
                        <TLink to={`/practice-areas#${a.id}`} className="link-arrow mt-6 text-gold-300 hover:text-gold-200">{c.home.learn} <ArrowRight /></TLink>
                      )}
                    </div>
                  </div>
                  <span className="pillar-base" aria-hidden="true" />
                </li>
              );
            })}
          </ol>
          <div className="colonnade-steps" aria-hidden="true"><i /><i /><i /></div>
        </div>
      </div>
    </section>
  );
}
