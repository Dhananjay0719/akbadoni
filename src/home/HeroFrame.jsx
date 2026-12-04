// The advocate's portrait: a photograph of him at his desk in an arched gilt frame, in the hero
// (with arches and rays of light behind it) and on the profile page. Shapes share one plan: a
// 400 x 500 picture whose arch is a semicircle of radius 200 centred at (200, 200).
import { useId } from 'react';
import EngravedPortrait from '../components/EngravedPortrait';

export const CHAMBER_PHOTO = {
  src: '/images/portrait/chamber-864.webp',
  srcSet: '/images/portrait/chamber-576.webp 576w, /images/portrait/chamber-864.webp 864w, /images/portrait/chamber-1152.webp 1152w',
  sizes: '(min-width: 1024px) 29rem, 76vw',
  width: 1152,
  height: 1440,
  face: [0.645, 0.4],
  fit: 'object-cover',
};

/** Half an arch of radius r, from the crown down one side (-1 left, 1 right) to y = bottom. */
const half = (r, bottom, side) => `M200,${200 - r} A${r},${r} 0 0 ${side < 0 ? 0 : 1} ${200 + side * r},200 V${bottom}`;
/** A whole arch, from the bottom left up over the crown and down to the bottom right. */
const whole = (r, bottom) => `M${200 - r},${bottom} V200 A${r},${r} 0 0 1 ${200 + r},200 V${bottom}`;

// Gilt for a dark ground (the hero), and a deeper gilt that holds on the light paper of the pages.
const GOLD = [
  [0, '#7d5e28'],
  [0.22, '#e9d29b'],
  [0.4, '#a9813f'],
  [0.58, '#f6e6bc'],
  [0.78, '#9c7634'],
  [1, '#d9bd7e'],
];
const GOLD_ON_PAPER = [
  [0, '#765722'],
  [0.22, '#cfaa63'],
  [0.4, '#93702f'],
  [0.58, '#e2c88b'],
  [0.78, '#765722'],
  [1, '#b48a45'],
];
const stops = (gold) => gold.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />);

/**
 * The photograph in its arched gilt frame. It fills its parent, which sets the size (4 : 5).
 * In the hero the picture is first engraved and then developed (EngravedPortrait), the moulding
 * fades into the dark below it and a glint of light runs down it. `still` (the profile page): the
 * plain photograph in a closed frame on light paper, with `sizes` for its width there.
 */
export function ChamberFrame({ alt, controls, still = false, sizes = CHAMBER_PHOTO.sizes }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const p = CHAMBER_PHOTO;
  // the moulding, outer and inner: in the hero each side runs on below the picture and fades; on
  // the page it turns along the foot of the frame
  const [outer, inner] = still ? [514, 506] : [540, 530];
  const side = (r, foot, s) => (still ? `${half(r, foot, s)} H200` : half(r, foot, s));
  return (
    <div className={`hero-frame ${still ? 'is-still' : ''}`}>
      <div className="hero-frame-photo">
        {still ? (
          <img src={p.src} srcSet={p.srcSet} sizes={sizes} alt={alt} width={p.width} height={p.height} decoding="async" draggable="false" className={`block h-full w-full ${p.fit}`} />
        ) : (
          <EngravedPortrait alt={alt} controls={controls} image={p} className="h-full w-full" />
        )}
      </div>
      <span className="hero-frame-sheen" aria-hidden="true" />
      <svg className="hero-frame-lines" viewBox="0 0 400 500" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="-20" y1="-40" x2="420" y2="520">{stops(still ? GOLD_ON_PAPER : GOLD)}</linearGradient>
          {!still && (
            <>
              <linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1="0" y1="-60" x2="0" y2="540">
                <stop offset="0" stopColor="#fff" />
                <stop offset="0.62" stopColor="#fff" />
                <stop offset="0.86" stopColor="#fff" stopOpacity="0.35" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
              <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-60" y="-60" width="520" height="620">
                <rect x="-60" y="-60" width="520" height="620" fill={`url(#${id}f)`} />
              </mask>
              <filter id={`${id}b`} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.2" />
              </filter>
              <radialGradient id={`${id}k`}>
                <stop offset="0" stopColor="#fff6dc" stopOpacity="0.95" />
                <stop offset="0.35" stopColor="#f0dcab" stopOpacity="0.4" />
                <stop offset="1" stopColor="#f0dcab" stopOpacity="0" />
              </radialGradient>
            </>
          )}
        </defs>
        <g mask={still ? undefined : `url(#${id}m)`} fill="none">
          <g stroke={`url(#${id}g)`}>
            <path className="hf-draw" pathLength="1" d={side(214, outer, -1)} />
            <path className="hf-draw" pathLength="1" d={side(214, outer, 1)} />
            <path className="hf-draw hf-thin" pathLength="1" d={side(206, inner, -1)} />
            <path className="hf-draw hf-thin" pathLength="1" d={side(206, inner, 1)} />
            <path className="hf-fillet" d={still ? `${whole(191, 491)} Z` : whole(191, 520)} />
          </g>
          {/* a glint of light that leaves the keystone and runs down both sides of the moulding */}
          {!still &&
            [-1, 1].map((s) => (
              <g key={s}>
                <path className="hf-run hf-run-glow" pathLength="1" d={half(214, 540, s)} filter={`url(#${id}b)`} />
                <path className="hf-run" pathLength="1" d={half(214, 540, s)} />
              </g>
            ))}
        </g>
        {!still && <circle className="hf-key-glow" cx="200" cy="-14" r="22" fill={`url(#${id}k)`} />}
        <g className="hf-key" fill={`url(#${id}g)`}>
          <path d="M200,-24 L207.5,-14 L200,-4 L192.5,-14 Z" />
        </g>
      </svg>
    </div>
  );
}

