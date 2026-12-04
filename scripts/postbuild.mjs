// Moves the built page template out of dist/ so the CDN never serves it directly;
// the server injects per-page SEO tags into it (server/app.js → renderPage).
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const from = path.join(root, 'dist', 'index.html');
const to = path.join(root, 'server', 'template.html');
if (!fs.existsSync(from)) throw new Error('dist/index.html not found — run vite build first');
fs.renameSync(from, to);
console.log('template → server/template.html');
