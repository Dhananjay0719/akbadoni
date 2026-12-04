// Content store facade. Chooses the driver from configuration:
//   DATABASE_URL set → Postgres (Neon, production)    otherwise → JSON files (local development)
// Both drivers expose the same async interface.

import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import { migrateContent } from './migrations.js';
import { initDiary } from './diary/index.js';

const driver = config.databaseUrl ? await import('./store/pg.js') : await import('./store/json.js');

export const { collection, settings, rateHit } = driver;
export const storeKind = config.databaseUrl ? 'postgres' : 'json';

let ready;
/** Initialise once per process (creates tables / seeds local files, then adds new settings fields). */
export function initStore() {
  ready ??= (async () => {
    await driver.init();
    await initDiary();
    await migrateSettings();
  })().catch((e) => {
    ready = undefined; // try again on the next request instead of staying broken
    throw e;
  });
  return ready;
}

/**
 * Add settings fields introduced after the content was first created. Only missing keys are
 * added — values already saved (including admin edits) are never changed.
 */
async function migrateSettings() {
  const seedFile = path.join(config.seedDir, 'data', 'settings.json');
  if (!fs.existsSync(seedFile)) return;
  const current = await settings.get();
  if (!current || !Object.keys(current).length) return; // nothing imported yet (see scripts/setup-db.mjs)
  const seed = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
  // The version belongs to the stored content, not to the seed: never copy it across.
  const added = Object.keys(seed).filter((k) => k !== 'contentVersion' && !(k in current));
  const next = { ...current };
  for (const k of added) next[k] = seed[k];
  const migrated = migrateContent(next);
  if (!added.length && !migrated) return;
  await settings.set(migrated || next);
  if (added.length) console.log(`[store] settings: added new field(s) ${added.join(', ')}`);
  if (migrated) console.log(`[store] settings: content updated to version ${migrated.contentVersion}`);
}
