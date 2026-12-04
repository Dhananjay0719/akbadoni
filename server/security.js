import { config } from './config.js';
import { rateHit } from './store.js';

let counter = 0;
/**
 * Fixed-window rate limiter. Counters live in the content store (Postgres in production),
 * so limits hold across serverless instances.
 */
export function rateLimit({ windowMs, max, message }) {
  const scope = `rl${(counter += 1)}`;
  return async (req, res, next) => {
    try {
      const { limited, retryAfter } = await rateHit(`${scope}:${req.ip || 'unknown'}`, max, windowMs);
      if (limited) {
        res.setHeader('Retry-After', retryAfter);
        return res.status(429).json({ error: message || 'Too many requests. Please try again later.' });
      }
    } catch (e) {
      console.error('[rate-limit]', e.message);
    }
    next();
  };
}

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: https://i.ytimg.com https://*.public.blob.vercel-storage.com",
  "frame-src 'self' https://www.youtube-nocookie.com",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

export function securityHeaders(req, res, next) {
  if (config.forceHttps && !req.secure) {
    return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
  }
  res.setHeader('Content-Security-Policy', config.isProd ? CSP : CSP.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'").replace("connect-src 'self'", "connect-src 'self' ws:"));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (req.secure || config.forceHttps) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  if (!config.allowIndexing) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.removeHeader('X-Powered-By');
  next();
}
