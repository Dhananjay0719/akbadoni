// A day's page of the diary.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Download, Plus, Printer, Sort } from '../components/Icons';
import { RESOLVED, addDays, dayOfYear, daysBetween, daysInYear, isSunday, weekday } from '../../shared/diary.js';
import DatePicker from './DatePicker';
import NewEntry, { BLANK } from './NewEntry';
import PrintSheet from './PrintSheet';
import Row from './Row';
import { useShell } from './Shell';
import { useDay, useDiary, useRange } from './store';
import { dayMonth, dmy, longDate, monthShort, monthYear, useT, weekdayLong, weekdayShort } from './text';
import Turner from './Turner';

const SORT_KEY = 'akb.diary.sort';
const LINES = 11;
const readSort = () => {
  try {
    const v = localStorage.getItem(SORT_KEY);
    return v === 'court' || v === 'stage' ? v : '';
  } catch {
    return '';
  }
};
const sorted = (rows, sort) => {
  if (sort === 'court') return [...rows].sort((a, b) => a.court.localeCompare(b.court) || a.position - b.position);
  if (sort === 'stage') return [...rows].sort((a, b) => a.stage.localeCompare(b.stage) || a.position - b.position);
  return rows;
};
const monday = (d) => addDays(d, -((weekday(d) + 6) % 7));
const isoWeek = (d) => {
  const thu = addDays(monday(d), 3);
  return Math.ceil(dayOfYear(thu) / 7);
};

