// Running cases whose date has passed without a next date being given.
import { useEffect, useState } from 'react';
import { api } from '../admin/api';
import { daysBetween } from '../../shared/diary.js';
import Row from './Row';
import { useShell } from './Shell';
import { useDiary } from './store';
import { errorText, longDate, shortDate, useT } from './text';

export default function AwaitingView() {
  const { t, lang } = useT();
  const { rev, today } = useDiary();
  const { goDay } = useShell();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const C = t.columns;

  useEffect(() => {
    let alive = true;
    api
      .get('/diary/pending')
      .then((r) => {
        if (!alive) return;
        setRows(r);
        setError('');
      })
      .catch((e) => alive && setError(errorText(t, lang, e)));
    return () => {
      alive = false;
    };
  }, [rev, t, lang]);

  return (
    <div className="d-board leather d-view">
      <article className="d-sheet ledger-paper d-await" data-sheet="">
        <header className="d-view-head">
          <h1>{t.awaiting.title}</h1>
          <p>{t.awaiting.intro}</p>
        </header>
        {error && <p className="d-fail" role="alert">{error}</p>}
        {rows && rows.length > 0 && (
          <table className="d-table" role="table" aria-label={t.awaiting.title}>
            <colgroup><col className="w-no w-no-wide" /><col className="w-prev" /><col className="w-court" /><col className="w-case" /><col className="w-party" /><col className="w-section" /><col className="w-stage" /><col className="w-next" /><col className="w-menu" /></colgroup>
            <thead role="rowgroup">
              <tr role="row">
                {[[t.awaiting.listed, 'c-no'], [C.prev, 'c-prev'], [C.court, 'c-court'], [C.caseNo, 'c-case'], [C.party, 'c-party'], [C.section, 'c-section'], [C.stage, 'c-stage'], [C.next, 'c-next']].map(([label, k]) => <th key={k} role="columnheader" scope="col" className={k}>{label}</th>)}
                <th role="columnheader" scope="col" className="c-menu"><span className="sr-only">{t.nav.more}</span></th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {rows.map((r, i) => (
                <Row
                  key={r.id}
                  row={r}
                  no={i + 1}
                  lead={
                    <button type="button" className="d-lead" onClick={() => goDay(r.date)} title={longDate(r.date, lang)}>
                      <b>{i + 1}</b>
                      <span>{shortDate(r.date, lang)}</span>
                      <em>{t.awaiting.since(daysBetween(r.date, today))}</em>
                    </button>
                  }
                />
              ))}
            </tbody>
          </table>
        )}
        {rows && !rows.length && (
          <div className="d-clear">
            <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" /><circle cx="60" cy="60" r="46" /><path d="m38 62 15 15 30-33" /></svg>
            <p>{t.awaiting.none}</p>
            <span>{t.awaiting.noneHint}</span>
          </div>
        )}
      </article>
    </div>
  );
}
