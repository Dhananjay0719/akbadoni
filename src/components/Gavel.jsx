import { useId } from 'react';

/** Gavel and sounding block. `.gavel-hammer` turns about the end of its handle. */
export function GavelArt({ className = '' }) {
  const id = useId().replace(/[^\w]/g, '');
  return (
    <svg viewBox="0 0 220 150" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a4a2e" />
          <stop offset="0.35" stopColor="#5c2a1a" />
          <stop offset="1" stopColor="#2b110b" />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7b3f27" />
          <stop offset="0.5" stopColor="#4c2115" />
          <stop offset="1" stopColor="#240e08" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf3d4" />
          <stop offset="0.3" stopColor="#d7b56f" />
          <stop offset="0.6" stopColor="#8f6c30" />
          <stop offset="1" stopColor="#d9bb7c" />
        </linearGradient>
      </defs>
      <g className="gavel-block">
        <ellipse cx="66" cy="141" rx="58" ry="6" fill="#000" opacity="0.35" />
        <path d="M22 122h88l7 16H15z" fill={`url(#${id}w)`} />
        <rect x="26" y="114" width="80" height="9" rx="2" fill={`url(#${id}b)`} />
        <rect x="32" y="109" width="68" height="6" rx="2" fill={`url(#${id}w)`} />
      </g>
      <g className="gavel-hammer" style={{ transformOrigin: '206px 78px', transformBox: 'view-box' }}>
        <rect x="76" y="71" width="132" height="13" rx="6.5" fill={`url(#${id}h)`} />
        <rect x="196" y="69" width="14" height="17" rx="5" fill={`url(#${id}b)`} />
        <rect x="104" y="69.5" width="6" height="16" rx="1.5" fill={`url(#${id}b)`} />
        <rect x="42" y="48" width="48" height="60" rx="5" fill={`url(#${id}w)`} />
        <rect x="38" y="46" width="56" height="10" rx="3" fill={`url(#${id}w)`} />
        <rect x="38" y="100" width="56" height="10" rx="3" fill={`url(#${id}w)`} />
        <rect x="42" y="59" width="48" height="4.5" fill={`url(#${id}b)`} />
        <rect x="42" y="93" width="48" height="4.5" fill={`url(#${id}b)`} />
        <rect x="47" y="48" width="5" height="60" rx="2" fill="#fff" opacity="0.09" />
      </g>
    </svg>
  );
}
