import { useId } from 'react';
import { useLang } from '../lib/i18n';
import { dateParts } from '../lib/format';

/** Registry-style date stamp; pressed onto the page when its card appears. */
export default function Stamp({ date, className = '' }) {
  const { c, lang, hi } = useLang();
  const id = useId().replace(/[^\w]/g, '');
  const d = dateParts(date, lang);
  if (!d) return null;
  const spacing = hi ? 0 : 2.6;
  return (
    <svg viewBox="0 0 120 120" className={`stamp ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <path id={`${id}a`} d="M17 60a43 43 0 0 1 86 0" />
        <path id={`${id}b`} d="M12 60a48 48 0 0 0 96 0" />
      </defs>
      <g fill="none" stroke="currentColor">
        <circle cx="60" cy="60" r="57" strokeWidth="2.4" />
        <circle cx="60" cy="60" r="53" strokeWidth="0.8" />
        <circle cx="60" cy="60" r="34" strokeWidth="1.2" />
        <path d="M22 60h-6M104 60h-6" strokeWidth="1.6" />
      </g>
      <g fill="currentColor" fontFamily="Jost, Mukta, sans-serif" textAnchor="middle">
        <text fontSize={hi ? 13 : 11} fontWeight="600" letterSpacing={spacing}><textPath href={`#${id}a`} startOffset="50%">{hi ? c.judgements.stamp : c.judgements.stamp.toUpperCase()}</textPath></text>
        <text fontSize={hi ? 11.5 : 9} fontWeight="600" letterSpacing={spacing}><textPath href={`#${id}b`} startOffset="50%">{hi ? c.judgements.stampCourt : c.judgements.stampCourt.toUpperCase()}</textPath></text>
        <text x="60" y="57" fontSize="17" fontWeight="600">{d.day} {d.month}</text>
        <text x="60" y="76" fontSize="17" fontWeight="600" letterSpacing="1">{d.year}</text>
      </g>
    </svg>
  );
}
