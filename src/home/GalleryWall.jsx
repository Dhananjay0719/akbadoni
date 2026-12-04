import { useCallback, useState } from 'react';
import { Lightbox } from '../components/Gallery';
import { ArrowRight } from '../components/Icons';
import { SectionHeading } from '../components/ui';
import { useLang } from '../lib/i18n';
import { gsap, ScrollTrigger, useMotion } from '../lib/motion';
import { TLink } from '../lib/nav';

/** Framed photographs hung from a picture rail; the wall slides past as the page scrolls. */
export default function GalleryWall({ gallery, no }) {
  const { c, lang } = useLang();
  const [open, setOpen] = useState(-1);
  const close = useCallback(() => setOpen(-1), []);
  const list = [...gallery.filter((g) => g.featured), ...gallery.filter((g) => !g.featured)].slice(0, 9);

  const ref = useMotion(({ el, q, reduced }) => {
    if (reduced) return undefined;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (hover: hover) and (pointer: fine)', () => {
      el.classList.add('is-hung');
      const track = q('.wall-track')[0];
      let dist = 0;
      const measure = () => {
        dist = Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
        el.style.height = `${window.innerHeight + dist}px`;
      };
      measure();
      ScrollTrigger.addEventListener('refreshInit', measure);
      const slide = gsap.to(track, { x: () => -dist, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
      gsap.fromTo(q('.wall-progress i'), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: true } });
      q('.frame img').forEach((img) => {
        gsap.fromTo(img, { xPercent: -5 }, { xPercent: 5, ease: 'none', scrollTrigger: { trigger: img.closest('li'), containerAnimation: slide, start: 'left right', end: 'right left', scrub: true } });
      });
      // the frames sway on their cords as the wall moves
      const lis = q('.wall-list li');
      const sway = gsap.quickTo(lis, 'rotation', { duration: 0.9, ease: 'power3.out' });
      const st = ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onUpdate: (self) => sway(gsap.utils.clamp(-1.6, 1.6, self.getVelocity() / 1500)) });
      const settle = setInterval(() => Math.abs(st.getVelocity()) < 5 && sway(0), 240);
      return () => {
        clearInterval(settle);
        ScrollTrigger.removeEventListener('refreshInit', measure);
        el.classList.remove('is-hung');
        el.style.height = '';
      };
    });
    return () => mm.revert();
  }, [lang]);

  if (!list.length) return null;
  return (
    <section ref={ref} className="wall" aria-labelledby="wall-title">
      <div className="wall-pin">
        <span className="wall-paper" aria-hidden="true" />
        <span className="wall-dado" aria-hidden="true" />
        <span className="wall-rail" aria-hidden="true" />
        <div className="wall-track">
          <div className="wall-head">
            <SectionHeading no={no} id="wall-title" tone="dark" eyebrow={c.home.galleryEyebrow} title={c.home.galleryTitle} intro={c.home.galleryIntro} />
            <TLink to="/gallery" className="link-arrow mt-8 text-gold-300 hover:text-gold-200">{c.home.galleryAll} <ArrowRight /></TLink>
          </div>
          <ul className="wall-list" data-lenis-prevent-touch="">
            {list.map((g, i) => (
              <li key={g.id} className={`hang-${i % 3}`}>
                <figure>
                  <button type="button" className="frame" onClick={() => setOpen(i)} aria-label={c.gallery.open(g.caption || g.alt || c.gallery.image)} style={{ '--ar': g.width && g.height ? g.width / g.height : 1.4 }}>
                    <span className="frame-mat">
                      <span className="frame-glass">
                        <img src={g.image} srcSet={g.thumb ? `${g.thumb} 640w, ${g.image} 1600w` : undefined} sizes="(min-width: 1024px) 40vw, 80vw" alt={g.alt || g.caption || ''} loading="lazy" decoding="async" width={g.width || undefined} height={g.height || undefined} />
                      </span>
                    </span>
                  </button>
                  {g.caption && <figcaption>{g.caption}</figcaption>}
                </figure>
              </li>
            ))}
          </ul>
          <div className="wall-end" aria-hidden="true" data-noread="" />
        </div>
        <span className="wall-progress" aria-hidden="true"><i /></span>
      </div>
      {open >= 0 && <Lightbox items={list} index={open} onClose={close} onIndex={setOpen} />}
    </section>
  );
}
