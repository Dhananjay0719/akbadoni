// File uploads (admin only).
// PDFs are checked by their magic bytes (not the client-supplied type); images are fully
// decoded and re-encoded by sharp, which strips metadata (EXIF/GPS) and neutralises
// malformed or disguised files. Stored names are generated server-side.

import crypto from 'node:crypto';
import multer from 'multer';
import sharp from 'sharp';
import { config } from './config.js';
import { putFile } from './filestore.js';
import { slugify } from './schemas.js';

const MB = 1024 * 1024;
// Vercel caps request bodies at 4.5 MB; the admin resizes images in the browser before upload.
const MAX_PDF = config.onVercel ? 4 * MB : 25 * MB;
const MAX_IMAGE = config.onVercel ? 4 * MB : 15 * MB;
const pdfUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_PDF, files: 1 } }).single('file');
const imageUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_IMAGE, files: 1 } }).single('file');

const rand = () => crypto.randomBytes(4).toString('hex');

function wrap(mw) {
  return (req, res, next) =>
    mw(req, res, (err) => {
      if (err) {
        const msg = err.code === 'LIMIT_FILE_SIZE' ? `File is too large (maximum ${Math.round((req.path.includes('pdf') ? MAX_PDF : MAX_IMAGE) / MB)} MB).` : 'Upload failed.';
        return res.status(400).json({ error: msg });
      }
      next();
    });
}

export function mountUploads(router) {
  router.post('/upload/pdf', wrap(pdfUpload), async (req, res) => {
    const buf = req.file?.buffer;
    if (!buf) return res.status(400).json({ error: 'No file received.' });
    const start = buf.subarray(0, 1024).indexOf('%PDF-');
    if (start < 0) return res.status(400).json({ error: 'The file is not a valid PDF.' });
    const clean = buf.subarray(start);
    const pages = (clean.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    const base = slugify(String(req.body?.name || req.file.originalname || 'judgement').replace(/\.pdf$/i, '')) || 'judgement';
    const ref = await putFile('judgements', `${base}-${rand()}.pdf`, clean, 'application/pdf');
    res.json({ path: ref, pages, size: clean.length });
  });

  router.post('/upload/image', wrap(imageUpload), async (req, res) => {
    const kind = ['gallery', 'media', 'testimonials'].includes(req.query.kind) ? req.query.kind : 'gallery';
    const buf = req.file?.buffer;
    if (!buf) return res.status(400).json({ error: 'No file received.' });
    try {
      const img = sharp(buf, { limitInputPixels: 60_000_000 }).rotate();
      const meta = await img.metadata();
      if (!meta.width || !meta.height) throw new Error('bad image');
      const base = `${kind}-${Date.now().toString(36)}-${rand()}`;
      const square = kind === 'testimonials';
      const full = await img.clone()
        .resize({ width: square ? 400 : 1600, height: square ? 400 : undefined, fit: 'cover', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer({ resolveWithObject: true });
      const ref = await putFile(kind, `${base}.webp`, full.data, 'image/webp');
      let thumb = ref;
      if (!square) {
        const small = await img.clone().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
        thumb = await putFile(kind, `${base}-640.webp`, small, 'image/webp');
      }
      res.json({ path: ref, thumb, width: full.info.width, height: full.info.height });
    } catch {
      res.status(400).json({ error: 'The file is not a supported image (JPEG, PNG, WebP, AVIF, GIF).' });
    }
  });
}
