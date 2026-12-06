// Every date a case has been listed, as a docket pulled from the side.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Close } from '../components/Icons';
import { gsap, reducedMotion } from '../lib/motion';
import { holdScroll } from '../lib/smooth';
import { RESOLVED } from '../../shared/diary.js';
import { api } from '../admin/api';
import { useShell } from './Shell';
import { StageTag } from './StageMenu';
import { useDiary } from './store';
import { errorText, longDate, shortDate, useT, weekdayLong } from './text';
import { useTrap } from './ui';

export default function HistoryDrawer({ caseId, onClose }) {
  const { t, lang } = useT();
  const { rev, today } = useDiary();
  const { goDay } = useShell();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const root = useRef(null);
  const closing = useRef(false);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    if (reducedMotion()) {
      onClose();
      return;
    }
    gsap.to(root.current.querySelector('.d-drawer-box'), { xPercent: 104, duration: 0.42, ease: 'power3.in', onComplete: onClose });
    gsap.to(root.current.querySelector('.d-drawer-veil'), { opacity: 0, duration: 0.4 });
  };
  useTrap(root, close);
  useEffect(() => holdScroll(), []);

  useEffect(() => {
    if (reducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.d-drawer-box', { xPercent: 104, duration: 0.8 });
      gsap.from('.d-drawer-veil', { opacity: 0, duration: 0.5 });
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    let alive = true;
    api
      .get(`/diary/case/${caseId}`)
      .then((r) => alive && setRows(r))
      .catch((e) => alive && setError(errorText(t, lang, e)));
    return () => {
      alive = false;
    };
  }, [caseId, rev, t, lang]);

  useEffect(() => {
    if (!rows?.length || reducedMotion()) return undefined;
    const a = gsap.from(root.current.querySelectorAll('.d-chain > li'), { opacity: 0, x: 24, duration: 0.55, stagger: 0.05, delay: 0.25, clearProps: 'all' });
    return () => a.revert();
  }, [rows]);

  const last = rows?.[rows.length - 1];
  const list = rows ? [...rows].reverse() : [];
  return createPortal(
    <div ref={root} className="d-drawer no-print" role="dialog" aria-modal="true" aria-label={t.history.title} tabIndex={-1}>
      <span className="d-drawer-veil" onClick={close} aria-hidden="true" />
      <div className="d-drawer-box paper">
        <div className="d-drawer-head">
          <p className="eyebrow">{t.history.title}</p>
          <button type="button" className="d-icon-btn" onClick={close} aria-label={t.history.close}><Close className="h-5 w-5" /></button>
        </div>
        {error && <p className="d-fail" role="alert">{error}</p>}
        {rows && !rows.length && <p className="d-fail">{t.history.none}</p>}
        {last && (
          <>
            <h2>{last.party || last.caseNo}</h2>
            <p className="d-drawer-sub">{[last.party && last.caseNo, last.section, last.court].filter(Boolean).join(' · ')}</p>
            <ol className="d-chain">
              {list.map((r) => (
                <li key={r.id} className={`${r.date === today ? 'is-today' : ''} ${r.date > today ? 'is-ahead' : ''} ${r.stage === RESOLVED ? 'is-resolved' : ''}`}>
                  <button type="button" onClick={() => { onClose(); goDay(r.date); }} aria-label={t.history.open(longDate(r.date, lang))}>
                    <b>{shortDate(r.date, lang)}</b>
                    <span>{weekdayLong(r.date, lang)}{r.date === today ? ` · ${t.history.today}` : ''}</span>
                    <StageTag stage={r.stage} />
                  </button>
                </li>
              ))}
              {rows[0].prevDate && <li className="is-before"><div><b>{shortDate(rows[0].prevDate, lang)}</b><span>{t.history.earlier}</span></div></li>}
            </ol>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
