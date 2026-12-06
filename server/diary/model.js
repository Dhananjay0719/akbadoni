// The case diary's rules.
//
// Every case is a chain of dated entries, one per court date:
//
//     12 Nov ──► 3 Dec ──► 18 Dec ──► …
//
// Writing a Next Date on one page adds the case to that date's page automatically, with the
// earlier date filled in as its Previous Date. The invariants, restored after every change by
// relink():
//
//   • an entry's Next Date is the date of the following entry, or empty if there is none
//   • an entry's Previous Date is the date of the preceding entry; on the first entry it is
//     whatever the advocate typed (the case may be older than the diary)
//   • only the last entry of a chain can be "Resolved", and then it has no Next Date
//
// The store (JSON file or Postgres) only has to offer simple row operations inside a
// transaction, so both behave identically.

import { LIMITS, RESOLVED, canonicalStage, isDate, normaliseCaseNo, orderStages } from '../../shared/diary.js';

export class DiaryError extends Error {
  constructor(status, message, { code = '', fields = null, details = null } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.details = details;
  }
}

// eslint-disable-next-line no-control-regex -- stripping control characters is the point
const CTRL = /[\u0000-\u001F\u007F]/g;
const TEXT = ['court', 'caseNo', 'party', 'section'];
const LABEL = { court: 'Court', caseNo: 'Case No', party: 'Party Name', section: 'Section', stage: 'Stage', date: 'Date', prevDate: 'Previous Date', nextDate: 'Next Date' };

const clean = (v) => String(v ?? '').replace(CTRL, ' ').replace(/\s+/g, ' ').trim();

function readText(input, k, errors) {
  const v = clean(input[k]);
  if (v.length > LIMITS[k]) errors[k] = `${LABEL[k]} must be at most ${LIMITS[k]} characters.`;
  return v;
}

function readDate(input, k, errors) {
  const v = clean(input[k]);
  if (v && !isDate(v)) errors[k] = `${LABEL[k]} must be a valid date.`;
  return v;
}

function check(errors) {
  if (Object.keys(errors).length) {
    throw new DiaryError(422, Object.values(errors)[0], { code: 'invalid', fields: errors });
  }
}

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k) && o[k] !== undefined;

async function relink(tx, caseId) {
  const rows = await tx.chain(caseId);
  for (let i = 0; i < rows.length; i += 1) {
    const prev = rows[i - 1];
    const next = rows[i + 1];
    const patch = {};
    const nextDate = next ? next.date : '';
    if (rows[i].nextDate !== nextDate) patch.nextDate = nextDate;
    if (prev) {
      if (rows[i].prevDate !== prev.date) patch.prevDate = prev.date;
    } else if (rows[i].prevDate && rows[i].prevDate >= rows[i].date) {
      patch.prevDate = '';
    }
    if (Object.keys(patch).length) await tx.patch(rows[i].id, patch);
  }
}

const needsConfirm = (rows, message) =>
  new DiaryError(409, message, { code: 'confirm', details: { dates: rows.map((r) => r.date) } });

