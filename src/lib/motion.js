// Motion foundations: GSAP setup, reduced-motion checks and the hook every animated section uses.
import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, CustomEase);
CustomEase.create('court', 'M0,0 C0.16,1 0.3,1 1,1');
CustomEase.create('swing', 'M0,0 C0.76,0 0.24,1 1,1');
gsap.defaults({ ease: 'court', duration: 1 });
ScrollTrigger.config({ ignoreMobileResize: true });

export { gsap, ScrollTrigger, SplitText };

const mq = (q) => typeof window !== 'undefined' && window.matchMedia(q).matches;
export const reducedMotion = () => mq('(prefers-reduced-motion: reduce)');
export const finePointer = () => mq('(hover: hover) and (pointer: fine)');
export const isWide = () => mq('(min-width: 1024px)');

/**
 * Runs `setup({ el, q, reduced })` inside a GSAP context scoped to the returned ref, and
 * reverts everything (tweens, scroll triggers, split text) when the component unmounts.
 * `setup` may return an extra clean-up function.
 */
export function useMotion(setup, deps = []) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let extra;
    const ctx = gsap.context(() => {
      extra = setup({ el, q: gsap.utils.selector(el), reduced: reducedMotion() });
    }, el);
    return () => {
      if (typeof extra === 'function') extra();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

// ── Stage: while the opening doors or a page transition cover the screen, entrance
//    animations wait in the wings and start as the cover lifts. ──
let covered = false;
const waiting = new Set();
export const coverStage = () => {
  covered = true;
};
export const uncoverStage = () => {
  covered = false;
  const list = [...waiting];
  waiting.clear();
  for (const fn of list) fn();
};
export function onStage(fn) {
  if (!covered) {
    fn();
    return () => {};
  }
  waiting.add(fn);
  return () => waiting.delete(fn);
}
