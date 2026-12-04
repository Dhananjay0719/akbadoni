import { useEffect, useRef } from 'react';
import { ChamberFrame, Halo } from './HeroFrame';
import { ArrowRight, Mail, MapPin, Phone } from '../components/Icons';
import { useLang } from '../lib/i18n';
import { finePointer, gsap, onStage, useMotion } from '../lib/motion';
import { telHref } from '../lib/format';
import { TLink } from '../lib/nav';

/** Motes of dust turning in the light from the courtroom's high window. */
function Dust() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const g = canvas.getContext('2d');
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;
    const size = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      const d = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = w * d;
      canvas.height = h * d;
      g.setTransform(d, 0, 0, d, 0, 0);
    };
    size();
    const N = Math.round(Math.min(70, w / 18));
    const motes = Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, a: Math.random() * 6.28, s: 0.2 + Math.random() * 0.8 }));
    const t0 = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      const t = (now - t0) / 1000;
      g.clearRect(0, 0, w, h);
      for (const m of motes) {
        const x = ((m.x + t * 0.004 * m.s + Math.sin(t * 0.22 + m.a) * 0.012) % 1) * w;
        const y = ((m.y + t * 0.006 * m.s + Math.cos(t * 0.18 + m.a) * 0.01) % 1) * h;
        // brightest inside the shaft of light
        const beam = Math.exp(-(((x - w * 0.36 - y * 0.34) / (w * 0.2)) ** 2));
        const alpha = (0.05 + beam * 0.5) * m.z * (0.6 + 0.4 * Math.sin(t * 0.9 + m.a * 3));
        if (alpha < 0.02) continue;
        g.fillStyle = `rgba(250, 232, 190, ${alpha.toFixed(3)})`;
        g.beginPath();
        g.arc(x, y, 0.5 + m.z * 1.1, 0, 6.283);
        g.fill();
      }
    };
    raf = requestAnimationFrame(frame);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(canvas);
    window.addEventListener('resize', size);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('resize', size);
    };
  }, []);
  return <canvas ref={ref} className="hero-dust" aria-hidden="true" />;
}

