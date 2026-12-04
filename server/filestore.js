// Uploaded-file storage. Chooses the driver from configuration:
//   BLOB_READ_WRITE_TOKEN set → Vercel Blob (production)    otherwise → local disk (development)
// Stored references are either "/files/<folder>/<name>" (local) or an https Blob URL.

import fsp from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { config } from './config.js';

export const UPLOADS_DIR = path.join(config.storageDir, 'uploads');
const FOLDERS = ['judgements', 'gallery', 'media', 'testimonials'];
const BLOB_HOST = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;

export const isBlobUrl = (s) => typeof s === 'string' && BLOB_HOST.test(s);
export const fileKind = config.blobToken ? 'blob' : 'local';

let blob;
const blobApi = async () => (blob ??= await import('@vercel/blob'));

/** Store a file; returns the public reference to save in the record. */
export async function putFile(folder, name, body, contentType) {
  if (!FOLDERS.includes(folder) || !/^[a-z0-9][a-z0-9._-]*$/i.test(name)) throw new Error('Invalid file name');
  if (config.blobToken) {
    const { put } = await blobApi();
    const res = await put(`${folder}/${name}`, body, { access: 'public', contentType, addRandomSuffix: true, token: config.blobToken });
    return res.url;
  }
  await fsp.mkdir(path.join(UPLOADS_DIR, folder), { recursive: true });
  await fsp.writeFile(path.join(UPLOADS_DIR, folder, name), body);
  return `/files/${folder}/${name}`;
}

/** Delete a stored file. Silently ignores references that aren't ours. */
export async function removeFile(ref) {
  if (isBlobUrl(ref)) {
    if (!config.blobToken) return;
    const { del } = await blobApi();
    await del(ref, { token: config.blobToken }).catch(() => {});
    return;
  }
  if (typeof ref !== 'string' || !ref.startsWith('/files/')) return;
  const abs = path.resolve(UPLOADS_DIR, ref.slice('/files/'.length));
  if (!abs.startsWith(UPLOADS_DIR + path.sep)) return;
  await fsp.rm(abs, { force: true });
}

/** Stream a stored file to the response (used for judgement PDFs so access stays controlled). */
export async function sendFile(res, ref, next) {
  if (isBlobUrl(ref)) {
    const upstream = await fetch(ref);
    if (!upstream.ok || !upstream.body) return next();
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/octet-stream');
    const len = upstream.headers.get('content-length');
    if (len) res.setHeader('Content-Length', len);
    Readable.fromWeb(upstream.body).pipe(res);
    return;
  }
  const abs = path.resolve(UPLOADS_DIR, ref.slice('/files/'.length));
  if (!abs.startsWith(UPLOADS_DIR + path.sep)) return next();
  res.sendFile(abs, { dotfiles: 'deny' }, (err) => err && next());
}

/** Public same-origin path for a judgement document reference. */
export const judgementFilePath = (ref) => (ref ? `/files/judgements/${path.posix.basename(new URL(ref, 'http://x').pathname)}` : '');
