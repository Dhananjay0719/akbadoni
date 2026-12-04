import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Minimal .env loader (no dependency). Real environment variables always win.
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    const v = m[2].replace(/^(['"])(.*)\1$/, '$2');
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
}

const env = process.env;
const isProd = env.NODE_ENV === 'production';
const bool = (v, d = false) => (v === undefined || v === '' ? d : /^(1|true|yes|on)$/i.test(v));

const siteUrl = (env.SITE_URL || '').trim().replace(/\/+$/, '');
const onVercel = !!env.VERCEL;

export const config = {
  isProd,
  port: Number(env.PORT) || 3001,
  host: env.HOST || '0.0.0.0',
  siteUrl, // e.g. https://www.example.com — canonical URLs, sitemap, Open Graph
  allowIndexing: bool(env.ALLOW_INDEXING, true),
  onVercel,
  forceHttps: bool(env.FORCE_HTTPS, false),
  trustProxy: onVercel || bool(env.TRUST_PROXY, false),
  databaseUrl: env.DATABASE_URL || env.POSTGRES_URL || '',
  blobToken: env.BLOB_READ_WRITE_TOKEN || '',
  storageDir: path.resolve(ROOT, env.STORAGE_DIR || 'storage'),
  distDir: path.join(ROOT, 'dist'),
  seedDir: path.join(ROOT, 'seed'),
  admin: {
    // The one administrator: the advocate himself, who signs in with this e-mail address.
    email: (env.ADMIN_EMAIL || 'akbadoni1971@gmail.com').trim().toLowerCase(),
    passwordHash: env.ADMIN_PASSWORD_HASH || '',
    // Plain-text password is accepted only outside production, for local development.
    devPassword: isProd ? '' : env.ADMIN_PASSWORD || '',
  },
  sessionSecret: env.SESSION_SECRET || '',
  googleVerification: env.GOOGLE_SITE_VERIFICATION || '',
  mail: {
    resendKey: env.RESEND_API_KEY || '',
    from: env.ENQUIRY_FROM || '',
    to: env.ENQUIRY_TO || '',
  },
};

if (!config.sessionSecret) config.sessionSecret = crypto.randomBytes(32).toString('hex');

export function warnConfig() {
  if (isProd && !env.SESSION_SECRET) console.warn('[config] SESSION_SECRET is not set — admin sessions will reset on every restart.');
  if (isProd && !siteUrl) console.warn('[config] SITE_URL is not set — canonical URLs will fall back to the request host.');
  if (onVercel && !config.databaseUrl) console.warn('[config] DATABASE_URL is not set — connect Neon in the Vercel project (Storage tab).');
  if (onVercel && !config.blobToken) console.warn('[config] BLOB_READ_WRITE_TOKEN is not set — create a Blob store in the Vercel project (Storage tab).');
  if (!config.admin.passwordHash && !config.admin.devPassword) {
    console.warn('[config] No admin password configured — the admin portal is disabled. Run `npm run set-password` (live site) or set ADMIN_PASSWORD in .env (local).');
  }
}