export default function Hero({ s }) {
  const { c, hi } = useLang();
  const out = useRef(null);
  const words = s.name.split(' ');
  const last = words.pop();
  const first = words.join(' ');
  const contact = s.contact || {};

  const ref = useMotion(({ el, q, reduced }) => {
    if (reduced) return undefined;
    const letters = q('.hero-last .ltr');
    gsap.set(letters, { yPercent: 112, rotate: hi ? 0 : 5, transformOrigin: '0% 100%' });
    gsap.set(q('.hero-first span'), { yPercent: 120 });
    const arches = q('.halo-arch');
    gsap.set(q('.hero-halo'), { scale: 0.9, opacity: 0, transformOrigin: '50% 47.5%' });
    gsap.set(q('.halo-line'), { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.set(q('.halo-crown'), { opacity: 0 });
    gsap.set(q('.halo-rays'), { opacity: 0 });
    gsap.set(q('.hero-frame'), { y: 56, opacity: 0 });
    gsap.set(q('.hf-draw'), { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.set(q('.hf-key'), { scale: 0, opacity: 0, transformOrigin: '50% 50%' });
    gsap.set(q('.hero-fade'), { opacity: 0, y: 26 });
    gsap.set(q('.hero-rule'), { scaleX: 0 });
    const off = onStage(() => {
      gsap
        .timeline()
        .to(q('.hero-halo'), { scale: 1, opacity: 1, duration: 2.4 }, 0)
        .to(q('.hero-frame'), { y: 0, opacity: 1, duration: 1.7 }, 0.1)
        .to(q('.hf-draw'), { strokeDashoffset: 0, duration: 1.9, ease: 'power2.inOut', stagger: 0.06 }, 0.35)
        .to(q('.hf-key'), { scale: 1, opacity: 1, duration: 0.9, ease: 'back.out(2)' }, 0.3)
        .to(q('.halo-rays'), { opacity: 1, duration: 2.6, ease: 'power1.inOut' }, 0.9)
        .add(arches.map((a, i) => gsap.to(a.querySelectorAll('.halo-line'), { strokeDashoffset: 0, duration: 1.7, ease: 'power2.inOut', delay: 0.45 + i * 0.16 })), 0)
        .to(q('.halo-crown'), { opacity: 1, duration: 0.8, stagger: 0.16 }, 1.2)
        .to(letters, { yPercent: 0, rotate: 0, duration: 1.5, stagger: 0.07 }, 0.25)
        .to(q('.hero-first span'), { yPercent: 0, duration: 1.3, stagger: 0.08 }, 0.45)
        .to(q('.hero-rule'), { scaleX: 1, duration: 1.4, stagger: 0.1 }, 0.6)
        .to(q('.hero-fade'), { opacity: 1, y: 0, duration: 1.1, stagger: 0.07 }, 0.75);
    });

    const fade = (self) => out.current?.(Math.max(0, self.progress * 1.5 - 0.25));
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const st = { trigger: el, start: 'top top', end: 'bottom top', scrub: 0.6 };
      gsap.to(q('.hero-frame-move'), { yPercent: -7, scale: 1.035, ease: 'none', scrollTrigger: { ...st, onUpdate: fade } });
      gsap.to(q('.hero-halo-move'), { yPercent: -9, scale: 1.12, ease: 'none', scrollTrigger: st });
      gsap.to(q('.hero-name'), { yPercent: 34, ease: 'none', scrollTrigger: st });
      gsap.to(q('.hero-side'), { yPercent: -46, opacity: 0, ease: 'none', scrollTrigger: { ...st, end: '55% top' } });
      gsap.to(q('.hero-shade'), { opacity: 1, ease: 'none', scrollTrigger: st });
    });
    // Here the hero is taller than the screen: nothing that is still to be read may fade.
    mm.add('(max-width: 1023px)', () => {
      const st = { trigger: q('.hero-stage')[0], start: 'top top', end: 'bottom top', scrub: 0.4 };
      gsap.to(q('.hero-frame-move'), { yPercent: 5, ease: 'none', scrollTrigger: { ...st, onUpdate: fade } });
      gsap.to(q('.hero-halo-move'), { yPercent: 8, scale: 1.1, ease: 'none', scrollTrigger: st });
    });

    if (!finePointer()) return off;
    // Layers drift with the pointer; the foil catches the light.
    const mx = gsap.quickTo(q('.hero-halo-drift'), 'x', { duration: 1.2, ease: 'power3.out' });
    const my = gsap.quickTo(q('.hero-halo-drift'), 'y', { duration: 1.2, ease: 'power3.out' });
    const px = gsap.quickTo(q('.hero-frame-drift'), 'x', { duration: 1.4, ease: 'power3.out' });
    const nx = gsap.quickTo(q('.hero-last'), 'x', { duration: 1.6, ease: 'power3.out' });
    const move = (e) => {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      mx(x * 16);
      my(y * 10);
      px(x * -8);
      nx(x * 10);
    };
    el.addEventListener('pointermove', move);
    return () => {
      off();
      el.removeEventListener('pointermove', move);
    };
  });

  return (
    <section ref={ref} className="hero grain" aria-labelledby="hero-title">
      <span className="hero-flutes" aria-hidden="true" />
      <span className="hero-beam" aria-hidden="true" />
      <Dust />

      <div className="hero-stage">
        <div className="hero-halo-move" aria-hidden="true">
          <div className="hero-halo-drift"><Halo /></div>
        </div>
        <div className="hero-frame-move">
          <div className="hero-frame-drift"><ChamberFrame alt={c.hero.chamber(s.name)} controls={out} /></div>
        </div>
      </div>
      <span className="hero-floor" aria-hidden="true" />

      <div className="hero-inner wrap">
        <div className="hero-side hero-side-l">
          <p className="hero-fade eyebrow text-gold-400">{c.hero.experience(s.experienceYears)}</p>
          <span className="hero-rule" aria-hidden="true" />
          {s.heroStatement && <p className="hero-fade hero-statement">{s.heroStatement}</p>}
          <div className="hero-fade mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <TLink to="/about" className="btn-gold">{c.hero.profile}</TLink>
            <TLink to="/judgements" className="link-arrow py-2 text-ivory-100/85 hover:text-gold-300">{c.hero.judgements} <ArrowRight /></TLink>
          </div>
        </div>

        <div className="hero-name">
          <h1 id="hero-title" aria-label={s.name}>
            <span className="hero-first font-name" aria-hidden="true">
              <span className="inline-block">{first}</span>
            </span>
            <span className="hero-last font-name" aria-hidden="true">
              {hi ? <span className="ltr foil">{last}</span> : [...last].map((l, i) => <span key={i} className="ltr foil" style={{ '--l': i }}>{l}</span>)}
            </span>
          </h1>
        </div>

        <div className="hero-side hero-side-r">
          {s.roles?.[0] && (
            <div className="hero-fade">
              <p className="eyebrow text-gold-400">{s.designation}</p>
              <span className="hero-rule" aria-hidden="true" />
              <p className="hero-role">{s.roles[0]}</p>
            </div>
          )}
          <ul className="hero-contact">
            {contact.phone && <li className="hero-fade"><a href={telHref(contact.phone)} aria-label={c.call.aria(contact.phone)}><Phone className="h-4 w-4" /><span>{contact.phone}</span></a></li>}
            {contact.email && <li className="hero-fade"><a href={`mailto:${contact.email}`} aria-label={c.call.mailAria(contact.email)}><Mail className="h-4 w-4" /><span>{contact.email}</span></a></li>}
            {contact.mapUrl && <li className="hero-fade"><a href={contact.mapUrl} target="_blank" rel="noopener noreferrer" aria-label={`${c.call.map} (${c.common.newTab})`}><MapPin className="h-4 w-4" /><span>{c.call.map}</span></a></li>}
          </ul>
        </div>

        <div className="hero-foot hero-fade">
          {contact.mapUrl ? (
            <a href={contact.mapUrl} target="_blank" rel="noopener noreferrer" className="hero-place caps" aria-label={`${s.location}: ${c.call.map} (${c.common.newTab})`}>
              <MapPin className="h-3.5 w-3.5" />
              {s.location}
            </a>
          ) : (
            <span className="caps">{s.location}</span>
          )}
          <span className="hero-scroll caps" aria-hidden="true">{c.common.scroll}<i /></span>
        </div>
      </div>
      <span className="hero-shade" aria-hidden="true" />
    </section>
  );
}
