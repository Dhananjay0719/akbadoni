import { useEffect, useRef } from 'react';
import { onStage, reducedMotion } from '../lib/motion';

// Guilloché: the interlaced line-work engraved on stamp paper, share certificates and bank notes.
// Each band is `k` strands of r(θ) = r + a·sin(nθ + phase), optionally swelling `m` times round.
const PRESETS = {
  outer: [
    { r: 0.965, a: 0.028, n: 60, k: 5 },
    { r: 0.86, a: 0.078, n: 24, k: 12, m: 8, b: 0.45 },
  ],
  inner: [
    { r: 0.86, a: 0.115, n: 16, k: 12, m: 4, b: 0.3 },
    { r: 0.56, a: 0.17, n: 12, k: 14, m: 6, b: 0.5 },
    { r: 0.25, a: 0.13, n: 8, k: 10 },
  ],
  rosette: [
    { r: 0.9, a: 0.085, n: 32, k: 8 },
    { r: 0.6, a: 0.2, n: 12, k: 14, m: 6, b: 0.45 },
    { r: 0.24, a: 0.13, n: 8, k: 8 },
  ],
  ring: [
    { r: 0.94, a: 0.045, n: 48, k: 6 },
    { r: 0.84, a: 0.06, n: 24, k: 8 },
  ],
};

const TONES = {
  gold: ['#7d5f2a', '#e8d29b', '#b48a45', '#fdf3d4', '#93702f', '#e2c88b', '#8a6a32', '#f0dcab', '#7d5f2a'],
  ink: ['#131e1a', '#2a3e36', '#131e1a', '#2a3e36', '#131e1a'],
  wax: ['#531417', '#b5423f', '#701d20', '#d98a82', '#531417'],
};

/** Engraves itself line by line, then rests as a still image (rotation is left to CSS). */
export default function Guilloche({ preset = 'rosette', tone = 'gold', width = 0.6, opacity = 0.8, duration = 2.4, className = '', style }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    let raf = 0;
    let off = () => {};
    let io;
    const draw = (animate) => {
      const size = canvas.clientWidth;
      if (!size) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const px = Math.round(Math.min(size * dpr, 1500));
      canvas.width = px;
      canvas.height = px;
      const g = canvas.getContext('2d');
      const c = px / 2;
      const R = c * 0.985;
      const stops = TONES[tone];
      let stroke = stops[1];
      if (g.createConicGradient) {
        stroke = g.createConicGradient(-0.6, c, c);
        stops.forEach((s, i) => stroke.addColorStop(i / (stops.length - 1), s));
      }
      g.strokeStyle = stroke;
      g.lineWidth = Math.max(0.5, width * (px / size));
      g.globalAlpha = opacity;
      const strands = [];
      for (const b of PRESETS[preset]) {
        const steps = Math.max(360, b.n * 22);
        for (let j = 0; j < b.k; j += 1) strands.push({ b, steps, phase: (2 * Math.PI * j) / b.k, at: 0, lag: (strands.length % 12) * 0.018 });
      }
      const point = ({ b, phase }, t) => {
        const swell = b.m ? (1 + b.b * Math.sin(b.m * t)) / (1 + b.b) : 1;
        const r = R * (b.r + b.a * swell * Math.sin(b.n * t + phase));
        return [c + r * Math.cos(t), c + r * Math.sin(t)];
      };
      const advance = (p) => {
        for (const s of strands) {
          const local = Math.min(1, Math.max(0, (p - s.lag) / (1 - 0.22)));
          const to = Math.round(local * s.steps);
          if (to <= s.at) continue;
          g.beginPath();
          const [x0, y0] = point(s, (s.at / s.steps) * 2 * Math.PI);
          g.moveTo(x0, y0);
          for (let i = s.at + 1; i <= to; i += 1) {
            const [x, y] = point(s, (i / s.steps) * 2 * Math.PI);
            g.lineTo(x, y);
          }
          g.stroke();
          s.at = to;
        }
      };
      if (!animate) {
        advance(1.3);
        return;
      }
      const t0 = performance.now();
      const frame = (now) => {
        const x = Math.min(1, (now - t0) / (duration * 1000));
        advance((1 - (1 - x) ** 3) * 1.25);
        if (x < 1) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };

    if (reducedMotion() || !('IntersectionObserver' in window)) draw(false);
    else {
      io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        off = onStage(() => draw(true));
      });
      io.observe(canvas);
    }
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      off();
    };
  }, [preset, tone, width, opacity, duration]);

  return <canvas ref={ref} aria-hidden="true" className={`block aspect-square ${className}`} style={style} />;
}
