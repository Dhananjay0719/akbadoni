const cache = new Map();
function fmt(lang, opts) {
  const key = lang + JSON.stringify(opts);
  if (!cache.has(key)) cache.set(key, new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN-u-nu-latn' : 'en-IN', { timeZone: 'UTC', ...opts }));
  return cache.get(key);
}

/** ISO date → "26 October 2024" / "26 अक्टूबर 2024" (or month + year with `short`). */
export function formatDate(iso, short = false, lang = 'en') {
  if (!iso) return '';
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  return fmt(lang, short ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

/** ISO date → parts for stamps, e.g. { day: '26', month: 'Oct', year: '2024' }. */
export function dateParts(iso, lang = 'en') {
  const d = new Date(`${String(iso).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return { day: String(d.getUTCDate()), month: fmt(lang, { month: 'short' }).format(d), year: String(d.getUTCFullYear()) };
}

export const yearOf = (iso) => (iso ? iso.slice(0, 4) : '');

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII'];
export const roman = (i) => ROMAN[i] || String(i + 1);

export const areasOf = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);

export const telHref = (p) => `tel:${String(p || '').replace(/[^+\d]/g, '')}`;

/** "@name" from a profile address such as https://www.instagram.com/name, or ''. */
export function handleOf(url) {
  try {
    const name = new URL(url).pathname.split('/').filter(Boolean)[0];
    return name ? `@${decodeURIComponent(name)}` : '';
  } catch {
    return '';
  }
}

/** Span of judgement years, e.g. "2021–2026". */
export function yearSpan(judgements) {
  const years = judgements.map((j) => Number(yearOf(j.judgementDate))).filter(Boolean);
  if (!years.length) return '';
  const min = Math.min(...years);
  const max = Math.max(...years);
  return min === max ? String(min) : `${min}–${max}`;
}
