// "Ajay Kumar Badoni" and "Case Diary" written with a fountain pen. Each letter is uncovered along
// the slant of the script while the nib travels the edge of the wet ink.
import { forwardRef, useId, useImperativeHandle, useRef } from 'react';
import { gsap } from '../lib/motion';
import { NAME, TITLE } from './outlines';

const SLANT = 0.72; // Pinyon leans about 36° from upright
const TOP = -84;
const FOOT = 44;
const VIEW_W = 880;
const TITLE_SCALE = 0.94;

const edge = (s) => `${s - 2000},${TOP} ${s - TOP * SLANT},${TOP} ${s - FOOT * SLANT},${FOOT} ${s - 2000},${FOOT}`;

/** Where the ink lies along the slant, so that the nib can follow it. */
function measure(path) {
  const len = path.getTotalLength();
  const n = Math.max(80, Math.min(200, Math.round(len / 4)));
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const p = path.getPointAtLength((len * i) / n);
    return { s: p.x + p.y * SLANT, y: p.y };
  });
  const s0 = Math.min(...pts.map((p) => p.s)) - 1;
  const s1 = Math.max(...pts.map((p) => p.s)) + 2;
  const bins = Array.from({ length: 24 }, () => [Infinity, -Infinity]);
  for (const p of pts) {
    const b = bins[Math.min(23, Math.floor(((p.s - s0) / (s1 - s0)) * 24))];
    b[0] = Math.min(b[0], p.y);
    b[1] = Math.max(b[1], p.y);
  }
  for (let i = 0; i < 24; i += 1) if (bins[i][0] === Infinity) bins[i] = i ? bins[i - 1] : [-20, 0];
  return { s0, s1, bins };
}

const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

export function Pen({ className = '' }) {
  const id = useId().replace(/[^\w]/g, '');
  return (
    <svg viewBox="0 0 300 60" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8c3036" /><stop offset="0.22" stopColor="#5a151a" /><stop offset="0.7" stopColor="#26080b" /><stop offset="1" stopColor="#4a1216" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3cf" /><stop offset="0.32" stopColor="#d3ae64" /><stop offset="0.62" stopColor="#7d5f2a" /><stop offset="1" stopColor="#e2c88b" />
        </linearGradient>
      </defs>
      <path d="M0 30 C18 25 38 20 58 18 L58 42 C38 40 18 35 0 30Z" fill={`url(#${id}g)`} />
      <path d="M1 30H40" stroke="#3f2c0c" strokeWidth="0.9" />
      <circle cx="42" cy="30" r="2.6" fill="#2b1c05" />
      <path d="M20 27.4c12-3 22-4.4 34-5.4" stroke="#fff8e2" strokeWidth="0.8" fill="none" opacity="0.8" />
      <path d="M56 16h34l6-2v32l-6-2H56z" fill={`url(#${id}b)`} />
      <rect x="95" y="12.5" width="7" height="35" rx="1.5" fill={`url(#${id}g)`} />
      <path d="M102 12.5h150c24 0 46 8 46 17.5S276 47.500 252 47.500H102z" fill={`url(#${id}b)`} />
      <path d="M106 18h146c16 0 30 4 38 9" stroke="#e7a9a0" strokeWidth="2.4" opacity="0.35" fill="none" />
      <rect x="226" y="12.5" width="4" height="35" fill={`url(#${id}g)`} />
      <rect x="233" y="12.5" width="2" height="35" fill={`url(#${id}g)`} />
    </svg>
  );
}

