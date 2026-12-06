// What the printer sees: the day's page on A4, landscape.
import { createPortal } from 'react-dom';
import { useSite } from '../lib/site';
import { RESOLVED, dayOfYear, daysInYear } from '../../shared/diary.js';
import { dmy, longDate, stageName, useT } from './text';

const LINES = 15;

export default function PrintSheet({ date, rows }) {
  const { t, lang } = useT();
  const { data } = useSite();
  const s = data?.settings || {};
  const C = t.columns;
  const name = s.name || 'Ajay Kumar Badoni';
  const blank = Math.max(0, LINES - rows.length);
  return createPortal(
    <section className="print-sheet" aria-hidden="true">
      <header>
        <div>
          <h1>{name}</h1>
          <p>{[s.designation, s.roles?.[0]].filter(Boolean).join('  ·  ')}</p>
        </div>
        <div className="print-right">
          <p className={lang === 'hi' ? 'print-title-hi' : 'print-title'}>{t.title}</p>
          <p>{[s.contact?.phone, s.contact?.email].filter(Boolean).join('  ·  ')}</p>
        </div>
      </header>
      <div className="print-date">
        <h2>{longDate(date, lang)}</h2>
        <p>{t.print.day(dayOfYear(date), daysInYear(Number(date.slice(0, 4))))}  ·  {t.page.cases(rows.length)}</p>
      </div>
      <table>
        <colgroup><col style={{ width: '5%' }} /><col style={{ width: '10%' }} /><col style={{ width: '18%' }} /><col style={{ width: '14%' }} /><col style={{ width: '21%' }} /><col style={{ width: '11%' }} /><col style={{ width: '10%' }} /><col style={{ width: '11%' }} /></colgroup>
        <thead><tr>{[C.sno, C.prev, C.court, C.caseNo, C.party, C.section, C.stage, C.next].map((x) => <th key={x}>{x}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id}>
              <td>{i + 1}</td>
              <td>{dmy(r.prevDate)}</td>
              <td>{r.court}</td>
              <td>{r.caseNo}</td>
              <td><b>{r.party}</b></td>
              <td>{r.section}</td>
              <td>{stageName(t, r.stage)}</td>
              <td><b>{r.stage === RESOLVED ? '—' : dmy(r.nextDate)}</b></td>
            </tr>
          ))}
          {!rows.length && <tr><td /><td colSpan={7}>{t.print.none}</td></tr>}
          {Array.from({ length: blank }, (_, i) => <tr key={`b${i}`} className="print-blank">{Array.from({ length: 8 }, (__, k) => <td key={k}>&nbsp;</td>)}</tr>)}
        </tbody>
      </table>
      <footer>{t.private}</footer>
    </section>,
    document.body,
  );
}
