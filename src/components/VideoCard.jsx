import { useState } from 'react';
import { youTubeEmbedUrl, youTubeThumbnail, youTubeWatchUrl } from '../../shared/youtube.js';
import { External, Play } from './Icons';
import { Chip } from './ui';
import { useLang } from '../lib/i18n';
import { formatDate } from '../lib/format';

/**
 * Click-to-load YouTube player: only a thumbnail is loaded until the visitor presses play,
 * so pages with many videos stay fast. The iframe always uses youtube-nocookie.com and a
 * validated video ID — never a raw URL.
 */
export function LiteYouTube({ id, start = 0, title, thumbnail }) {
  const { c } = useLang();
  const [active, setActive] = useState(false);
  const embed = youTubeEmbedUrl(id, start);
  if (!embed) return null;
  return (
    <div className="relative aspect-video overflow-hidden bg-ink-950">
      {active ? (
        <iframe
          src={embed}
          title={title}
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setActive(true)} className="group absolute inset-0 h-full w-full" aria-label={c.media.play(title)}>
          <img src={thumbnail || youTubeThumbnail(id)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover opacity-90 transition duration-1000 ease-court group-hover:scale-[1.04] group-hover:opacity-100" />
          <span className="absolute inset-0 bg-gradient-to-t from-ink-950/75 via-ink-950/10 to-transparent" aria-hidden="true" />
          <span className="foil-fill absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-ink-950 shadow-lift transition-transform duration-700 ease-court group-hover:scale-110">
            <Play className="ml-1 h-6 w-6" />
          </span>
        </button>
      )}
    </div>
  );
}

export default function VideoCard({ m, large = false }) {
  const { c, lang } = useLang();
  return (
    <article className="flex h-full flex-col border border-gold-500/20 bg-ink-800/70">
      <LiteYouTube id={m.videoId} start={m.start} title={m.title} thumbnail={m.thumbnail} />
      <div className="flex flex-1 flex-col p-7">
        <div className="flex flex-wrap items-center gap-3 text-[0.86rem] text-ivory-100/60">
          {m.category && <Chip tone="dark">{m.categoryLabel}</Chip>}
          {m.date && <time dateTime={m.date}>{formatDate(m.date, false, lang)}</time>}
        </div>
        <h3 className={`mt-4 text-ivory-50 ${large ? 'text-[2.2rem]' : 'text-[1.55rem]'}`}>{m.title}</h3>
        {m.description && <p className="mt-3 line-clamp-4 font-text text-[1.04rem] leading-relaxed text-ivory-100/70">{m.description}</p>}
        <a href={youTubeWatchUrl(m.videoId)} target="_blank" rel="noopener noreferrer" className="link-arrow mt-auto pt-6 text-gold-300 hover:text-gold-200">
          {c.media.watch} <External />
          <span className="sr-only">({c.common.newTab})</span>
        </a>
      </div>
    </article>
  );
}
