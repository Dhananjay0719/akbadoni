// Smooth scrolling (desktop pointers only; touch screens and reduced motion keep native scrolling).
import Lenis from 'lenis';
import { finePointer, gsap, reducedMotion, ScrollTrigger } from './motion';

let lenis = null;
let holds = 0;
const tick = (time) => lenis?.raf(time * 1000);

export function startSmooth() {
  if (lenis || reducedMotion() || !finePointer()) return;
  lenis = new Lenis({ lerp: 0.115, wheelMultiplier: 1, prevent: (node) => node.hasAttribute?.('data-lenis-prevent') });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  if (holds) lenis.stop();
}

export function stopSmooth() {
  if (!lenis) return;
  gsap.ticker.remove(tick);
  lenis.destroy();
  lenis = null;
}

/** Freeze page scrolling while a dialog, menu or transition is open. Returns a release function. */
export function holdScroll() {
  holds += 1;
  lenis?.stop();
  const prev = document.documentElement.style.overflow;
  if (!lenis) document.documentElement.style.overflow = 'hidden';
  let done = false;
  return () => {
    if (done) return;
    done = true;
    holds = Math.max(0, holds - 1);
    if (!holds) {
      lenis?.start();
      document.documentElement.style.overflow = '';
    } else if (!lenis) document.documentElement.style.overflow = prev;
  };
}

export function scrollToY(y, { immediate = false, offset = 0 } = {}) {
  if (lenis) lenis.scrollTo(typeof y === 'number' ? y + offset : y, { immediate, force: true, offset: typeof y === 'number' ? 0 : offset, duration: 1.2 });
  else if (typeof y === 'number') window.scrollTo({ top: y + offset, behavior: immediate || reducedMotion() ? 'auto' : 'smooth' });
  else window.scrollTo({ top: y.getBoundingClientRect().top + window.scrollY + offset, behavior: immediate || reducedMotion() ? 'auto' : 'smooth' });
}
