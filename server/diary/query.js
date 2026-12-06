// Pure helpers over an array of entries. Used by the JSON store (local development) so that it
// answers exactly the same questions as the SQL in store-pg.js.

import { RESOLVED, addDays, normaliseCaseNo } from '../../shared/diary.js';

const byPage = (a, b) => a.position - b.position || a.createdAt.localeCompare(b.createdAt);
const byDate = (a, b) => a.date.localeCompare(b.date);

export const chainOf = (rows, caseId) => rows.filter((r) => r.caseId === caseId).sort(byDate);

const withFirst = (rows, list) => {
  const first = new Map();
  for (const r of rows) if (!first.has(r.caseId) || r.date < first.get(r.caseId)) first.set(r.caseId, r.date);
  return list.map((r) => ({ ...r, first: first.get(r.caseId) === r.date }));
};

export const dayRows = (rows, date) => withFirst(rows, rows.filter((r) => r.date === date).sort(byPage));

export function rangeOf(rows, from, to, detail) {
  const days = {};
  for (const r of [...rows].sort(byPage)) {
    if (r.date < from || r.date > to) continue;
    const d = (days[r.date] ??= { count: 0, resolved: 0, open: 0, ...(detail ? { items: [] } : {}) });
    d.count += 1;
    if (r.stage === RESOLVED) d.resolved += 1;
    else if (!r.nextDate) d.open += 1;
    if (detail && d.items.length < 4) d.items.push({ id: r.id, party: r.party, caseNo: r.caseNo, stage: r.stage });
  }
  return days;
}

export const pendingOf = (rows, today) =>
  withFirst(rows, rows.filter((r) => !r.nextDate && r.stage !== RESOLVED && r.date < today).sort((a, b) => byDate(a, b) || byPage(a, b)));

/** The last entry of every case. */
export function tails(rows) {
  const last = new Map();
  for (const r of rows) if (!last.has(r.caseId) || r.date > last.get(r.caseId).date) last.set(r.caseId, r);
  return [...last.values()];
}

export function overviewOf(rows, today) {
  const on = (d) => rows.filter((r) => r.date === d);
  const week = addDays(today, 7);
  const ends = tails(rows);
  const year = today.slice(0, 4);
  return {
    today: on(today).length,
    todayOpen: on(today).filter((r) => !r.nextDate && r.stage !== RESOLVED).length,
    tomorrow: on(addDays(today, 1)).length,
    week: rows.filter((r) => r.date > today && r.date <= week).length,
    overdue: rows.filter((r) => !r.nextDate && r.stage !== RESOLVED && r.date < today).length,
    running: ends.filter((r) => r.stage !== RESOLVED).length,
    resolvedThisYear: ends.filter((r) => r.stage === RESOLVED && r.date.startsWith(year)).length,
  };
}

export function searchOf(rows, q, today, limit = 40) {
  const needle = q.toLowerCase();
  if (!needle) return [];
  const loose = normaliseCaseNo(q);
  const hits = new Set(
    rows
      .filter((r) => [r.party, r.caseNo, r.court, r.section].some((x) => (x || '').toLowerCase().includes(needle)) || (loose.length > 1 && normaliseCaseNo(r.caseNo).includes(loose)))
      .map((r) => r.caseId),
  );
  return tails(rows.filter((r) => hits.has(r.caseId)))
    .map((last) => {
      const chain = chainOf(rows, last.caseId);
      const upcoming = chain.find((r) => r.date >= today);
      return { ...last, entries: chain.length, upcoming: upcoming ? upcoming.date : '' };
    })
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}

export const runningByCaseNo = (rows, caseNo) =>
  tails(rows).find((r) => r.stage !== RESOLVED && r.caseNo && normaliseCaseNo(r.caseNo) === caseNo) || null;

export function courtsOf(rows) {
  const n = new Map();
  for (const r of rows) if (r.court) n.set(r.court, (n.get(r.court) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c).slice(0, 100);
}