export function createDiary(store) {
  const stages = async () => orderStages((await store.getMeta()).stages);

  // `list` is read before a transaction opens: a query on a second connection while one is held
  // could leave simultaneous saves waiting on each other.
  function validStage(value, list, current) {
    const v = canonicalStage(clean(value));
    if (!v) throw new DiaryError(422, 'Stage is required.', { code: 'invalid', fields: { stage: 'Stage is required.' } });
    if (current && v === current) return v;
    const hit = list.find((s) => s.toLowerCase() === v.toLowerCase());
    if (!hit) throw new DiaryError(422, 'Choose a stage from the list.', { code: 'invalid', fields: { stage: 'Choose a stage from the list.' } });
    return hit;
  }

  /** Give `row` a following entry on `nextDate`, moving the one it already has if necessary. */
  async function setNext(tx, row, nextDate) {
    const chain = await tx.chain(row.caseId);
    const i = chain.findIndex((r) => r.id === row.id);
    const following = chain[i + 1];
    if (!following) {
      await tx.insert({
        caseId: row.caseId,
        date: nextDate,
        prevDate: row.date,
        court: row.court,
        caseNo: row.caseNo,
        party: row.party,
        section: row.section || '',
        stage: row.stage,
        nextDate: '',
        auto: true,
        position: await tx.nextPosition(nextDate),
      });
      return;
    }
    if (following.date === nextDate) return;
    const after = chain[i + 2];
    if (after && nextDate >= after.date) {
      throw new DiaryError(409, `This case already has a later entry on ${after.date}. The next date must be before it.`, {
        code: 'order',
        fields: { nextDate: 'Must be before the case’s later entry.' },
        details: { date: after.date },
      });
    }
    await tx.patch(following.id, { date: nextDate, position: await tx.nextPosition(nextDate) });
  }

  return {
    stages,

    async setStages(list) {
      const next = orderStages(list);
      await store.setMeta({ ...(await store.getMeta()), stages: next });
      return next;
    },

    day: (date) => store.day(date),
    range: (from, to, detail) => store.range(from, to, detail),
    pending: (today) => store.pending(today),
    overview: (today) => store.overview(today),
    courts: () => store.courts(),
    search: (q, today) => store.search(clean(q).slice(0, 120), today),
    history: (caseId) => store.caseRows(caseId),
    get: (id) => store.get(id),

    /** Write a case on a date's page (and, when a next date is given, on that page too). */
    async create(input = {}) {
      const errors = {};
      const row = { date: readDate(input, 'date', errors) };
      if (!row.date) errors.date = 'Date is required.';
      for (const k of TEXT) row[k] = readText(input, k, errors);
      row.prevDate = readDate(input, 'prevDate', errors);
      const nextDate = readDate(input, 'nextDate', errors);
      check(errors);
      row.stage = validStage(input.stage || 'Appearance', await stages());

      if (row.prevDate && row.prevDate >= row.date) errors.prevDate = 'Previous Date must be before this page’s date.';
      if (nextDate && nextDate <= row.date) errors.nextDate = 'Next Date must be after this page’s date.';
      if (nextDate && row.stage === RESOLVED) errors.nextDate = 'A resolved case has no next date.';
      check(errors);

      const caseId = clean(input.caseId);
      return store.transaction(async (tx) => {
        if (caseId) {
          // Another date for a case that is already in the diary.
          const chain = await tx.chain(caseId);
          if (!chain.length) throw new DiaryError(404, 'That case is no longer in the diary.', { code: 'missing' });
          if (chain.some((r) => r.date === row.date)) throw new DiaryError(409, 'This case is already on this date’s page.', { code: 'exists' });
          const last = chain[chain.length - 1];
          const before = [...chain].reverse().find((r) => r.date < row.date);
          const after = chain.find((r) => r.date > row.date);
          if (last.stage === RESOLVED && row.date > last.date) {
            throw new DiaryError(409, `This case was resolved on ${last.date}.`, { code: 'resolved', details: { date: last.date } });
          }
          if (row.stage === RESOLVED && after) {
            throw new DiaryError(409, `This case has a later entry on ${after.date}, so it cannot be resolved here.`, { code: 'order', details: { date: after.date } });
          }
          if (nextDate && after && nextDate >= after.date && nextDate !== after.date) {
            throw new DiaryError(409, `This case already has an entry on ${after.date}.`, { code: 'order', details: { date: after.date } });
          }
          const source = before || chain[0];
          for (const k of TEXT) if (!row[k]) row[k] = source[k] || '';
          const created = await tx.insert({ ...row, caseId, nextDate: '', auto: false, position: await tx.nextPosition(row.date) });
          if (nextDate) await setNext(tx, created, nextDate);
          await relink(tx, caseId);
          return { entry: await tx.get(created.id), dates: [row.date, nextDate].filter(Boolean) };
        }

        if (!row.party && !row.caseNo) {
          throw new DiaryError(422, 'Enter a party name or a case number.', { code: 'invalid', fields: { party: 'Enter a party name or a case number.' } });
        }
        if (row.caseNo && !input.allowDuplicate) {
          const dup = await tx.findRunning(normaliseCaseNo(row.caseNo));
          if (dup) {
            throw new DiaryError(409, 'This case number is already in the diary.', {
              code: 'duplicate',
              details: { caseId: dup.caseId, court: dup.court, caseNo: dup.caseNo, party: dup.party, date: dup.date, stage: dup.stage },
            });
          }
        }
        const created = await tx.insert({ ...row, caseId: '', nextDate: '', auto: false, position: await tx.nextPosition(row.date) });
        if (nextDate) await setNext(tx, created, nextDate);
        await relink(tx, created.caseId);
        return { entry: await tx.get(created.id), dates: [row.date, nextDate].filter(Boolean) };
      });
    },

    /** Change any column of an entry. `force` confirms removing later entries of the case. */
    async update(id, input = {}, { today } = {}) {
      const list = has(input, 'stage') ? await stages() : [];
      return store.transaction(async (tx) => {
        const row = await tx.get(id);
        if (!row) throw new DiaryError(404, 'This entry is no longer in the diary.', { code: 'missing' });
        const chain = await tx.chain(row.caseId);
        const i = chain.findIndex((r) => r.id === id);
        const prev = chain[i - 1];
        const later = chain.slice(i + 1);
        const touched = new Set(chain.map((r) => r.date));
        const errors = {};
        const patch = {};

        for (const k of TEXT) if (has(input, k)) patch[k] = readText(input, k, errors);
        const date = has(input, 'date') ? readDate(input, 'date', errors) : row.date;
        if (!date) errors.date = 'Date is required.';
        const prevDate = has(input, 'prevDate') ? readDate(input, 'prevDate', errors) : null;
        const nextDate = has(input, 'nextDate') ? readDate(input, 'nextDate', errors) : null;
        check(errors);

        if (!(patch.party ?? row.party) && !(patch.caseNo ?? row.caseNo)) errors.party = 'Enter a party name or a case number.';
        const stage = has(input, 'stage') ? validStage(input.stage, list, row.stage) : row.stage;
        check(errors);

        // ── Moving the entry itself to another page ──
        if (date !== row.date) {
          if (prev && date <= prev.date) errors.date = `Must be after the case’s previous date (${prev.date}).`;
          if (later[0] && date >= later[0].date) errors.date = `Must be before the case’s next date (${later[0].date}).`;
          check(errors);
          patch.date = date;
          patch.position = await tx.nextPosition(date);
        }

        // ── Previous Date: typed by hand only on a case's first entry ──
        if (prevDate !== null && prevDate !== row.prevDate) {
          if (prev) errors.prevDate = 'Filled in from the case’s earlier page.';
          else if (prevDate && prevDate >= date) errors.prevDate = 'Previous Date must be before this page’s date.';
          check(errors);
          patch.prevDate = prevDate;
        }

        // ── Stage ──
        if (stage !== row.stage) patch.stage = stage;
        const resolving = stage === RESOLVED && row.stage !== RESOLVED;
        if (stage === RESOLVED && nextDate) {
          throw new DiaryError(422, 'A resolved case has no next date.', { code: 'invalid', fields: { nextDate: 'A resolved case has no next date.' } });
        }

        // ── Next Date ──
        const clearing = resolving || nextDate === '';
        if (clearing && later.length) {
          const harmless = later.length === 1 && (later[0].auto || !today || later[0].date > today);
          if (!harmless && !input.force) {
            throw needsConfirm(later, resolving
              ? 'Marking this case resolved will remove its later dates from the diary.'
              : 'Clearing the next date will remove this case’s later dates from the diary.');
          }
          await tx.remove(later.map((r) => r.id));
        }
        if (nextDate && nextDate <= date) {
          throw new DiaryError(422, 'Next Date must be after this page’s date.', { code: 'invalid', fields: { nextDate: 'Must be after this page’s date.' } });
        }

        patch.auto = false; // the advocate has now worked on this entry
        const updated = await tx.patch(id, patch);

        // Corrections to court / case no / party / section carry forward to later pages that still show the old text.
        const remaining = clearing ? [] : later;
        for (const r of remaining) {
          const carry = {};
          for (const k of TEXT) if (has(patch, k) && patch[k] !== (row[k] || '') && (r[k] || '') === (row[k] || '')) carry[k] = patch[k];
          if (Object.keys(carry).length) await tx.patch(r.id, carry);
        }
        // A changed stage carries to the next page only while that page is still untouched.
        if (patch.stage && remaining.length === 1 && remaining[0].auto && remaining[0].stage === row.stage) {
          await tx.patch(remaining[0].id, { stage: patch.stage });
        }

        if (nextDate) await setNext(tx, updated, nextDate);
        await relink(tx, row.caseId);
        for (const r of await tx.chain(row.caseId)) touched.add(r.date);
        return { entry: await tx.get(id), dates: [...touched].sort() };
      });
    },

    /** Remove one entry (the case's other dates close up around it), or the whole case. */
    async remove(id, scope = 'entry') {
      return store.transaction(async (tx) => {
        const row = await tx.get(id);
        if (!row) throw new DiaryError(404, 'This entry is no longer in the diary.', { code: 'missing' });
        const chain = await tx.chain(row.caseId);
        const dates = chain.map((r) => r.date);
        if (scope === 'case') await tx.remove(chain.map((r) => r.id));
        else {
          await tx.remove([id]);
          await relink(tx, row.caseId);
        }
        return { removed: scope === 'case' ? chain.length : 1, dates };
      });
    },
  };
}
