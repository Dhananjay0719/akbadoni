// Rules shared by the case diary's server and browser code: stages and calendar arithmetic.
// Dates are plain 'YYYY-MM-DD' strings everywhere, so they sort correctly and never shift
// with a time zone. "Today" is always the date in India, wherever the server happens to run.

export const RESOLVED = 'Resolved';
// The stages in the order a case moves through them (the owner's order, December 2026).
export const DEFAULT_STAGES = [
  'Appearance',
  'Charge',
  'Prosecution Evidence',
  'Statement under Section 313',
  'Defence Evidence',
  'Argument',
  'Judgement',
  'Objection',
  'Written Statement',
  RESOLVED,
];
// Raised when the stage list changes in a way stored entries must follow (server/diary/index.js).
export const STAGES_VERSION = 2;
export const MAX_STAGES = 30;

export const LIMITS = { court: 160, caseNo: 120, party: 240, section: 200, stage: 40 };

const TZ = 'Asia/Kolkata';
const fmtIN = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });

/** Today's date in India. */
export const todayIST = (now = new Date()) => fmtIN.format(now);

const utc = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const iso = (date) => date.toISOString().slice(0, 10);

/** Strict check: a real calendar date, so 2026-02-31 is rejected. */
export function isDate(v) {
  if (typeof v !== 'string' || !/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(v)) return false;
  const d = utc(v);
  return !Number.isNaN(d.getTime()) && iso(d) === v;
}

export function addDays(v, n) {
  const d = utc(v);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}

/** Same day in another month, clamped to that month's last day. */
export function addMonths(v, n) {
  const [y, m, day] = v.split('-').map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return iso(new Date(Date.UTC(y, m - 1 + n, Math.min(day, last))));
}

/** 0 = Sunday … 6 = Saturday */
export const weekday = (v) => utc(v).getUTCDay();
export const isSunday = (v) => weekday(v) === 0;

export const daysInYear = (y) => ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365);
export const dayOfYear = (v) => Math.round((utc(v) - Date.UTC(Number(v.slice(0, 4)), 0, 1)) / 86400000) + 1;
export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 86400000);

/** Six weeks of dates covering a month; weeks start on Monday. `month` is 1–12. */
export function monthGrid(year, month) {
  const first = iso(new Date(Date.UTC(year, month - 1, 1)));
  const lead = (weekday(first) + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => addDays(first, i - lead));
}

/** Case numbers compared loosely: "S.T. 118/2022" equals "ST 118 / 2022". */
export const normaliseCaseNo = (s) => String(s || '').toLowerCase().replace(/[\s.\-_,()]+/g, '');

// Older names and common misspellings, by their letters and digits only, and the stage they mean.
// "Evidence" was the old single evidence stage: those cases are at the prosecution's evidence.
const ALIASES = {
  apperance: 'Appearance', appearence: 'Appearance', apperence: 'Appearance',
  charges: 'Charge', framingofcharge: 'Charge', framingofcharges: 'Charge', chargeframing: 'Charge',
  evidence: 'Prosecution Evidence', evidance: 'Prosecution Evidence', prosecutionevidance: 'Prosecution Evidence', pe: 'Prosecution Evidence',
  defenseevidence: 'Defence Evidence', defenseevidance: 'Defence Evidence', defenceevidance: 'Defence Evidence', de: 'Defence Evidence',
  arguement: 'Argument', arguments: 'Argument', arguements: 'Argument', finalargument: 'Argument', finalarguments: 'Argument',
  judgment: 'Judgement', judgements: 'Judgement', judgments: 'Judgement',
  objections: 'Objection',
  writtenstatements: 'Written Statement', ws: 'Written Statement',
};
const SMALL = new Set(['under', 'of', 'and', 'or', 'for', 'in', 'on', 'by', 'to', 'the', 'a', 'an', 'u/s']);
const letters = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const KNOWN = new Map(DEFAULT_STAGES.map((s) => [letters(s), s]));

/** A stage as it should be written: a known stage spelled correctly, any other with capitals. */
export function canonicalStage(raw) {
  const s = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, LIMITS.stage);
  if (!s) return '';
  const k = letters(s);
  if (KNOWN.has(k)) return KNOWN.get(k);
  if (ALIASES[k]) return ALIASES[k];
  if (/313/.test(k) && /statement|313$|^313/.test(k)) return 'Statement under Section 313';
  return s
    .split(' ')
    .map((w, i) => (i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

/** Stage list in display order: the standard stages first, then any added, "Resolved" always last. */
export function orderStages(list) {
  const seen = new Set([RESOLVED.toLowerCase()]);
  const out = [];
  for (const raw of [...DEFAULT_STAGES.slice(0, -1), ...(Array.isArray(list) ? list : [])]) {
    const s = canonicalStage(raw);
    if (!s || seen.has(s.toLowerCase())) continue;
    seen.add(s.toLowerCase());
    out.push(s);
  }
  return [...out.slice(0, MAX_STAGES - 1), RESOLVED];
}
