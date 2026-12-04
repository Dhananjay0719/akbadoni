import { forwardRef, useImperativeHandle, useRef } from 'react';
import { gsap } from '../lib/motion';
import Emblem from './Emblem';

/** The colonnade used between pages. */
const Curtain = forwardRef(function Curtain(_, ref) {
  const root = useRef(null);

  useImperativeHandle(ref, () => ({
    close() {
      const el = root.current;
      const cols = el.querySelectorAll('.curtain-col');
      const mark = el.querySelector('.curtain-mark');
      gsap.killTweensOf([cols, mark]);
      gsap.set(el, { visibility: 'visible' });
      return gsap
        .timeline()
        .set(cols, { transformOrigin: '50% 100%' })
        .fromTo(cols, { scaleY: 0 }, { scaleY: 1, duration: 0.55, ease: 'swing', stagger: { each: 0.035, from: 'center' } })
        .fromTo(mark.querySelectorAll('path'), { drawSVG: '50% 50%' }, { drawSVG: '0% 100%', duration: 0.5, ease: 'power2.inOut', stagger: 0.02 }, 0.1)
        .fromTo(mark, { autoAlpha: 0, scale: 0.86 }, { autoAlpha: 1, scale: 1, duration: 0.4 }, 0.14)
        .then();
    },
    open() {
      const el = root.current;
      const cols = el.querySelectorAll('.curtain-col');
      const mark = el.querySelector('.curtain-mark');
      return gsap
        .timeline()
        .to(mark, { autoAlpha: 0, scale: 1.12, duration: 0.28, ease: 'power2.in' })
        .set(cols, { transformOrigin: '50% 0%' }, 0.08)
        .to(cols, { scaleY: 0, duration: 0.7, ease: 'swing', stagger: { each: 0.035, from: 'edges' } }, 0.1)
        .set(el, { visibility: 'hidden' })
        .then();
    },
  }));

  return (
    <div ref={root} className="curtain" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={`curtain-col ${i > 4 ? 'max-md:hidden' : ''}`} />
      ))}
      <span className="curtain-mark">
        <Emblem className="h-16 w-16 text-gold-400" />
      </span>
    </div>
  );
});

export default Curtain;
