// The diary itself: an oxblood leather book on a lamplit desk. It is unlocked, opened, signed by
// the pen and turned to today's page, which then becomes the page on screen.
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import Emblem from '../components/Emblem';
import { gsap, reducedMotion } from '../lib/motion';
import Handwriting, { FoilName } from './Handwriting';
import { fullDate, monthYear, useT, weekdayLong } from './text';

const LEAVES = 6;

function Tooling() {
  // Gold-tooled border of the cover: two fillets with leaf corners.
  const corner = 'M6 46C6 22 22 6 46 6M6 46c8-2 14-6 18-12M46 6c-2 8-6 14-12 18M14 14c6 2 10 6 12 12-6-2-10-6-12-12ZM24 34c4 0 8 2 10 6M34 24c0 4 2 8 6 10';
  return (
    <svg className="bk-tooling" viewBox="0 0 432 580" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="bk-gold" x1="0" y1="0" x2="1" y2="1">
          {['#8a6a32', '#f0dcab', '#b48a45', '#fdf3d4', '#93702f', '#e2c88b', '#7d5f2a'].map((c, i) => <stop key={i} offset={i / 6} stopColor={c} />)}
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#bk-gold)" strokeLinecap="round">
        <rect className="bk-line" x="26" y="22" width="382" height="536" rx="2" strokeWidth="2.6" />
        <rect className="bk-line" x="34" y="30" width="366" height="520" rx="1" strokeWidth="0.9" />
        <rect className="bk-line" x="48" y="44" width="338" height="492" rx="1" strokeWidth="0.9" />
        {[[52, 48, 1, 1], [382, 48, -1, 1], [52, 532, 1, -1], [382, 532, -1, -1]].map(([x, y, sx, sy]) => (
          <path key={`${x}${y}`} className="bk-line" d={corner} transform={`translate(${x} ${y}) scale(${sx} ${sy})`} strokeWidth="1.5" />
        ))}
        {[41, 393].map((x) => Array.from({ length: 22 }, (_, i) => <circle key={`${x}${i}`} className="bk-dot" cx={x} cy={58 + i * 22.1} r="1.5" fill="url(#bk-gold)" stroke="none" />))}
        {[37, 543].map((y) => Array.from({ length: 15 }, (_, i) => <circle key={`${y}${i}`} className="bk-dot" cx={62 + i * 22.1} cy={y} r="1.5" fill="url(#bk-gold)" stroke="none" />))}
      </g>
    </svg>
  );
}

const Key = () => (
  <svg viewBox="0 0 150 44" className="bk-key-art" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="bk-keyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3cf" /><stop offset="0.4" stopColor="#caa35a" /><stop offset="0.75" stopColor="#6b4f20" /><stop offset="1" stopColor="#d9bb7c" /></linearGradient>
    </defs>
    <path d="M4 18h78v8H30v9h-6v-5h-5v5h-6v-9H4z" fill="url(#bk-keyg)" />
    <path d="M78 15h7v14h-7z" fill="url(#bk-keyg)" />
    <path fillRule="evenodd" d="M86 22c0-12 10-20 24-20 22 0 36 10 36 20s-14 20-36 20c-14 0-24-8-24-20Zm11 0c0 6 6 10 14 10 12 0 22-4 22-10s-10-10-22-10c-8 0-14 4-14 10Z" fill="url(#bk-keyg)" />
  </svg>
);

const Ruled = ({ children, className = '' }) => (
  <div className={`bk-paper ${className}`}>
    <span className="bk-rules" />
    {children}
  </div>
);

