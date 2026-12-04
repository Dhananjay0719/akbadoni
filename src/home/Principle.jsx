import { useEffect, useRef } from 'react';
import { Eyebrow } from '../components/ui';
import { useInView } from '../lib/hooks';
import { useLang } from '../lib/i18n';
import { finePointer, gsap, reducedMotion, ScrollTrigger, useMotion } from '../lib/motion';

/** Scales drawn in SVG: shown until (or instead of) the 3-D scales. */
function ScalesFallback({ className }) {
  return (
    <svg viewBox="0 0 420 400" className={className} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M210 60v290M150 384h120M162 368h96v16M178 350h64v18" />
        <circle cx="210" cy="62" r="12" />
        <g className="fallback-beam">
          <path d="M70 76c50-28 100-8 140-14s90-14 140 14" />
          <path d="M70 76 34 200M70 76l36 124M350 76l-36 124M350 76l36 124" />
          <path d="M22 200h96c0 28-22 44-48 44s-48-16-48-44zM302 200h96c0 28-22 44-48 44s-48-16-48-44z" />
        </g>
      </g>
    </svg>
  );
}

function Scales({ progress }) {
  const [wrap, near] = useInView({ margin: '60% 0px', once: true });
  const [view, inView] = useInView({ margin: '0px' });
  const canvas = useRef(null);
  const api = useRef(null);
  const visible = useRef(false);

  useEffect(() => {
    visible.current = inView;
  }, [inView]);

  useEffect(() => {
    if (!near || reducedMotion() || navigator.connection?.saveData) return undefined;
    let raf = 0;
    let dead = false;
    let ro;
    let move;
    const el = canvas.current;
    import('../three/scales')
      .then(({ createScales }) => {
        if (dead) return;
        let s;
        try {
          s = createScales(el, { mobile: window.innerWidth < 1024 });
        } catch {
          return; // no WebGL: the drawing stays
        }
        api.current = s;
        ro = new ResizeObserver(() => s.resize());
        ro.observe(el);
        if (finePointer()) {
          move = (e) => s.setPointer(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
          window.addEventListener('pointermove', move, { passive: true });
        }
        const loop = (now) => {
          raf = requestAnimationFrame(loop);
          if (!visible.current) return;
          s.setProgress(progress.current);
          s.step(now);
        };
        s.step(performance.now());
        gsap.to(el, { opacity: 1, duration: 1.4 });
        gsap.to(el.parentElement.querySelector('.scales-fallback'), { opacity: 0, duration: 0.8 });
        raf = requestAnimationFrame(loop);
      })
      .catch(() => {});
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      if (move) window.removeEventListener('pointermove', move);
      api.current?.dispose();
      api.current = null;
    };
  }, [near, progress]);

  return (
    <div ref={wrap} className="scales-stage" aria-hidden="true">
      <span className="scales-halo" />
      <div ref={view} className="absolute inset-0">
        <ScalesFallback className="scales-fallback" />
        <canvas ref={canvas} className="absolute inset-0 h-full w-full opacity-0" />
      </div>
    </div>
  );
}

/** The standard of proof: the words light up as the scales come to rest. */
export default function Principle({ text, no }) {
  const { c } = useLang();
  const progress = useRef(0);
  const words = text.split(/\s+/).filter(Boolean);

  const ref = useMotion(({ el, q, reduced }) => {
    if (reduced) {
      progress.current = 1;
      return;
    }
    ScrollTrigger.create({
      trigger: el,
      start: 'top 55%',
      end: 'bottom bottom',
      onUpdate: (self) => {
        progress.current = self.progress;
      },
    });
    const w = q('.principle-word');
    gsap.fromTo(
      w,
      { opacity: 0.14 },
      { opacity: 1, ease: 'none', stagger: 1, duration: 2.2, scrollTrigger: { trigger: el, start: 'top 42%', end: 'bottom 108%', scrub: 0.5 } },
    );
    gsap.fromTo(q('.fallback-beam'), { rotate: 9, transformOrigin: '50% 0%' }, { rotate: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 55%', end: 'bottom bottom', scrub: 0.6 } });
    gsap.fromTo(q('.principle-bar i'), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });
  });

  return (
    <section ref={ref} className="principle" aria-labelledby="principle-label">
      <div className="principle-pin grain">
        <span className="principle-flutes" aria-hidden="true" />
        <div className="wrap principle-grid">
          <div className="principle-copy">
            <Eyebrow no={no} tone="dark"><span id="principle-label">{c.home.principleEyebrow}</span></Eyebrow>
            <p className="principle-text" data-speak={text}>
              <span className="sr-only">{text}</span>
              <span aria-hidden="true">{words.map((w, i) => <span key={i} className="principle-word">{w} </span>)}</span>
            </p>
            <span className="principle-bar" aria-hidden="true"><i /></span>
          </div>
          <Scales progress={progress} />
        </div>
      </div>
    </section>
  );
}