function WeekStrip({ date }) {
  const { t, lang } = useT();
  const { today } = useDiary();
  const { goDay } = useShell();
  const start = monday(date);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const counts = useRange(days[0], days[6]);
  return (
    <ul className="d-week" aria-label={t.page.weekOf}>
      {days.map((d) => {
        const n = counts[d]?.count || 0;
        return (
          <li key={d}>
            <button type="button" data-day={d} data-fly={d} className={`${d === date ? 'is-on' : ''} ${d === today ? 'is-today' : ''} ${isSunday(d) ? 'is-sunday' : ''}`} aria-current={d === date ? 'date' : undefined} aria-label={t.calendar.cell(longDate(d, lang), n)} onClick={() => goDay(d)}>
              <span>{weekdayShort(d, lang)}</span>
              <b>{Number(d.slice(8))}</b>
              <i>{n || ''}</i>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const Skeleton = () => (
  <>
    {Array.from({ length: 4 }, (_, i) => (
      <tr key={i} className="d-row d-ghost" aria-hidden="true"><td className="c-no" /><td /><td /><td /><td /><td /><td /><td /></tr>
    ))}
  </>
);

function DayPage({ date, live, sort, draft, setDraft }) {
  const { t, lang } = useT();
  const { today } = useDiary();
  const { compose, clearCompose } = useShell();
  const { rows, error, retry } = useDay(date);
  const [writing, setWriting] = useState(!!draft);
  const [fresh, setFresh] = useState('');
  const [again, setAgain] = useState(0);
  const list = useMemo(() => sorted(rows || [], sort), [rows, sort]);
  const C = t.columns;

  useEffect(() => {
    if (!live || compose?.date !== date) return;
    setWriting(true);
    setAgain((n) => n + 1);
    clearCompose();
  }, [compose, date, live, clearCompose]);

  const total = daysInYear(Number(date.slice(0, 4)));
  const nth = dayOfYear(date);
  const done = list.filter((r) => r.stage === RESOLVED).length;
  const carried = list.filter((r) => r.nextDate).length;
  const open = list.length - done - carried;
  const write = () => {
    setWriting(true);
    setAgain((n) => n + 1);
  };
  const blanks = Math.max(0, LINES - list.length - (writing ? 2 : 1));

  return (
    <article className="d-sheet ledger-paper" data-sheet={live ? '' : undefined} aria-label={longDate(date, lang)}>
      {date === today && <span className="d-ribbon" aria-hidden="true" />}
      <header className="d-head">
        <div className="d-head-date">
          <span className={`d-num ${isSunday(date) ? 'is-sunday' : ''}`} aria-hidden="true">{Number(date.slice(8))}</span>
          <div>
            <h1 className="d-day"><span className="sr-only">{longDate(date, lang)}</span><span aria-hidden="true">{weekdayLong(date, lang)}</span></h1>
            <p className="d-month" aria-hidden="true">{monthYear(date, lang)}</p>
            <p className="d-nth">{t.page.dayNo(nth, total - nth)}<span className="is-week"> <i>·</i> {t.page.week(isoWeek(date))}</span></p>
          </div>
        </div>
        <WeekStrip date={date} />
      </header>

      <div className="d-sum">
        <p>
          <b>{t.page.cases(list.length)}</b>
          {carried > 0 && <span className="is-carried">{t.page.forward(carried)}</span>}
          {done > 0 && <span className="is-done">{t.page.resolved(done)}</span>}
          {open > 0 && date <= today && <span className="is-open">{t.page.open(open)}</span>}
        </p>
        {isSunday(date) && <p className="d-sunday">{t.date.sunday}</p>}
      </div>

      <table className="d-table" role="table" aria-label={longDate(date, lang)}>
        <colgroup><col className="w-no" /><col className="w-prev" /><col className="w-court" /><col className="w-case" /><col className="w-party" /><col className="w-section" /><col className="w-stage" /><col className="w-next" /><col className="w-menu" /></colgroup>
        <thead role="rowgroup">
          <tr role="row">
            {[[C.sno, 'c-no'], [C.prev, 'c-prev'], [C.court, 'c-court'], [C.caseNo, 'c-case'], [C.party, 'c-party'], [C.section, 'c-section'], [C.stage, 'c-stage'], [C.next, 'c-next']].map(([label, k]) => <th key={k} role="columnheader" scope="col" className={k}>{label}</th>)}
            <th role="columnheader" scope="col" className="c-menu"><span className="sr-only">{t.nav.more}</span></th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {!rows && !error && <Skeleton />}
          {error && (
            <tr role="row"><td role="cell" colSpan={9} className="d-fail">{t.page.failed} <button type="button" className="d-btn d-btn-line" onClick={retry}>{t.page.retry}</button></td></tr>
          )}
          {list.map((r, i) => <Row key={r.id} row={r} no={i + 1} fresh={fresh === r.id} />)}
          {rows && !list.length && !writing && (
            <tr role="row" className="d-row d-none"><td role="cell" className="c-no" /><td role="cell" colSpan={8}><b>{t.page.empty}</b><span>{date < today ? t.page.emptyPast : t.page.emptyFuture}</span></td></tr>
          )}
          {rows && writing && (
            <NewEntry
              key={again}
              date={date}
              no={list.length + 1}
              rows={list}
              draft={draft || BLANK}
              setDraft={setDraft}
              onCancel={() => {
                setDraft(null);
                setWriting(false);
              }}
              onDone={(entry) => {
                setFresh(entry.id);
                setDraft(null);
                setAgain((n) => n + 1);
              }}
            />
          )}
          {rows && !writing && (
            <tr role="row" className="d-row d-write"><td role="cell" className="c-no" /><td role="cell" colSpan={8}><button type="button" onClick={write}><Plus className="h-4 w-4" />{t.page.addLine}</button></td></tr>
          )}
          {rows && Array.from({ length: blanks }, (_, i) => (
            <tr key={`b${i}`} className="d-row d-blank" aria-hidden="true" onClick={write}><td className="c-no" /><td /><td /><td /><td /><td /><td /><td /></tr>
          ))}
        </tbody>
      </table>
      <p className="d-foot" aria-hidden="true">{t.private} <i>·</i> {dmy(date)}</p>
    </article>
  );
}

function Plate() {
  const { t } = useT();
  const { meta, today } = useDiary();
  const { goDay } = useShell();
  const o = meta?.overview;
  if (!o) return <div className="d-plate" />;
  const items = [
    [t.overview.today, o.today, () => goDay(today)],
    [t.overview.tomorrow, o.tomorrow, () => goDay(addDays(today, 1))],
    [t.overview.week, o.week, '/diary/calendar'],
    [t.overview.overdue, o.overdue, '/diary/awaiting', o.overdue > 0],
    [t.overview.running, o.running, '/diary/search'],
    [t.overview.resolved, o.resolvedThisYear, null],
  ];
  return (
    <ul className="d-plate no-print">
      {items.map(([label, n, to, warn]) => {
        const body = <><b>{n}</b><span>{label}</span></>;
        return (
          <li key={label} className={warn ? 'is-warn' : ''}>
            {typeof to === 'string' ? <PlateLink to={to}>{body}</PlateLink> : to ? <button type="button" onClick={to}>{body}</button> : <span className="d-plate-text">{body}</span>}
          </li>
        );
      })}
    </ul>
  );
}
function PlateLink({ to, children }) {
  const { go } = useShell();
  return <a href={to} onClick={(e) => { e.preventDefault(); go(to); }}>{children}</a>;
}

export default function DayView({ date }) {
  const { t, lang } = useT();
  const { today, days, loadDay } = useDiary();
  const { goDay, startNew } = useShell();
  const [sort, setSort] = useState(readSort);
  const [drafts, setDrafts] = useState({});
  const [pick, setPick] = useState(null);
  const swipe = useRef(null);
  const rows = days[date]?.rows;
  const shownRows = useMemo(() => sorted(rows || [], sort), [rows, sort]);
  const step = useCallback((n) => goDay(addDays(date, n)), [goDay, date]);

  // Neighbouring pages are ready before they are turned to.
  useEffect(() => {
    const id = setTimeout(() => {
      loadDay(addDays(date, 1));
      loadDay(addDays(date, -1));
    }, 500);
    return () => clearTimeout(id);
  }, [date, loadDay]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.target.closest?.('input, textarea, select, [contenteditable], [role="listbox"], [role="grid"]') || document.querySelector('.d-dialog, .d-pop, .d-drawer')) return;
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  // The printed or saved file is named after the page.
  useEffect(() => {
    const before = document.title;
    const on = () => {
      document.title = `Case Diary ${dmy(date)}`;
    };
    const off = () => {
      document.title = before;
    };
    window.addEventListener('beforeprint', on);
    window.addEventListener('afterprint', off);
    return () => {
      window.removeEventListener('beforeprint', on);
      window.removeEventListener('afterprint', off);
    };
  }, [date]);

  const changeSort = (v) => {
    setSort(v);
    try {
      localStorage.setItem(SORT_KEY, v);
    } catch {
      /* kept for this visit only */
    }
  };
  const pdf = `/api/admin/diary/pdf?date=${date}&lang=${lang}${sort ? `&sort=${sort}` : ''}&download=1`;
  const months = Array.from({ length: 12 }, (_, i) => `${date.slice(0, 4)}-${String(i + 1).padStart(2, '0')}-01`);

  return (
    <div
      className="d-day-view"
      onTouchStart={(e) => {
        const p = e.touches[0];
        swipe.current = e.touches.length === 1 && !e.target.closest('input, textarea, .d-pop, .d-week') ? { x: p.clientX, y: p.clientY, at: Date.now() } : null;
      }}
      onTouchEnd={(e) => {
        const s = swipe.current;
        swipe.current = null;
        if (!s || document.querySelector('.d-dialog, .d-pop, .d-drawer')) return;
        const p = e.changedTouches[0];
        const dx = p.clientX - s.x;
        if (Date.now() - s.at < 600 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(p.clientY - s.y) * 2.2) step(dx < 0 ? 1 : -1);
      }}
    >
      <div className="d-tools no-print">
        <div className="d-tools-nav">
          <button type="button" className="d-icon-btn" onClick={() => step(-1)} aria-label={t.page.prev} title={t.page.prev}><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" className="d-btn d-btn-ghost" disabled={date === today} onClick={() => goDay(today)}>{t.page.today}</button>
          <button type="button" className="d-icon-btn" onClick={() => step(1)} aria-label={t.page.next} title={t.page.next}><ChevronRight className="h-5 w-5" /></button>
          <button type="button" className="d-btn d-btn-ghost d-go" aria-haspopup="dialog" onClick={(e) => setPick(e.currentTarget)}><Calendar className="h-4 w-4" /><span>{dayMonth(date, lang)}</span></button>
        </div>
        <div className="d-tools-act">
          <label className="d-sort">
            <Sort className="h-4 w-4" />
            <span className="sr-only">{t.page.sort}</span>
            <select value={sort} onChange={(e) => changeSort(e.target.value)}>
              <option value="">{t.page.sortEntered}</option>
              <option value="court">{t.page.sortCourt}</option>
              <option value="stage">{t.page.sortStage}</option>
            </select>
          </label>
          <button type="button" className="d-btn d-btn-ghost" onClick={() => window.print()}><Printer className="h-4 w-4" /><span>{t.page.print}</span></button>
          <a className="d-btn d-btn-ghost" href={pdf} download={`Case-Diary-${date}.pdf`} title={t.page.pdfLong}><Download className="h-4 w-4" /><span>{t.page.pdf}</span></a>
          <button type="button" className="d-btn d-btn-gold d-add" onClick={() => startNew(date)}><Plus className="h-4 w-4" /><span>{t.page.add}</span></button>
        </div>
      </div>

      <div className="d-board leather">
        <nav className="d-months" aria-label={date.slice(0, 4)}>
          {months.map((m) => (
            <button key={m} type="button" className={m.slice(5, 7) === date.slice(5, 7) ? 'is-on' : ''} onClick={() => goDay(m.slice(0, 7) === today.slice(0, 7) ? today : m)} aria-label={monthYear(m, lang)} aria-current={m.slice(5, 7) === date.slice(5, 7) ? 'true' : undefined}>{monthShort(m, lang)}</button>
          ))}
        </nav>
        <Turner
          date={date}
          render={(d, live) => <DayPage key={d} date={d} live={live} sort={sort} draft={drafts[d] || null} setDraft={(v) => setDrafts((x) => ({ ...x, [d]: v }))} />}
        />
      </div>
      <Plate />
      <PrintSheet date={date} rows={shownRows} />
      {pick && <DatePicker anchor={pick} align="start" title={t.date.pickGo} value={date} base={date} onClose={() => setPick(null)} onPick={(d) => { setPick(null); goDay(d); }} />}
      <p className="sr-only" aria-live="polite">{longDate(date, lang)}{daysBetween(today, date) === 0 ? ` — ${t.page.today}` : ''}</p>
    </div>
  );
}
