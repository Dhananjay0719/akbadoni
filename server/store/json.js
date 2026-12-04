// JSON-file content driver — used for local development (no DATABASE_URL).
//
// One JSON file per collection under STORAGE_DIR/data. Writes are serialised and atomic
// (write temp file → rename) so a crash never leaves a half-written file.

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import { COLLECTIONS, newId } from './common.js';

const DATA_DIR = path.join(config.storageDir, 'data');
const UPLOADS_DIR = path.join(config.storageDir, 'uploads');

/** Copy the bundled seed content into the storage directory on first run. */
export async function init() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  for (const sub of ['judgements', 'gallery', 'media', 'testimonials']) {
    fs.mkdirSync(path.join(UPLOADS_DIR, sub), { recursive: true });
  }
  const seedData = path.join(config.seedDir, 'data');
  const seeded = [];
  for (const name of [...COLLECTIONS, 'settings']) {
    const target = path.join(DATA_DIR, `${name}.json`);
    if (fs.existsSync(target)) continue;
    const src = path.join(seedData, `${name}.json`);
    fs.writeFileSync(target, fs.existsSync(src) ? fs.readFileSync(src) : name === 'settings' ? '{}' : '[]');
    seeded.push(name);
    const seedUploads = path.join(config.seedDir, 'uploads', name);
    if (fs.existsSync(seedUploads)) {
      for (const f of fs.readdirSync(seedUploads)) {
        const dest = path.join(UPLOADS_DIR, name, f);
        if (!fs.existsSync(dest)) fs.copyFileSync(path.join(seedUploads, f), dest);
      }
    }
  }
  if (seeded.length) console.log(`[store] seeded: ${seeded.join(', ')}`);
}

let queue = Promise.resolve();
const serial = (fn) => (queue = queue.then(fn, fn));

async function atomicWrite(file, data) {
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fsp.writeFile(tmp, JSON.stringify(data, null, 2));
  await fsp.rename(tmp, file);
}

const cache = new Map();

function load(name) {
  if (!cache.has(name)) {
    cache.set(name, JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${name}.json`), 'utf8')));
  }
  return cache.get(name);
}

export function collection(name) {
  if (!COLLECTIONS.includes(name)) throw new Error(`unknown collection ${name}`);
  const file = path.join(DATA_DIR, `${name}.json`);
  const save = (rows) => serial(async () => {
    cache.set(name, rows);
    await atomicWrite(file, rows);
  });

  return {
    all: async () => load(name),
    get: async (id) => load(name).find((r) => r.id === id) || null,
    find: async (fn) => load(name).find(fn) || null,
    async insert(record) {
      const now = new Date().toISOString();
      const row = { id: newId(), ...record, createdAt: now, updatedAt: now };
      await save([...load(name), row]);
      return row;
    },
    async update(id, patch) {
      const rows = load(name);
      const i = rows.findIndex((r) => r.id === id);
      if (i < 0) return null;
      const row = { ...rows[i], ...patch, id, createdAt: rows[i].createdAt, updatedAt: new Date().toISOString() };
      const next = rows.slice();
      next[i] = row;
      await save(next);
      return row;
    },
    async remove(id) {
      const rows = load(name);
      const row = rows.find((r) => r.id === id);
      if (!row) return null;
      await save(rows.filter((r) => r.id !== id));
      return row;
    },
  };
}

export const settings = {
  get: async () => load('settings'),
  async set(next) {
    await serial(async () => {
      cache.set('settings', next);
      await atomicWrite(path.join(DATA_DIR, 'settings.json'), next);
    });
    return next;
  },
};

// In-memory fixed-window rate limiting (single local process).
const hits = new Map();
export async function rateHit(key, max, windowMs) {
  const now = Date.now();
  let e = hits.get(key);
  if (!e || e.reset < now) {
    e = { count: 0, reset: now + windowMs };
    hits.set(key, e);
  }
  e.count += 1;
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  return { limited: e.count > max, retryAfter: Math.ceil((e.reset - now) / 1000) };
}
