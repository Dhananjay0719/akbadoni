import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight, Close, Search } from '../components/Icons';
import { gsap, reducedMotion } from '../lib/motion';
import { api } from '../admin/api';
import { useShell } from './Shell';
import { StageTag } from './StageMenu';
import { useDiary } from './store';
import { errorText, shortDate, useT } from './text';
import { RESOLVED } from '../../shared/diary.js';

export default function SearchView() {
  const { t, lang } = useT();
  const { rev } = useDiary();
  const { goDay, openHistory } = useShell();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [result, setResult] = useState(null); // { q, rows }
  const [error, setError] = useState('');
  const input = useRef(null);
  const list = useRef(null);

  useEffect(() => input.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    const term = q.trim();
    let alive = true;
    const id = setTimeout(() => {
      setParams(term ? { q: term } : {}, { replace: true });
      if (!term) {
        setResult(null);
        return;
      }
      api
        .get(`/diary/search?q=${encodeURIComponent(term)}`)
        .then((rows) => {
          if (!alive) return;
          setResult({ q: term, rows });
          setError('');
        })
        .catch((e) => alive && setError(errorText(t, lang, e)));
    }, 200);
    return () => {
      alive = false;
      clearTimeout(id);
    };
    // setParams changes identity on every navigation; it is not a reason to search again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, rev, t, lang]);

  useEffect(() => {
    if (!result?.rows.length || reducedMotion()) return undefined;
    const a = gsap.from(list.current.children, { opacity: 0, y: 14, duration: 0.45, stagger: 0.03, clearProps: 'all' });
    return () => a.revert();
  }, [result?.q, result?.rows.length]);

  return (
    <div className="d-board leather d-view">
      <article className="d-sheet ledger-paper" data-sheet="">
        <header className="d-view-head">
          <h1>{t.search.title}</h1>
          <p>{t.search.hint}</p>
        </header>
        <div className="d-search" role="search">
          <Search className="h-6 w-6" />
          <input ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search.placeholder} aria-label={t.search.title} autoComplete="off" spellCheck="false" />
          {q && <button type="button" className="d-icon-btn" onClick={() => { setQ(''); input.current?.focus(); }} aria-label={t.search.clear}><Close className="h-5 w-5" /></button>}
        </div>
        <p className="d-search-count" aria-live="polite">{error || (result ? (result.rows.length ? t.search.count(result.rows.length) : t.search.none(result.q)) : '')}</p>
        {result && (
          <ul ref={list} className="d-hits">
            {result.rows.map((r) => {
              const when = r.upcoming || r.date;
              return (
                <li key={r.caseId}>
                  <button type="button" className="d-hit" onClick={() => openHistory(r.caseId)}>
                    <b>{r.party || r.caseNo}</b>
                    <span>{[r.party && r.caseNo, r.section, r.court].filter(Boolean).join(' · ')}</span>
                  </button>
                  <StageTag stage={r.stage} />
                  <button type="button" className="d-hit-date" onClick={() => goDay(when)}>
                    <span>{r.upcoming && r.stage !== RESOLVED ? t.search.upcoming(shortDate(when, lang)) : t.search.last(shortDate(when, lang))}</span>
                    <small>{t.search.dates(r.entries)}</small>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </article>
    </div>
  );
}
