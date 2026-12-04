import { Fragment } from 'react';
import { gsap, ScrollTrigger, useMotion } from '../lib/motion';

/** The practice, running past like a cause list; it speeds up and turns with the scroll. */
export default function Ticker({ items }) {
  const ref = useMotion(({ el, q, reduced }) => {
    if (reduced) return undefined;
    const loop = gsap.to(q('.ticker-track'), { xPercent: -50, duration: Math.max(44, items.length * 6.5), ease: 'none', repeat: -1, paused: true });
    loop.totalTime(loop.duration() * 60); // room to run backwards
    ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => (self.isActive ? loop.play() : loop.pause()),
      onUpdate: (self) => {
        const v = gsap.utils.clamp(-7, 7, self.getVelocity() / 340);
        const dir = v < 0 ? -1 : 1;
        gsap.to(loop, { timeScale: dir + v, duration: 0.18, ease: 'power1.out', overwrite: true });
        gsap.to(loop, { timeScale: dir, duration: 1.5, ease: 'power2.out', delay: 0.2 });
      },
    });
    return undefined;
  }, [items.length]);

  if (items.length < 3) return null;
  return (
    <div ref={ref} className="ticker" aria-hidden="true" data-noread="">
      <div className="ticker-track">
        {[0, 1].map((k) => (
          <span key={k} className="ticker-run">
            {items.map((t, i) => (
              <Fragment key={i}>
                <span className={`ticker-item ${i % 2 ? '' : 'is-line'}`}>{t}</span>
                <span className="ticker-mark">§</span>
              </Fragment>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}
