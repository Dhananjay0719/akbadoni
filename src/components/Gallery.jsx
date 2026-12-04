import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Close } from './Icons';
import { Reveal } from './ui';
import { useLang } from '../lib/i18n';
import { useFocusTrap } from '../lib/hooks';
import { gsap, reducedMotion } from '../lib/motion';

/** Full-screen viewer: arrow keys, swipe, and the photograph opens from where it was pressed. */
export function Lightbox({ items, index, onClose, onIndex }) {
  const { c } = useLang();
  const ref = useRef(null);
  const img = useRef(null);
  const dir = useRef(0);
  const leaving = useRef(false);
  const item = items[index];

  const close = useCallback(() => {
    if (leaving.current) return;
    if (reducedMotion()) {
      onClose();
      return;
    }
    leaving.current = true;
    gsap.to(img.current, { scale: 0.96, opacity: 0, duration: 0.35, ease: 'power2.in' });
    gsap.to(ref.current, { opacity: 0, duration: 0.4, ease: 'power2.in', onComplete: onClose });
  }, [onClose]);
  useFocusTrap(ref, true, close);

  const go = useCallback((d) => {
    dir.current = d;
    onIndex((index + d + items.length) % items.length);
  }, [index, items.length, onIndex]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [go]);

  useEffect(() => {
    if (reducedMotion()) return undefined;
    const t = dir.current
      ? gsap.fromTo(img.current, { x: dir.current * 70, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7 })
      : gsap.fromTo(img.current, { scale: 0.9, opacity: 0, clipPath: 'inset(12% 12% 12% 12%)' }, { scale: 1, opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95 });
    return () => t.revert();
  }, [index]);

  const touch = useRef(null);
  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={c.gallery.viewer}
      tabIndex={-1}
      className="lightbox"
      data-lenis-prevent=""
      data-noread=""
      onClick={(e) => e.target === e.currentTarget && close()}
      onTouchStart={(e) => { touch.current = e.touches.length === 1 ? e.touches[0].clientX : null; }}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const d = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(d) > 48) go(d < 0 ? 1 : -1);
      }}
    >
      <div className="lightbox-top">
        <p aria-live="polite"><span className="font-display text-[1.5rem] text-gold-200">{index + 1}</span><span className="mx-2 text-ivory-100/40">/</span>{items.length}</p>
        <button type="button" onClick={close} className="lightbox-btn" aria-label={c.gallery.closeViewer} data-autofocus=""><Close className="h-6 w-6" /></button>
      </div>
      <div className="lightbox-stage" onClick={(e) => e.target === e.currentTarget && close()}>
        <img key={item.image} ref={img} src={item.image} alt={item.alt || item.caption || ''} width={item.width || undefined} height={item.height || undefined} draggable="false" />
      </div>
      {items.length > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} className="lightbox-btn lightbox-prev" aria-label={c.gallery.prev}><ChevronLeft className="h-7 w-7" /></button>
          <button type="button" onClick={() => go(1)} className="lightbox-btn lightbox-next" aria-label={c.gallery.next}><ChevronRight className="h-7 w-7" /></button>
        </>
      )}
      <p className="lightbox-caption">{item.caption}</p>
    </div>,
    document.body,
  );
}

/** Photographs in justified rows at their own proportions. */
export default function GalleryGrid({ items, tone = 'light', row = 19 }) {
  const { c } = useLang();
  const [open, setOpen] = useState(-1);
  const close = useCallback(() => setOpen(-1), []);
  const dark = tone === 'dark';
  return (
    <>
      <ul className="photo-rows" style={{ '--row': `${row}rem` }}>
        {items.map((g, i) => {
          const ar = g.width && g.height ? g.width / g.height : 1.5;
          return (
            <Reveal as="li" key={g.id} delay={(i % 3) * 90} style={{ '--ar': ar.toFixed(3) }}>
              <figure className="group">
                <button type="button" onClick={() => setOpen(i)} className="photo" aria-label={c.gallery.open(g.caption || g.alt || c.gallery.image)}>
                  <img
                    src={g.thumb || g.image}
                    srcSet={g.thumb ? `${g.thumb} 640w, ${g.image} 1600w` : undefined}
                    sizes="(min-width: 1024px) 36vw, 92vw"
                    alt={g.alt || g.caption || ''}
                    loading="lazy"
                    decoding="async"
                    width={g.width || undefined}
                    height={g.height || undefined}
                  />
                  <span className="photo-frame" aria-hidden="true" />
                </button>
                {g.caption && <figcaption className={`mt-3 font-text text-[0.98rem] leading-snug ${dark ? 'text-ivory-100/70' : 'text-stone-600'}`}>{g.caption}</figcaption>}
              </figure>
            </Reveal>
          );
        })}
        <li className="photo-rows-fill" aria-hidden="true" />
      </ul>
      {open >= 0 && <Lightbox items={items} index={open} onClose={close} onIndex={setOpen} />}
    </>
  );
}
