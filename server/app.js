// Builds the Express app. Used by server/index.js (local / any Node host) and by
// api/index.js (Vercel serverless function).

import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import compression from 'compression';
import { config, ROOT, warnConfig } from './config.js';
import { initStore, collection } from './store.js';
import { judgementFilePath } from './filestore.js';
import { securityHeaders } from './security.js';
import { api, files } from './api.js';
import { renderPage, sitemap, robots } from './seo.js';

warnConfig();

// The built page template. `npm run build` moves dist/index.html here, so that on Vercel the
// CDN never serves the bare template and every page gets its SEO tags from renderPage().
const TEMPLATE = [path.join(ROOT, 'server', 'template.html'), path.join(config.distDir, 'index.html')].find((f) => fs.existsSync(f));
const template = TEMPLATE ? fs.readFileSync(TEMPLATE, 'utf8') : null;

export const app = express();
app.disable('x-powered-by');
if (config.trustProxy) app.set('trust proxy', true);

if (!config.onVercel) app.use(compression()); // Vercel's edge already compresses
app.use(securityHeaders);

// One canonical host: www.<domain> → <domain> (the domain in SITE_URL).
app.use((req, res, next) => {
  if (!config.siteUrl) return next();
  const canonical = new URL(config.siteUrl).host;
  if (req.headers.host === `www.${canonical}`) return res.redirect(301, `${config.siteUrl}${req.originalUrl}`);
  next();
});

// Ensure the content store is ready (tables created / local seed copied) before any request.
app.use(async (req, res, next) => {
  try {
    await initStore();
    next();
  } catch (e) {
    console.error('[store] init failed:', e.message);
    res.status(503).type('text/plain').send('The website is temporarily unavailable.');
  }
});

app.get('/healthz', (req, res) => res.type('text/plain').send('ok'));
app.get('/robots.txt', (req, res) => res.type('text/plain').send(robots(req)));
app.get('/sitemap.xml', async (req, res) => res.type('application/xml').send(await sitemap(req)));

// Old links (/judgements/judgementN.pdf) → corrected document for the same file.
app.get(/^\/judgements\/(judgement\d+\.pdf)$/, async (req, res, next) => {
  const j = await collection('judgements').find((x) => x.legacyFile === req.params[0]);
  if (!j || !j.published || !j.documentPublic || !j.document) return next();
  res.redirect(301, judgementFilePath(j.document));
});

app.use('/api', api);
app.use('/files', files);

if (!config.onVercel && fs.existsSync(config.distDir)) {
  app.use('/assets', express.static(path.join(config.distDir, 'assets'), { immutable: true, maxAge: '1y', index: false, fallthrough: false }));
  app.use(express.static(config.distDir, { index: false, maxAge: '7d' }));
}

if (template) {
  app.get(/.*/, async (req, res) => {
    if (path.extname(req.path)) return res.status(404).type('text/plain').send('Not found');
    const { status, html, noindex } = await renderPage(template, req);
    if (noindex) res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.status(status).setHeader('Cache-Control', 'no-cache').type('html').send(html);
  });
} else {
  app.get('/', (req, res) => res.type('text/plain').send('API server running. Start the frontend with `npm run dev`, or run `npm run build` first.'));
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).type('text/plain').send('Something went wrong.');
});

export const hasTemplate = !!template;
