// The case diary: rules (model.js) over whichever store this server is configured for.
import { config } from '../config.js';
import { createDiary } from './model.js';

const { store } = config.databaseUrl ? await import('./store-pg.js') : await import('./store-json.js');

export const initDiary = () => store.init();
export const diary = createDiary(store);