const ARCHES = [
  { r: 236, o: 0.5 },
  { r: 274, o: 0.38 },
  { r: 324, o: 0.28 },
  { r: 388, o: 0.19 },
  { r: 466, o: 0.12 },
];

// Fine rays fanning out from behind the arch, a little below the horizon on either side.
const RAYS = (() => {
  const n = 72;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = ((166 + (i * 208) / n) * Math.PI) / 180;
    const r1 = i % 3 === 0 ? 760 : i % 3 === 1 ? 560 : 640;
    const f = (v) => v.toFixed(1);
    d += `M${f(200 + 250 * Math.cos(a))},${f(200 + 250 * Math.sin(a))}L${f(200 + r1 * Math.cos(a))},${f(200 + r1 * Math.sin(a))}`;
  }
  return d;
})();

export function Halo() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg className="hero-halo" viewBox="-600 -560 1600 1600" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}glow`} gradientUnits="userSpaceOnUse" cx="200" cy="215" r="430">
          <stop offset="0" stopColor="#e2c88b" stopOpacity="0.34" />
          <stop offset="0.42" stopColor="#b48a45" stopOpacity="0.12" />
          <stop offset="1" stopColor="#b48a45" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}rf`} gradientUnits="userSpaceOnUse" cx="200" cy="200" r="760">
          <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.42" stopColor="#fff" />
          <stop offset="0.7" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}down`} gradientUnits="userSpaceOnUse" x1="0" y1="-560" x2="0" y2="820">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.5" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="-300" y1="-300" x2="700" y2="700">{stops(GOLD)}</linearGradient>
        <mask id={`${id}rm`} maskUnits="userSpaceOnUse" x="-600" y="-560" width="1600" height="1600">
          <rect x="-600" y="-560" width="1600" height="1600" fill={`url(#${id}rf)`} />
        </mask>
        <mask id={`${id}dm`} maskUnits="userSpaceOnUse" x="-600" y="-560" width="1600" height="1600">
          <rect x="-600" y="-560" width="1600" height="1600" fill={`url(#${id}down)`} />
        </mask>
      </defs>
      <circle className="halo-glow" cx="200" cy="215" r="430" fill={`url(#${id}glow)`} />
      <g mask={`url(#${id}dm)`}>
        <g mask={`url(#${id}rm)`}>
          <path className="halo-rays" d={RAYS} />
        </g>
        <g fill="none" stroke={`url(#${id}g)`}>
          {ARCHES.map(({ r, o }, i) => (
            <g key={r} className="halo-arch" style={{ '--i': i, '--o': o }}>
              <path className="halo-line" pathLength="1" d={half(r, 900, -1)} />
              <path className="halo-line" pathLength="1" d={half(r, 900, 1)} />
              {/* only the innermost arch is crowned: the others would sit under the menu */}
              {i === 0 && <path className="halo-crown" fill={`url(#${id}g)`} stroke="none" d={`M200,${200 - r - 5} L203.5,${200 - r} L200,${200 - r + 5} L196.5,${200 - r} Z`} />}
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}
