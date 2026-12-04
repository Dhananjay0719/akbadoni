// Shared (server + browser) YouTube URL validation.
// Only real YouTube hosts are accepted and only the 11-character video ID is kept, so
// arbitrary URLs can never reach an iframe `src`.

const HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
]);
const ID = /^[A-Za-z0-9_-]{11}$/;

function parseStart(v) {
  if (!v) return 0;
  if (/^\d+$/.test(v)) return Number(v);
  const m = String(v).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!m) return 0;
  return (Number(m[1] || 0) * 3600) + (Number(m[2] || 0) * 60) + Number(m[3] || 0);
}

/** @returns {{ id: string, start: number } | null} */
export function parseYouTubeUrl(input) {
  if (typeof input !== 'string') return null;
  const raw = input.trim();
  if (!raw || raw.length > 500) return null;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase();
  if (!HOSTS.has(host)) return null;

  let id = null;
  const parts = url.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be') {
    id = parts[0];
  } else if (url.pathname === '/watch') {
    id = url.searchParams.get('v');
  } else if (['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
    id = parts[1];
  }
  if (!id || !ID.test(id)) return null;
  const start = parseStart(url.searchParams.get('t') || url.searchParams.get('start'));
  return { id, start: Number.isFinite(start) && start > 0 ? Math.min(start, 86400) : 0 };
}

export function youTubeEmbedUrl(id, start = 0, autoplay = true) {
  if (!ID.test(id)) return null;
  const q = new URLSearchParams({ rel: '0', modestbranding: '1' });
  if (autoplay) q.set('autoplay', '1');
  if (start) q.set('start', String(start));
  return `https://www.youtube-nocookie.com/embed/${id}?${q}`;
}

export function youTubeThumbnail(id, quality = 'hqdefault') {
  if (!ID.test(id)) return null;
  return `https://i.ytimg.com/vi/${id}/${quality}.jpg`;
}

export function youTubeWatchUrl(id) {
  return ID.test(id) ? `https://www.youtube.com/watch?v=${id}` : null;
}
