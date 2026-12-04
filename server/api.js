import express from 'express';
import path from 'node:path';
import { collection, settings } from './store.js';
import { removeFile as removeUpload, sendFile, UPLOADS_DIR } from './filestore.js';
import { judgementSchema, mediaSchema, testimonialSchema, gallerySchema, enquirySchema, settingsSchema } from './schemas.js';
import { requireAdmin, requireOwner, mountAuth, currentAdmin } from './auth.js';
import { mountUploads } from './uploads.js';
import { publicSite } from './content.js';
import { rateLimit } from './security.js';
import { notifyEnquiry } from './mailer.js';
import { diaryRouter } from './diary/routes.js';

export const api = express.Router();
api.use(express.json({ limit: '200kb' }));
api.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// ── Public ────────────────────────────────────────────────────────────
api.get('/site', async (req, res) => res.json(await publicSite()));

const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 6, message: 'Too many enquiries from this connection. Please try again later.' });

api.post('/contact', contactLimiter, async (req, res) => {
  // Honeypot: real visitors never fill this hidden field.
  if (req.body?.website) return res.json({ ok: true });
  const { data, errors } = enquirySchema(req.body);
  if (errors) return res.status(422).json({ error: 'Please correct the highlighted fields.', fields: errors });
  const row = await collection('enquiries').insert({ ...data, read: false });
  // Sent before replying: on Vercel the function can be paused as soon as the response is out.
  // The enquiry is already saved, so a failed e-mail is only logged.
  await notifyEnquiry(row).catch((e) => console.error('[mail] failed:', e.message));
  res.json({ ok: true });
});

// ── Admin ─────────────────────────────────────────────────────────────
const admin = express.Router();
mountAuth(admin);
admin.use(requireAdmin);
admin.use('/diary', requireOwner, diaryRouter);
mountUploads(admin);

admin.get('/stats', async (req, res) => {
  const count = async (n) => (await collection(n).all()).length;
  const enquiries = await collection('enquiries').all();
  res.json({
    judgements: await count('judgements'),
    media: await count('media'),
    testimonials: await count('testimonials'),
    gallery: await count('gallery'),
    enquiries: enquiries.length,
    unread: enquiries.filter((e) => !e.read).length,
    recentEnquiries: enquiries.slice(-5).reverse(),
  });
});

function crud(name, schema, { files = [], unique } = {}) {
  const col = collection(name);
  const r = express.Router();

  const conflict = async (data, id) => unique && (await col.find((x) => x[unique] === data[unique] && x.id !== id));

  r.get('/', async (req, res) => res.json(await col.all()));
  r.post('/', async (req, res) => {
    const { data, errors } = schema(req.body);
    if (errors) return res.status(422).json({ error: 'Please correct the highlighted fields.', fields: errors });
    if (await conflict(data)) return res.status(409).json({ error: `Another entry already uses this ${unique}.`, fields: { [unique]: 'Already in use.' } });
    res.status(201).json(await col.insert(data));
  });
  r.put('/:id', async (req, res) => {
    const existing = await col.get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Not found.' });
    const { data, errors } = schema({ ...existing, ...req.body });
    if (errors) return res.status(422).json({ error: 'Please correct the highlighted fields.', fields: errors });
    if (await conflict(data, existing.id)) return res.status(409).json({ error: `Another entry already uses this ${unique}.`, fields: { [unique]: 'Already in use.' } });
    const updated = await col.update(existing.id, data);
    // Remove files that were replaced.
    for (const f of files) if (existing[f] && existing[f] !== updated[f]) await removeUpload(existing[f]);
    res.json(updated);
  });
  r.delete('/:id', async (req, res) => {
    const removed = await col.remove(req.params.id);
    if (!removed) return res.status(404).json({ error: 'Not found.' });
    for (const f of files) await removeUpload(removed[f]);
    res.json({ ok: true });
  });
  return r;
}

admin.use('/judgements', crud('judgements', judgementSchema, { files: ['document'], unique: 'slug' }));
admin.use('/media', crud('media', mediaSchema, { files: ['thumbnail'] }));
admin.use('/testimonials', crud('testimonials', testimonialSchema, { files: ['photo'] }));
admin.use('/gallery', crud('gallery', gallerySchema, { files: ['image', 'thumb'] }));

admin.get('/settings', async (req, res) => res.json(await settings.get()));
admin.put('/settings', async (req, res) => {
  const { data, errors } = settingsSchema(req.body);
  if (errors) return res.status(422).json({ error: 'Please correct the highlighted fields.', fields: errors });
  const { contentVersion } = await settings.get(); // release bookkeeping, never edited in the form
  res.json(await settings.set({ ...data, contentVersion }));
});

admin.get('/enquiries', async (req, res) => res.json((await collection('enquiries').all()).slice().reverse()));
admin.patch('/enquiries/:id', async (req, res) => {
  const row = await collection('enquiries').update(req.params.id, { read: !!req.body?.read });
  if (!row) return res.status(404).json({ error: 'Not found.' });
  res.json(row);
});
admin.delete('/enquiries/:id', async (req, res) => {
  const row = await collection('enquiries').remove(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found.' });
  res.json({ ok: true });
});

api.use('/admin', admin);
api.use((req, res) => res.status(404).json({ error: 'Not found.' }));
// eslint-disable-next-line no-unused-vars
api.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') return res.status(400).json({ error: 'Invalid request.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong.' });
});

// ── Files ─────────────────────────────────────────────────────────────
// Judgement PDFs are served through a route so unpublished / private documents are not
// reachable by URL, and so `?download=1` can force a download.
export const files = express.Router();

files.get('/judgements/:file', async (req, res, next) => {
  const file = path.basename(req.params.file);
  // Match the stored reference (local "/files/judgements/x.pdf" or a Blob URL ending in "/x.pdf").
  const j = await collection('judgements').find((x) => x.document && path.posix.basename(new URL(x.document, 'http://x').pathname) === file);
  const isAdmin = !!currentAdmin(req);
  if (!j || (!isAdmin && (!j.published || !j.documentPublic))) return next();
  res.setHeader('Cache-Control', isAdmin ? 'private, no-store' : 'public, max-age=3600, s-maxage=86400');
  res.setHeader('Content-Disposition', `${req.query.download ? 'attachment' : 'inline'}; filename="${j.slug}.pdf"`);
  await sendFile(res, j.document, next);
});

files.use('/judgements', (req, res) => res.status(404).type('text/plain').send('Not found'));
files.use(express.static(UPLOADS_DIR, { maxAge: '30d', dotfiles: 'deny', index: false, fallthrough: true }));
files.use((req, res) => res.status(404).type('text/plain').send('Not found'));
