// The first page of a visit opens like a courtroom: the emblem is drawn, the gavel falls and the
// doors part. Shown once per visit, skippable, and never with reduced motion.
import { useEffect, useRef, useState } from 'react';
import { useLang } from '../lib/i18n';
import { coverStage, gsap, reducedMotion, uncoverStage } from '../lib/motion';
import { holdScroll } from '../lib/smooth';
import Emblem from './Emblem';
import { GavelArt } from './Gavel';

const KEY = 'akb.opened';

const seen = () => {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return true;
  }
};

/** Decided once, before the first render, so the page behind starts out covered. */
let pending = null;
export function openingPending() {
  if (pending === null) {
    pending = !reducedMotion() && !seen() && !/^\/(admin|diary)(\/|$)/.test(window.location.pathname);
    if (pending) coverStage();
  }
  return pending;
}

function Door({ side }) {
  return (
    <div className={`door door-${side}`}>
      <span className="door-pilaster" />
      <span className="door-coffers">
        {Array.from({ length: 6 }, (_, i) => <i key={i} />)}
      </span>
      <span className="door-knocker"><i /></span>
    </div>
  );
}

export default function Opening({ name }) {
  const { c, hi } = useLang();
  const [show, setShow] = useState(openingPending);
  const root = useRef(null);
  const tl = useRef(null);

  useEffect(() => {
    if (!show) return undefined;
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      /* storage unavailable: the doors simply open again next time */
    }
    const el = root.current;
    const q = gsap.utils.selector(el);
    const release = holdScroll();
    let alive = true;
    let opened = false;
    const open = () => {
      if (opened) return;
      opened = true;
      pending = false;
      uncoverStage();
    };
    const finish = () => {
      open();
      release();
      if (alive) setShow(false);
    };

    const ctx = gsap.context(() => {
      const t = gsap.timeline({ paused: true, onComplete: finish });
      t.fromTo(q('.opening-emblem path'), { drawSVG: '50% 50%' }, { drawSVG: '0% 100%', duration: 0.75, ease: 'power2.inOut', stagger: 0.035 }, 0.05)
        .fromTo(q('.opening-letter'), { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.75, stagger: 0.018 }, 0.12)
        .fromTo(q('.opening-sub'), { opacity: 0, letterSpacing: hi ? '0.1em' : '0.7em' }, { opacity: 1, letterSpacing: hi ? '0.04em' : '0.42em', duration: 0.9 }, 0.28)
        .fromTo(q('.opening-gavel'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.4 }, 0.3)
        .fromTo(q('.gavel-hammer'), { rotate: 0 }, { rotate: 36, duration: 0.36, ease: 'power2.out' }, 0.7)
        .to(q('.gavel-hammer'), { rotate: 0, duration: 0.13, ease: 'power4.in' }, 1.08)
        .addLabel('strike', 1.21)
        .to(q('.gavel-hammer'), { rotate: 8, duration: 0.14, ease: 'power2.out' }, 'strike')
        .to(q('.gavel-hammer'), { rotate: 0, duration: 0.12, ease: 'power2.in' }, 'strike+=0.14')
        .fromTo(q('.gavel-block'), { scaleY: 0.9, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.4, ease: 'elastic.out(1, 0.4)' }, 'strike')
        .fromTo(q('.opening-ring'), { scale: 0.15, opacity: 0.9 }, { scale: 1, opacity: 0, duration: 0.95, ease: 'power2.out', stagger: 0.07 }, 'strike')
        .fromTo(q('.opening-stage'), { x: 0 }, { x: 5, duration: 0.045, repeat: 5, yoyo: true, ease: 'none' }, 'strike')
        .fromTo(q('.door-knocker i'), { rotateX: 0 }, { keyframes: { rotateX: [0, -46, 14, -18, 5, 0] }, duration: 0.9, ease: 'sine.inOut' }, 'strike')
        .fromTo(q('.opening-seam'), { scaleY: 0, opacity: 1 }, { scaleY: 1, duration: 0.35, ease: 'power3.out' }, 'strike+=0.02')
        .to(q('.opening-centre'), { opacity: 0, scale: 1.06, duration: 0.35, ease: 'power2.in' }, 'strike+=0.3')
        .add(open, 'strike+=0.36')
        .to(q('.door-l'), { rotateY: -104, duration: 1.05, ease: 'swing' }, 'strike+=0.36')
        .to(q('.door-r'), { rotateY: 104, duration: 1.05, ease: 'swing' }, 'strike+=0.36')
        .to(q('.opening-seam'), { scaleX: 60, opacity: 0, duration: 0.8, ease: 'power2.out' }, 'strike+=0.38')
        .to(el, { autoAlpha: 0, duration: 0.3 }, 'strike+=1.12');
      tl.current = t;
    }, el);

    // Give the lettering a moment to arrive so it is not drawn twice.
    const fonts = document.fonts?.load ? Promise.all([document.fonts.load('500 40px "Bodoni Moda"'), document.fonts.load('500 12px Jost')]) : Promise.resolve();
    Promise.race([fonts, new Promise((r) => setTimeout(r, 700))]).then(() => alive && tl.current?.play());

    const skip = () => tl.current && tl.current.time() < 1.5 && tl.current.timeScale(1).seek('strike+=0.3', false);
    window.addEventListener('keydown', skip);
    window.addEventListener('wheel', skip, { passive: true });
    return () => {
      alive = false;
      window.removeEventListener('keydown', skip);
      window.removeEventListener('wheel', skip);
      ctx.revert();
      release();
      open();
    };
    // Runs once; the language cannot change while the doors are closed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!show) return null;
  return (
    <div ref={root} className="opening" onClick={() => tl.current?.play() && tl.current.seek('strike+=0.3', false)}>
      <div className="opening-stage" aria-hidden="true">
        <Door side="l" />
        <Door side="r" />
        <span className="opening-seam" />
        <div className="opening-centre">
          <Emblem className="opening-emblem h-16 w-16 text-gold-300 sm:h-20 sm:w-20" strokeWidth={1.1} />
          <p className="opening-name font-name">
            {hi ? (
              name.split(' ').map((w, i) => (
                <span key={i} className="opening-word"><span className="opening-letter">{w}</span></span>
              ))
            ) : (
              name.split(' ').map((w, i) => (
                <span key={i} className="opening-word">
                  {[...w].map((l, k) => <span key={k} className="opening-letter">{l}</span>)}
                </span>
              ))
            )}
          </p>
          <p className="opening-sub">{c.common.advocate}</p>
          <span className="opening-gavel">
            <i className="opening-ring" />
            <i className="opening-ring" />
            <GavelArt className="h-24 w-36" />
          </span>
        </div>
      </div>
      <button type="button" className="opening-skip">{c.intro.skip}</button>
    </div>
  );
}