const BookScene = forwardRef(function BookScene({ today, posed, onSkip }, ref) {
  const { t, lang } = useT();
  const root = useRef(null);
  const hand = useRef(null);
  const tl = useRef(null);
  const live = useRef(null);

  const poseOf = (name) => {
    const wide = window.innerWidth >= 900;
    if (name === 'login') return wide
      ? { x: () => -window.innerWidth * 0.2, y: 0, rotateX: 26, rotateZ: -7, scale: 0.9 }
      : { x: 0, y: () => -window.innerHeight * 0.31, rotateX: 34, rotateZ: -8, scale: 0.46 };
    if (name === 'start') return { x: 0, y: 40, rotateX: 40, rotateZ: -6, scale: 0.82 };
    return { x: 0, y: 0, rotateX: 20, rotateZ: 0, scale: 1 };
  };

  // The closed book, waiting.
  useLayoutEffect(() => {
    const q = gsap.utils.selector(root.current);
    gsap.set(q('.desk-cam'), { ...poseOf('start'), transformPerspective: 2200 });
    gsap.set(q('.desk-light'), { opacity: 0 });
    gsap.set(q('.hw-pen'), { opacity: 0 });
    gsap.set(q('.hw-flourish'), { drawSVG: '0%' });
    gsap.set(q('.bk-key'), { opacity: 0 });
    return () => {
      live.current?.revert();
      gsap.killTweensOf(q('*'));
    };
  }, []);

  // Lamp on; the book settles where it is needed.
  useEffect(() => {
    if (posed !== 'login') return undefined;
    const q = gsap.utils.selector(root.current);
    const quick = reducedMotion();
    const a = gsap.timeline();
    a.to(q('.desk-light'), quick ? { opacity: 1, duration: 0.2 } : { keyframes: { opacity: [0, 0.55, 0.3, 0.85, 1] }, duration: 1, ease: 'none' }, 0);
    a.to(q('.desk-cam'), { ...poseOf('login'), duration: quick ? 0 : 1.2 }, 0);
    const onResize = () => gsap.set(q('.desk-cam'), poseOf('login'));
    window.addEventListener('resize', onResize);
    return () => {
      a.kill();
      window.removeEventListener('resize', onResize);
    };
  }, [posed]);

  useImperativeHandle(ref, () => ({
    /** Plays the opening. `full` is the whole ceremony; otherwise a short version. Resolves when the page is reached. */
    open({ full, target, onArrive }) {
      const el = root.current;
      const q = gsap.utils.selector(el);
      return new Promise((resolve) => {
        let finished = false;
        const done = () => {
          if (finished) return;
          finished = true;
          resolve();
        };
        if (reducedMotion()) {
          gsap.to(el, { autoAlpha: 0, duration: 0.3, onComplete: done });
          return;
        }
        live.current?.revert();
        live.current = gsap.context(() => {
          const phone = window.innerWidth < 900;
          const bk = q('.bk')[0];
          const W = bk.offsetWidth;
          const depth = parseFloat(getComputedStyle(bk).getPropertyValue('--depth')) || 44;
          const leaves = q('.bk-leaf');

          gsap.set(q('.bk-cover'), { z: depth + 3, rotateY: 0 });
          leaves.forEach((leaf, i) => gsap.set(leaf, { z: depth - 0.5 - i * 0.7, rotateY: 0 }));
          gsap.set(q('.bk-key'), { z: depth + 12, opacity: 0, x: 130, rotateX: 0 });
          gsap.set(q('.bk-strap'), { z: depth + 8, rotateY: 0, opacity: 1 });

          const tml = gsap.timeline({ onComplete: done });
          tl.current = tml;
          const F = full;
          const at = F
            ? { pose: 0, tool: 0.35, key: 1.7, cover: 2.6, pen: 3.4, write: 2.35, leaves: 6.2, zoom: 6.95 }
            : { pose: 0, tool: -1, key: -1, cover: 0.35, pen: 0.85, write: 0.85, leaves: -1, zoom: 1.95 };

          tml.to(q('.desk-light'), { opacity: 1, duration: 0.4 }, 0);
          tml.to(q('.desk-cam'), { ...poseOf('front'), duration: F ? 1.15 : 0.6, ease: 'court' }, at.pose);

          if (F) {
            // Gold tooling and foil lettering are struck into the leather.
            tml
              .fromTo(q('.bk-line'), { drawSVG: '50% 50%' }, { drawSVG: '0% 100%', duration: 1.1, ease: 'power2.inOut', stagger: 0.05 }, at.tool)
              .fromTo(q('.bk-dot'), { opacity: 0 }, { opacity: 1, duration: 0.2, stagger: 0.008 }, at.tool + 0.35)
              .fromTo(q('.bk-emblem path'), { drawSVG: '50% 50%' }, { drawSVG: '0% 100%', duration: 0.8, ease: 'power2.inOut', stagger: 0.025 }, at.tool + 0.1)
              .fromTo(q('.foil-letter'), { opacity: 0, scale: 1.35, transformOrigin: '50% 60%' }, { opacity: 1, scale: 1, duration: 0.42, ease: 'power3.out', stagger: 0.05 }, at.tool + 0.2)
              .fromTo(q('.foil-gradient'), { attr: { x1: -1400, x2: 200 } }, { attr: { x1: -100, x2: 1500 }, duration: 1.7, ease: 'power1.inOut' }, at.tool + 0.2)
              .fromTo(q('.bk-caps span'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.04 }, at.tool + 0.75)
              .fromTo(q('.bk-year'), { opacity: 0 }, { opacity: 1, duration: 0.6 }, at.tool + 1.05)
              .fromTo(q('.bk-glint'), { xPercent: -130 }, { xPercent: 130, duration: 1.1, ease: 'power2.inOut' }, at.tool + 0.75);
            // The key goes in, turns, and the clasp swings back.
            tml
              .to(q('.bk-key'), { opacity: 1, duration: 0.15 }, at.key)
              .to(q('.bk-key'), { x: 0, duration: 0.45, ease: 'power3.out' }, at.key)
              .to(q('.bk-key'), { rotateX: 178, duration: 0.32, ease: 'power2.inOut' }, at.key + 0.42)
              .to(q('.bk-strap'), { x: 1.5, duration: 0.06, repeat: 1, yoyo: true }, at.key + 0.7)
              .to(q('.bk-key'), { x: 160, opacity: 0, duration: 0.3, ease: 'power2.in' }, at.key + 0.72)
              .to(q('.bk-strap'), { rotateY: 150, opacity: 0, duration: 0.5, ease: 'power2.inOut' }, at.key + 0.8);
          } else {
            tml.to(q('.bk-strap'), { rotateY: 150, opacity: 0, duration: 0.35, ease: 'power2.inOut' }, 0.1);
          }

          // The cover opens on its marbled endpaper.
          const turn = F ? 1.3 : 0.85;
          tml
            .to(q('.bk-cover'), { rotateY: -180, duration: turn, ease: 'swing' }, at.cover)
            .to(q('.bk-cover'), { z: 2, duration: turn * 0.5, ease: 'power1.in' }, at.cover + turn * 0.5)
            .fromTo(q('.bk-cover .bk-shade'), { opacity: 0 }, { keyframes: { opacity: [0, 0.7, 0] }, duration: turn, ease: 'none' }, at.cover)
            .to(q('.desk-cam'), { x: phone ? 0 : W * 0.5, rotateX: phone ? 6 : 10, duration: turn, ease: 'swing' }, at.cover)
            .fromTo(q('.bk-cast'), { opacity: 0.85 }, { opacity: 0, duration: turn * 0.8, ease: 'power1.in' }, at.cover + turn * 0.1);

          // The pen signs the title page.
          const w = hand.current.write(at.write);
          w.pause(0);
          tml
            .fromTo(q('.hw-pen'), { opacity: 0 }, { opacity: 1, duration: 0.25 }, at.pen - 0.15)
            .add(w.play(), at.pen)
            .to(q('.hw-flourish'), { drawSVG: '100%', duration: F ? 0.45 : 0.2, ease: 'power2.inOut' }, at.pen + at.write * 0.97)
            .fromTo(q('.bk-title-sub'), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.5 }, at.pen + at.write * 0.75)
            .to(q('.hw-pen'), { opacity: 0, duration: 0.35 }, at.pen + at.write + 0.05);

          if (F) {
            leaves.forEach((leaf, i) => {
              const s = at.leaves + i * 0.105;
              const d = 0.62 - i * 0.02;
              tml
                .to(leaf, { rotateY: -180, duration: d, ease: 'power1.inOut' }, s)
                .to(leaf, { z: 4 + i * 0.8, duration: d * 0.5, ease: 'none' }, s + d * 0.5)
                .fromTo(leaf.querySelectorAll('.bk-shade'), { opacity: 0 }, { keyframes: { opacity: [0, 0.55, 0] }, duration: d, ease: 'none' }, s);
            });
            tml.fromTo(q('.bk-today > *'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.06 }, at.leaves + 0.5);
          } else {
            tml.to(leaves.slice(0, 1), { rotateY: -180, duration: 0.55, ease: 'power2.inOut' }, at.zoom - 0.28);
            tml.set(leaves.slice(1), { opacity: 0 }, at.zoom - 0.3);
          }

          // Today's page rises to meet the reader.
          tml.add(() => {
            const page = q('.bk-today-page')[0].getBoundingClientRect();
            const box = target?.()?.getBoundingClientRect();
            const to = box && box.width > 200 ? box : { left: 0, top: 0, width: window.innerWidth };
            const k = (to.width / page.width) * 1.005;
            const cam = q('.desk-cam')[0];
            const gx = gsap.getProperty(cam, 'x');
            const gy = gsap.getProperty(cam, 'y');
            const ox = window.innerWidth / 2;
            const oy = window.innerHeight / 2;
            // Left and top edges of the page land on those of the page on screen.
            gsap.to(cam, {
              x: to.left - ox - (page.left - ox - gx) * k,
              y: to.top - oy - (page.top - oy - gy) * k,
              scale: k * gsap.getProperty(cam, 'scaleX'),
              rotateX: 0,
              duration: 0.95,
              ease: 'power3.inOut',
            });
            gsap.to(el, { opacity: 0, duration: 0.42, delay: 0.5, ease: 'power1.inOut', onStart: onArrive });
          }, at.zoom);
          tml.to({}, { duration: 0.95 }, at.zoom);
        }, el);
      });
    },
    skip() {
      const el = root.current;
      tl.current?.pause();
      return new Promise((r) => gsap.to(el, { opacity: 0, duration: 0.35, ease: 'power1.out', onComplete: r }));
    },
  }), []);

  const year = today.slice(0, 4);
  const leaves = Array.from({ length: LEAVES }, (_, i) => i);
  return (
    <div ref={root} className="desk" onClick={onSkip} aria-hidden="true">
      <span className="desk-wood" />
      <span className="desk-light" />
      <div className="desk-space">
        <div className="desk-cam">
          <span className="desk-blotter"><i /></span>
          <div className="bk">
            <span className="bk-shadow" />
            <span className="bk-back" />
            <span className="bk-edge bk-edge-b" />
            <span className="bk-edge bk-edge-r" />
            <span className="bk-spine" />
            <div className="bk-block bk-today-page">
              <Ruled>
                <span className="bk-margin" />
                <div className="bk-today">
                  <span className="bk-today-num">{Number(today.slice(8))}</span>
                  <span className="bk-today-text"><b>{weekdayLong(today, lang)}</b>{monthYear(today, lang)}</span>
                </div>
              </Ruled>
              <span className="bk-cast" />
            </div>
            {leaves.map((i) => (
              <div key={i} className={`bk-leaf ${i === 0 ? 'bk-leaf-title' : ''}`} style={{ '--i': i }}>
                <div className="bk-face bk-face-front">
                  {i === 0 ? (
                    <div className="bk-paper bk-ivory">
                      <span className="bk-plate" />
                      <span className="bk-watermark" />
                      <Handwriting ref={hand} />
                      <p className="bk-title-sub">{lang === 'hi' ? t.full : t.private}</p>
                      <p className="bk-title-date">{fullDate(today, lang)}</p>
                    </div>
                  ) : <Ruled><span className="bk-margin" /></Ruled>}
                  <span className="bk-shade" />
                </div>
                <div className="bk-face bk-face-back"><Ruled className="is-back" /><span className="bk-shade" /></div>
              </div>
            ))}
            <div className="bk-cover">
              <div className="bk-face bk-face-front leather">
                <span className="bk-hinge" />
                <Tooling />
                <div className="bk-front">
                  <Emblem className="bk-emblem" strokeWidth={1.2} />
                  <FoilName className="bk-name" />
                  <span className="bk-rule"><i /></span>
                  <p className="bk-caps">{[...'CASE DIARY'].map((ch, i) => <span key={i}>{ch === ' ' ? ' ' : ch}</span>)}</p>
                  <p className="bk-year">{year}</p>
                </div>
                <span className="bk-lockplate"><i /></span>
                <span className="bk-corner bk-corner-a" /><span className="bk-corner bk-corner-b" />
                <span className="bk-glint-box"><i className="bk-glint" /></span>
                <span className="bk-shade" />
              </div>
              <div className="bk-face bk-face-back bk-marble">
                <div className="bk-bookplate">
                  <Emblem className="h-9 w-9" strokeWidth={1.2} />
                  <em>Ex Libris</em>
                  <b>Ajay Kumar Badoni</b>
                </div>
                <span className="bk-shade" />
              </div>
            </div>
            <span className="bk-strap"><i /></span>
            <span className="bk-key"><Key /></span>
          </div>
        </div>
      </div>
      <span className="desk-motes">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</span>
    </div>
  );
});
export default BookScene;
