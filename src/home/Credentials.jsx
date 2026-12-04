import { useEffect, useRef } from 'react';
import Emblem from '../components/Emblem';
import { useLang } from '../lib/i18n';
import { gsap, reducedMotion, useMotion } from '../lib/motion';

/** Counts up to the number inside a value such as "25+". */
function Count({ value }) {
  const ref = useRef(null);
  const m = /^(\d+)(.*)$/.exec(value);
  const n = m ? Number(m[1]) : 0;
  const tail = m ? m[2] : '';
  useEffect(() => {
    const el = ref.current;
    if (!n || reducedMotion()) return undefined;
    const o = { v: 0 };
    el.textContent = `0${tail}`;
    const t = gsap.to(o, { v: n, duration: 2.1, ease: 'power3.out', onUpdate: () => { el.textContent = `${Math.round(o.v)}${tail}`; }, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    return () => {
      t.scrollTrigger?.kill();
      t.kill();
      el.textContent = value;
    };
  }, [n, tail, value]);
  return <span ref={ref}>{value}</span>;
}

function Plate({ h }) {
  const ref = useRef(null);
  const light = (e) => {
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    ref.current.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  };
  return (
    <div ref={ref} className="plate" onPointerMove={light}>
      <i className="screw" /><i className="screw" /><i className="screw" /><i className="screw" />
      <span className="plate-rim" aria-hidden="true" />
      <div className="plate-text">
        {h.value ? (
          <>
            <p className={`plate-value ${h.value.length > 5 ? 'is-word' : ''}`}>{/^\d/.test(h.value) ? <Count value={h.value} /> : h.value}</p>
            <p className="plate-label">{h.label}</p>
          </>
        ) : (
          <>
            <Emblem className="plate-emblem" strokeWidth={1.4} />
            <p className="plate-title">{h.label}</p>
            {h.note && <p className="plate-label">{h.note}</p>}
          </>
        )}
      </div>
      <span className="plate-sheen" aria-hidden="true" />
    </div>
  );
}

/** Engraved brass nameplates, hung one after another. */
export default function Credentials({ s }) {
  const { c, lang } = useLang();
  const items = (s.highlights?.length ? s.highlights : [{ value: `${s.experienceYears}+`, label: c.hero.experience(s.experienceYears) }]).slice(0, 4);
  const ref = useMotion(({ el, q, reduced }) => {
    if (reduced) return undefined;
    gsap.fromTo(
      q('.plate'),
      { rotateX: -88, opacity: 0 },
      { rotateX: 0, opacity: 1, duration: 1.9, ease: 'elastic.out(1, 0.42)', stagger: 0.13, scrollTrigger: { trigger: el, start: 'top 74%', once: true } },
    );
    gsap.fromTo(q('.plate-sheen'), { '--sweep': '-40%' }, { '--sweep': '140%', duration: 1.8, ease: 'power2.inOut', stagger: 0.16, delay: 0.35, scrollTrigger: { trigger: el, start: 'top 74%', once: true } });
    return undefined;
  }, [lang]);

  return (
    <section ref={ref} className="plates" aria-labelledby="credentials-title">
      <div className="wrap">
        <h2 id="credentials-title" className="sr-only">{c.home.credentials}</h2>
        <div className={`plates-row plates-${items.length}`}>
          {items.map((h, i) => <Plate key={i} h={h} />)}
        </div>
      </div>
    </section>
  );
}
