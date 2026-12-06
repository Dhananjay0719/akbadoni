// Copy, dates and error messages for the diary in the language being shown.
import en from '../i18n/diary.en';
import hi from '../i18n/diary.hi';
import { useLang } from '../lib/i18n';

const cache = new Map();
const fmt = (lang, opts) => {
  const key = lang + JSON.stringify(opts);
  if (!cache.has(key)) cache.set(key, new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN-u-nu-latn' : 'en-IN', { timeZone: 'UTC', ...opts }));
  return cache.get(key);
};
const utc = (iso) => new Date(`${iso}T00:00:00Z`);
const make = (opts) => (iso, lang = 'en') => (iso ? fmt(lang, opts).format(utc(iso)) : '');

export const shortDate = make({ day: 'numeric', month: 'short', year: 'numeric' });
export const fullDate = make({ day: 'numeric', month: 'long', year: 'numeric' });
export const dayMonth = make({ day: 'numeric', month: 'short' });
export const longDate = make({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const weekdayLong = make({ weekday: 'long' });
export const weekdayShort = make({ weekday: 'short' });
export const monthLong = make({ month: 'long' });
export const monthShort = make({ month: 'short' });
export const monthYear = make({ month: 'long', year: 'numeric' });
export const dmy = (iso) => (iso ? iso.split('-').reverse().join('.') : '');

export function useT() {
  const { lang } = useLang();
  return { lang, t: lang === 'hi' ? hi : en };
}

export const stageName = (t, stage) => t.stages[stage] || stage;

/** Which colour family a stage belongs to. */
export function stageTone(stage) {
  const known = {
    Appearance: 'brass',
    Charge: 'umber',
    'Prosecution Evidence': 'blue',
    'Statement under Section 313': 'teal',
    'Defence Evidence': 'green',
    Argument: 'plum',
    Judgement: 'slate',
    Objection: 'umber',
    'Written Statement': 'teal',
    Resolved: 'wax',
  }[stage];
  if (known) return known;
  let h = 0;
  for (const ch of stage || '') h = (h * 31 + ch.codePointAt(0)) % 997;
  return ['green', 'teal', 'umber', 'slate'][h % 4];
}

/** The server explains itself in English with a code; say it in the reader's language. */
export function errorText(t, lang, e) {
  const d = e?.details?.date ? shortDate(e.details.date, lang) : '';
  switch (e?.code) {
    case 'offline': return t.errors.offline;
    case 'missing': return t.errors.missing;
    case 'exists': return t.errors.exists;
    case 'resolved': return t.errors.resolved(d);
    case 'order': return t.errors.order(d);
    case 'invalid': {
      const f = e.fields || {};
      const long = Object.values(f).some((m) => /at most/.test(m));
      if (long) return t.errors.long;
      if (f.nextDate) return /resolved/i.test(f.nextDate) ? t.errors.nextOnResolved : t.errors.nextDate;
      for (const k of ['prevDate', 'date', 'stage', 'party']) if (f[k]) return t.errors[k];
      return lang === 'en' ? e.message : t.errors.server;
    }
    default: return lang === 'en' && e?.message ? e.message : t.errors.server;
  }
}
