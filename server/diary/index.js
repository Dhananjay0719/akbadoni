// The case diary: rules (model.js) over whichever store this server is configured for.
import { config } from '../config.js';
import { STAGES_VERSION, canonicalStage, orderStages } from '../../shared/diary.js';
import { createDiary } from './model.js';

const { store } = config.databaseUrl ? await import('./store-pg.js') : await import('./store-json.js');

/**
 * Once per change of the stage list: entries take the stage as it is now written ("Evidence" →
 * "Prosecution Evidence", misspellings corrected), and the saved list takes the new order.
 * Safe to run twice at once: every step leaves the same result.
 */
export async function updateStages(s = store) {
  const meta = await s.getMeta();
  if ((Number(meta.stagesVersion) || 1) >= STAGES_VERSION) return false;
  for (const stage of await s.stagesInUse()) {
    const to = canonicalStage(stage);
    if (to && to !== stage) await s.renameStage(stage, to);
  }
  await s.setMeta({ ...meta, stages: orderStages(meta.stages), stagesVersion: STAGES_VERSION });
  console.log('[diary] stages updated to version ' + STAGES_VERSION);
  return true;
}

export const initDiary = async () => {
  await store.init();
  await updateStages();
};
export const diary = createDiary(store);
