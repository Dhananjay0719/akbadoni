// Single-administrator authentication. The administrator signs in with his e-mail address
// (ADMIN_EMAIL); only that account can open the case diary.
// - Password verified against an scrypt hash from ADMIN_PASSWORD_HASH (`npm run set-password`).
// - Session = HMAC-signed, expiring token in an HttpOnly, SameSite=Strict cookie. The signing
//   key is bound to the current password, so changing the password signs every device out.
// - State-changing admin requests additionally require a custom header and a same-origin
//   Origin, which blocks cross-site request forgery.

import crypto from 'node:crypto';
import { config } from './config.js';
import { rateLimit } from './security.js';

const COOKIE = 'akb_admin';
const TTL_MS = 12 * 60 * 60 * 1000;
const TTL_REMEMBER_MS = 30 * 24 * 60 * 60 * 1000; // "Keep me signed in on this device"

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const N = 16384, r = 8, p = 1;
  const hash = crypto.scryptSync(password, salt, 64, { N, r, p });
  return `scrypt$${N}$${r}$${p}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

function verifyPassword(password, stored) {
  if (stored) {
    const [alg, N, r, p, salt, hash] = stored.split('$');
    if (alg !== 'scrypt' || !hash) return false;
    const expected = Buffer.from(hash, 'base64');
    const actual = crypto.scryptSync(password, Buffer.from(salt, 'base64'), expected.length, {
      N: Number(N), r: Number(r), p: Number(p),
    });
    return crypto.timingSafeEqual(actual, expected);
  }
  if (config.admin.devPassword) {
    const a = crypto.createHash('sha256').update(password).digest();
    const b = crypto.createHash('sha256').update(config.admin.devPassword).digest();
    return crypto.timingSafeEqual(a, b);
  }
  return false;
}

const sessionKey = () =>
  crypto.createHmac('sha256', config.sessionSecret).update(`session\n${config.admin.passwordHash || config.admin.devPassword}`).digest();
const sign = (payload) => crypto.createHmac('sha256', sessionKey()).update(payload).digest('base64url');

export function createToken(username, ttl) {
  const payload = Buffer.from(JSON.stringify({ u: username, exp: Date.now() + ttl })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

function readToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

function getCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

function cookieOptions(req) {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.isProd || req.secure,
    path: '/',
  };
}

/** The signed-in administrator, or null. Sessions issued to any other account are not accepted. */
export function currentAdmin(req) {
  const data = readToken(getCookie(req, COOKIE));
  return data && data.u === config.admin.email ? data.u : null;
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // same-origin fetch from older browsers may omit it; header check still applies
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

export function requireAdmin(req, res, next) {
  const user = currentAdmin(req);
  if (!user) return res.status(401).json({ error: 'Not signed in.' });
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    if (req.headers['x-requested-with'] !== 'fetch' || !sameOrigin(req)) {
      return res.status(403).json({ error: 'Request blocked.' });
    }
  }
  req.admin = user;
  next();
}

/** Second check on the case diary: the session must belong to the owner's e-mail. Use after requireAdmin. */
export function requireOwner(req, res, next) {
  if (req.admin !== config.admin.email) return res.status(403).json({ error: 'The case diary is private.' });
  next();
}

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 8, message: 'Too many sign-in attempts. Please wait 15 minutes.' });

export function mountAuth(router) {
  router.get('/session', (req, res) => {
    const user = currentAdmin(req);
    res.json({ authenticated: !!user, username: user, configured: !!(config.admin.passwordHash || config.admin.devPassword) });
  });

  router.post('/login', loginLimiter, (req, res) => {
    if (req.headers['x-requested-with'] !== 'fetch' || !sameOrigin(req)) return res.status(403).json({ error: 'Request blocked.' });
    if (!config.admin.passwordHash && !config.admin.devPassword) {
      return res.status(503).json({ error: 'Admin access is not configured on this server.' });
    }
    const { email, password, remember } = req.body || {};
    const given = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const userOk = crypto.timingSafeEqual(
      crypto.createHash('sha256').update(given).digest(),
      crypto.createHash('sha256').update(config.admin.email).digest(),
    );
    const passOk = typeof password === 'string' && password.length <= 256 && verifyPassword(password, config.admin.passwordHash);
    if (!userOk || !passOk) return res.status(401).json({ error: 'Incorrect e-mail or password.' });
    const ttl = remember === true ? TTL_REMEMBER_MS : TTL_MS;
    res.cookie(COOKIE, createToken(config.admin.email, ttl), { ...cookieOptions(req), maxAge: ttl });
    res.json({ ok: true, username: config.admin.email });
  });

  router.post('/logout', (req, res) => {
    res.clearCookie(COOKIE, cookieOptions(req));
    res.json({ ok: true });
  });
}
