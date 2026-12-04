// Turns the leaf when the date changes: forward, the page in front turns over to the left; back,
// the earlier page comes over from the left.
import { useLayoutEffect, useRef, useState } from 'react';
import { gsap, reducedMotion } from '../lib/motion';

export default function Turner({ date, render }) {
  const [pages, setPages] = useState([{ date }]);
  const shown = useRef(date);
  const box = useRef(null);

  useLayoutEffect(() => {
    if (shown.current === date) return;
    const from = shown.current;
    shown.current = date;
    if (reducedMotion()) setPages([{ date }]);
    else {
      const dir = date > from ? 1 : -1;
      setPages([{ date: from, role: 'out', dir }, { date, role: 'in', dir }]);
    }
  }, [date]);

  useLayoutEffect(() => {
    if (pages.length < 2) return undefined;
    const el = box.current;
    const out = el.querySelector('[data-turn="out"]');
    const inn = el.querySelector('[data-turn="in"]');
    const { dir } = pages[1];
    const leaf = dir > 0 ? out : inn;
    const under = dir > 0 ? inn : out;
    const eye = window.scrollY + window.innerHeight / 2 - (el.getBoundingClientRect().top + window.scrollY);
    el.style.perspectiveOrigin = `50% ${Math.round(eye)}px`;
    // Focus stays with the reader: the same date in the new page's week strip.
    const held = document.activeElement?.closest?.('[data-turn="out"]') ? document.activeElement.getAttribute('data-day') : null;
    if (held) inn.querySelector(`[data-day="${held}"]`)?.focus({ preventScroll: true });
    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      onComplete: () => setPages((p) => [{ date: p[p.length - 1].date }]),
    });
    const spin = dir > 0 ? [0, -102] : [-102, 0];
    tl.fromTo(leaf, { rotateY: spin[0], transformOrigin: `0 ${Math.round(eye)}px` }, { rotateY: spin[1], duration: 0.82 }, 0)
      .fromTo(leaf, { opacity: dir > 0 ? 1 : 0 }, { opacity: dir > 0 ? 0 : 1, duration: 0.2, ease: 'none' }, dir > 0 ? 0.62 : 0)
      .fromTo(leaf.querySelector('.turn-shade'), { opacity: dir > 0 ? 0 : 0.8 }, { opacity: dir > 0 ? 0.8 : 0, duration: 0.7 }, 0)
      .fromTo(under.querySelector('.turn-cast'), { opacity: dir > 0 ? 0.75 : 0, scaleX: dir > 0 ? 1 : 0.1 }, { opacity: dir > 0 ? 0 : 0.5, scaleX: dir > 0 ? 0.1 : 1, duration: 0.82 }, 0);
    return () => {
      tl.kill();
      gsap.set([out, inn], { clearProps: 'transform,opacity,transformOrigin' });
    };
  }, [pages]);

  return (
    <div ref={box} className={`turner ${pages.length > 1 ? 'is-turning' : ''}`}>
      {pages.map((p) => (
        <div
          key={p.date}
          data-turn={p.role || 'still'}
          className={`turn-page ${p.role === 'out' ? 'is-out' : ''} ${p.role && (p.dir > 0 ? p.role === 'out' : p.role === 'in') ? 'is-leaf' : ''}`}
          inert={p.role === 'out'}
          aria-hidden={p.role === 'out' || undefined}
        >
          {render(p.date, p.role !== 'out')}
          <span className="turn-shade" aria-hidden="true" />
          <span className="turn-cast" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}
