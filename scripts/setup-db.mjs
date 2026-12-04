// One-time production setup: creates the Postgres tables and imports the bundled seed content
// (verified judgements, gallery, settings), uploading seed files to Vercel Blob.
//
//   vercel env pull .env.production.local
//   npm run db:setup:prod
//
// Safe to re-run: a collection that already has rows is left untouched, so admin edits are
// never overwritten.

import fs from 'node:fs';
import path from 'node:path';
import { config } from '../server/config.js';

if (!config.databaseUrl) throw new Error('DATABASE_URL is not set (connect Neon to the Vercel project, then `vercel env pull`).');
if (!config.blobToken) throw new Error('BLOB_READ_WRITE_TOKEN is not set (create a Blob store in the Vercel project, then `vercel env pull`).');

const { init, collection, settings, db } = await import('../server/store/pg.js');
const { putFile } = await import('../server/filestore.js');

const SEED = path.join(config.seedDir, 'data');
const FILE_FIELDS = ['document', 'image', 'thumb', 'photo', 'thumbnail'];
const TYPES = { pdf: 'application/pdf', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };

await init();
console.log('tables ready');

async function uploadSeedFile(ref) {
  const [, folder, name] = ref.match(/^\/files\/([a-z]+)\/(.+)$/) || [];
  const src = folder && path.join(config.seedDir, 'uploads', folder, name);
  if (!src || !fs.existsSync(src)) throw new Error(`seed file missing for ${ref}`);
  return putFile(folder, name, fs.readFileSync(src), TYPES[name.split('.').pop()] || 'application/octet-stream');
}

for (const name of ['judgements', 'gallery', 'media', 'testimonials', 'enquiries']) {
  const col = collection(name);
  const existing = await col.all();
  if (existing.length) {
    console.log(`${name}: ${existing.length} rows already present — skipped`);
    continue;
  }
  const file = path.join(SEED, `${name}.json`);
  const rows = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
  for (const row of rows) {
    for (const f of FILE_FIELDS) if (typeof row[f] === 'string' && row[f].startsWith('/files/')) row[f] = await uploadSeedFile(row[f]);
    await col.insert(row);
  }
  console.log(`${name}: imported ${rows.length}`);
}

const current = await settings.get();
if (Object.keys(current).length) console.log('settings: already present — skipped');
else {
  await settings.set(JSON.parse(fs.readFileSync(path.join(SEED, 'settings.json'), 'utf8')));
  console.log('settings: imported');
}

await db().end();
console.log('done');
