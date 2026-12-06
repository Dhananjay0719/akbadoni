// Case diary storage in a JSON file — local development (no DATABASE_URL).
// Transactions work on a copy that is written (atomically) only if the whole change succeeds.

import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import * as q from './query.js';

const FILE = path.join(config.storageDir, 'data', 'diary.json');
const newId = () => crypto.randomBytes(8).toString('hex');

let state;
function load() {
  if (!state) {
    state = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { entries: [], meta: {} };
  }
  return state;
}

async function save(next) {
  await fsp.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.${process.pid}.${Date.now()}.tmp`;
  await fsp.writeFile(tmp, JSON.stringify(next, null, 2));
  await fsp.rename(tmp, FILE);
  state = next;
}

let queue = Promise.resolve();
const serial = (fn) => {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
};

function txOver(draft) {
  const rows = draft.entries;
  return {
    get: async (id) => rows.find((r) => r.id === id) || null,
    chain: async (caseId) => q.chainOf(rows, caseId),
    nextPosition: async (date) => rows.reduce((m, r) => (r.date === date ? Math.max(m, r.position) : m), 0) + 1,
    findRunning: async (caseNo) => q.runningByCaseNo(rows, caseNo),
    async insert(row) {
      const now = new Date().toISOString();
      const full = { id: newId(), prevDate: '', nextDate: '', section: '', auto: false, ...row, caseId: row.caseId || newId(), createdAt: now, updatedAt: now };
      rows.push(full);
      return full;
    },
    async patch(id, fields) {
      const i = rows.findIndex((r) => r.id === id);
      rows[i] = { ...rows[i], ...fields, updatedAt: new Date().toISOString() };
      return rows[i];
    },
    async remove(ids) {
      rows.splice(0, rows.length, ...rows.filter((r) => !ids.includes(r.id))); // in place: `rows` is what gets saved
    },
  };
}

export const store = {
  init: async () => {},
  transaction: (fn) =>
    serial(async () => {
      const draft = structuredClone(load());
      const result = await fn(txOver(draft));
      await save(draft);
      return result;
    }),
  get: async (id) => load().entries.find((r) => r.id === id) || null,
  day: async (date) => q.dayRows(load().entries, date),
  range: async (from, to, detail) => q.rangeOf(load().entries, from, to, detail),
  pending: async (today) => q.pendingOf(load().entries, today),
  overview: async (today) => q.overviewOf(load().entries, today),
  search: async (text, today) => q.searchOf(load().entries, text, today),
  caseRows: async (caseId) => q.chainOf(load().entries, caseId),
  courts: async () => q.courtsOf(load().entries),
  stagesInUse: async () => [...new Set(load().entries.map((r) => r.stage))],
  renameStage: (from, to) =>
    serial(async () => {
      const s = load();
      await save({ ...s, entries: s.entries.map((r) => (r.stage === from ? { ...r, stage: to } : r)) });
    }),
  getMeta: async () => load().meta || {},
  setMeta: (meta) =>
    serial(async () => {
      await save({ ...load(), meta });
      return meta;
    }),
};