const Handwriting = forwardRef(function Handwriting({ className = '' }, ref) {
  const id = useId().replace(/[^\w]/g, '');
  const svg = useRef(null);
  const pen = useRef(null);

  useImperativeHandle(ref, () => ({
    /** A paused-in-place tween that writes everything in `duration` seconds. */
    write(duration) {
      const root = svg.current;
      const letters = [...root.querySelectorAll('.hw-ink')].map((path) => {
        const title = path.dataset.line === 'title';
        return { ...measure(path), poly: root.querySelector(`#${path.dataset.clip} polygon`), title };
      });
      // Time for each letter follows its width; the two lines are separated by a breath.
      let at = 0;
      for (const [i, l] of letters.entries()) {
        const span = (l.s1 - l.s0) * (l.title ? 0.95 : 1) + 26;
        if (i && l.title && !letters[i - 1].title) at += 60;
        l.from = at;
        l.to = at + span;
        at += span * 0.8;
      }
      const total = letters[letters.length - 1].to;
      const nib = { x: -40, y: 60 };
      const lines = { name: { x: (VIEW_W - NAME.width) / 2, y: 118, k: 1 }, title: { x: (VIEW_W - TITLE.width * TITLE_SCALE) / 2, y: 254, k: TITLE_SCALE } };
      const place = () => {
        const box = root.getBoundingClientRect();
        const w = root.clientWidth || box.width;
        const k = w / VIEW_W;
        if (pen.current) pen.current.style.transform = `translate3d(${nib.x * k}px, ${nib.y * k}px, 0) rotate(-38deg)`;
      };
      const state = { v: 0 };
      const draw = () => {
        const time = state.v * total;
        let live = null;
        for (const l of letters) {
          const p = Math.max(0, Math.min(1, (time - l.from) / (l.to - l.from)));
          const s = p >= 1 ? l.s1 + 200 : l.s0 + (l.s1 - l.s0) * ease(p);
          l.poly.setAttribute('points', edge(p <= 0 ? l.s0 - 400 : s));
          if (p > 0 && p < 1) live = { l, p, s };
        }
        if (live) {
          const { l, p, s } = live;
          const b = l.bins[Math.max(0, Math.min(23, Math.floor(ease(p) * 24)))];
          const mid = (b[0] + b[1]) / 2;
          const y = mid + ((b[1] - b[0]) / 2) * Math.sin(p * Math.PI * 5);
          const line = l.title ? lines.title : lines.name;
          const tx = line.x + (s - y * SLANT) * line.k;
          const ty = line.y + y * line.k;
          const far = Math.hypot(tx - nib.x, ty - nib.y) > 160;
          nib.x += (tx - nib.x) * (far ? 0.3 : 0.55);
          nib.y += (ty - nib.y) * (far ? 0.3 : 0.5);
        }
        place();
      };
      draw();
      return gsap.to(state, { v: 1, duration, ease: 'none', onUpdate: draw, onComplete: draw });
    },
    pen: () => pen.current,
    flourish: () => svg.current.querySelector('.hw-flourish'),
  }), []);

  const line = (set, name) =>
    set.glyphs.map((g, i) => (
      <g key={`${name}${i}`}>
        <clipPath id={`${id}${name}${i}`}><polygon points={edge(-3000)} /></clipPath>
        <g clipPath={`url(#${id}${name}${i})`}><path className="hw-ink" data-line={name} data-clip={`${id}${name}${i}`} d={g.d} /></g>
      </g>
    ));

  return (
    <div className={`hw ${className}`}>
      <svg ref={svg} viewBox={`0 0 ${VIEW_W} 340`} aria-hidden="true" focusable="false" className="hw-svg">
        <g transform={`translate(${(VIEW_W - NAME.width) / 2} 118)`}>{line(NAME, 'name')}</g>
        <g transform={`translate(${(VIEW_W - TITLE.width * TITLE_SCALE) / 2} 254) scale(${TITLE_SCALE})`}>{line(TITLE, 'title')}</g>
        <path className="hw-flourish" d="M232 312C300 292 352 330 424 310S556 292 648 304C604 300 566 306 540 316" />
      </svg>
      <span ref={pen} className="hw-pen"><Pen /></span>
    </div>
  );
});
export default Handwriting;

/** The name in gold foil, for the book's cover. */
export function FoilName({ className = '' }) {
  const id = useId().replace(/[^\w]/g, '');
  return (
    <svg viewBox="-12 -84 820 128" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1="-400" y1="-80" x2="1200" y2="60" className="foil-gradient">
          {['#7d5f2a', '#e8d29b', '#c49b52', '#fdf3d4', '#c79d55', '#8a6a32', '#ecd7a4', '#b08a48', '#f7e7b6', '#8a6a32'].map((c, i) => <stop key={i} offset={i / 9} stopColor={c} />)}
        </linearGradient>
      </defs>
      <g fill={`url(#${id}f)`} stroke={`url(#${id}f)`} strokeWidth="1.1" strokeLinejoin="round">
        {NAME.glyphs.map((g, i) => <path key={i} className="foil-letter" d={g.d} />)}
      </g>
    </svg>
  );
}
