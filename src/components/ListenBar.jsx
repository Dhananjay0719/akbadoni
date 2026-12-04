import { useEffect } from 'react';
import { useLang } from '../lib/i18n';
import { useListen } from '../lib/listen';
import { Close, Pause, Play, SkipNext, SkipPrev, Speaker, Stop } from './Icons';

const RATES = [0.8, 1, 1.2, 1.5];

export function ListenButton({ className = '', withLabel = false }) {
  const { c } = useLang();
  const l = useListen();
  if (!l?.supported) return null;
  const on = l.status !== 'idle';
  return (
    <button type="button" className={`listen-btn ${on ? 'is-on' : ''} ${className}`} onClick={() => (on ? l.stop() : l.start())} aria-pressed={on} aria-label={on ? c.listen.stop : c.listen.start} title={on ? c.listen.stop : c.listen.start}>
      {on ? <span className="listen-wave" aria-hidden="true"><i /><i /><i /><i /></span> : <Speaker className="h-[1.15rem] w-[1.15rem]" />}
      {withLabel && <span>{c.listen.button}</span>}
    </button>
  );
}

/** Floating player shown while a page is being read aloud. */
export default function ListenBar() {
  const { c } = useLang();
  const l = useListen();
  useEffect(() => {
    if (!l?.message) return undefined;
    const id = setTimeout(l.dismiss, 5000);
    return () => clearTimeout(id);
  }, [l?.message, l?.dismiss]);
  if (!l) return null;
  if (l.message && l.status === 'idle') {
    return (
      <div className="listen-bar" role="status" data-noread="">
        <p className="px-2 py-1 text-[0.86rem]">{l.message}</p>
        <button type="button" onClick={l.dismiss} aria-label={c.common.close}><Close className="h-4 w-4" /></button>
      </div>
    );
  }
  if (l.status === 'idle') return null;
  const playing = l.status === 'playing';
  return (
    <div className="listen-bar" role="region" aria-label={c.listen.title} data-noread="">
      <span className={`listen-wave ${playing ? '' : 'is-paused'}`} aria-hidden="true"><i /><i /><i /><i /></span>
      <span className="listen-count">{c.listen.progress(l.index + 1, l.total)}</span>
      <button type="button" onClick={() => l.step(-1)} aria-label={c.listen.prev} title={c.listen.prev}><SkipPrev className="h-5 w-5" /></button>
      <button type="button" className="listen-main" onClick={playing ? l.pause : l.resume} aria-label={playing ? c.listen.pause : c.listen.resume} title={playing ? c.listen.pause : c.listen.resume}>
        {playing ? <Pause className="h-5 w-5" strokeWidth={2.4} /> : <Play className="h-5 w-5" />}
      </button>
      <button type="button" onClick={() => l.step(1)} aria-label={c.listen.next} title={c.listen.next}><SkipNext className="h-5 w-5" /></button>
      <button type="button" className="listen-rate" onClick={() => l.setRate(RATES[(RATES.indexOf(l.rate) + 1) % RATES.length])} aria-label={`${c.listen.speed}: ${l.rate}×`} title={c.listen.speed}>{l.rate}×</button>
      <button type="button" onClick={() => l.stop()} aria-label={c.listen.stop} title={c.listen.stop}><Stop className="h-5 w-5" /></button>
      <span className="listen-progress" style={{ transform: `scaleX(${l.total ? (l.index + 1) / l.total : 0})` }} aria-hidden="true" />
    </div>
  );
}
