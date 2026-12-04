// The full calendar. Clicking any date brings out that date's cases on the docket beside it.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Plus } from '../components/Icons';
import { gsap, reducedMotion } from '../lib/motion';
import { RESOLVED, addDays, addMonths, dayOfYear, isDate, isSunday, monthGrid } from '../../shared/diary.js';
import { weekdayNames } from './DatePicker';
import { useShell } from './Shell';
import { StageTag } from './StageMenu';
import { useDay, useDiary, useRange } from './store';
import { dmy, longDate, monthLong, monthYear, stageTone, useT, weekdayLong } from './text';

const heat = (n) => (n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 9 ? 3 : 4);

function Docket({ date }) {
  const { t, lang } = useT();
  const { goDay, startNew, openHistory } = useShell();
  const { rows, error, retry } = useDay(date);
  const box = useRef(null);
  const loaded = !!rows;

  useLayoutEffect(() => {
    if (reducedMotion() || !box.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo('.d-docket-in', { y: -46, rotateX: 26, opacity: 0, transformOrigin: '50% 0' }, { y: 0, rotateX: 0, opacity: 1, duration: 0.7 });
    }, box);
    return () => ctx.revert();
  }, [date]);
  useEffect(() => {
    if (!loaded || reducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      const li = gsap.utils.toArray('.d-docket-list > li');
      if (li.length) gsap.from(li, { opacity: 0, x: 18, duration: 0.5, stagger: 0.05, delay: 0.16, clearProps: 'all' });
    }, box);
    return () => ctx.revert();
  }, [date, loaded]);

  return (
    <aside ref={box} className="d-docket" aria-label={t.calendar.docket}>
      <div className="d-docket-in paper">
        <span className="d-docket-clip" aria-hidden="true" />
        <div className="d-docket-date">
          <span className={`d-num ${isSunday(date) ? 'is-sunday' : ''}`} aria-hidden="true">{Number(date.slice(8))}</span>
          <div>
            <h2><span className="sr-only">{longDate(date, lang)}</span><span aria-hidden="true">{weekdayLong(date, lang)}</span></h2>
            <p aria-hidden="true">{monthYear(date, lang)}</p>
          </div>
        </div>
        <p className="d-docket-count" aria-live="polite">{rows ? (rows.length ? t.page.cases(rows.length) : t.calendar.none) : error ? t.page.failed : t.page.loading}</p>
        {isSunday(date) && <p className="d-sunday">{t.date.sunday}</p>}
        {error && <button type="button" className="d-btn d-btn-line" onClick={retry}>{t.page.retry}</button>}
        {rows?.length > 0 && (
          <ol className="d-docket-list">
            {rows.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => openHistory(r.caseId)}>
                  <b>{r.party || r.caseNo}</b>
                  <span>{[r.party && r.caseNo, r.court].filter(Boolean).join(' · ')}</span>
                </button>
                <div>
                  <StageTag stage={r.stage} />
                  {r.stage !== RESOLVED && r.nextDate && <small>{t.columns.next}: <b>{dmy(r.nextDate)}</b></small>}
                </div>
              </li>
            ))}
          </ol>
        )}
        <div className="d-docket-act">
          <button type="button" className="d-btn d-btn-ink" onClick={() => goDay(date)}>{t.calendar.openPage}<ArrowRight className="h-4 w-4" /></button>
          <button type="button" className="d-btn d-btn-line" onClick={() => startNew(date)}><Plus className="h-4 w-4" />{t.calendar.write}</button>
        </div>
      </div>
    </aside>
  );
}

function MonthView({ date, onPick }) {
  const { t, lang } = useT();
  const { today } = useDiary();
  const days = useMemo(() => monthGrid(Number(date.slice(0, 4)), Number(date.slice(5, 7))), [date.slice(0, 7)]); // eslint-disable-line react-hooks/exhaustive-deps
  const info = useRange(days[0], days[41], true);
  const grid = useRef(null);
  const focus = useRef(false);

  useEffect(() => {
    if (!focus.current) return;
    focus.current = false;
    grid.current?.querySelector(`[data-d="${date}"]`)?.focus({ preventScroll: true });
  }, [date]);
  const onKey = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    let next = '';
    if (step) next = addDays(date, step);
    else if (e.key === 'PageUp') next = addMonths(date, -1);
    else if (e.key === 'PageDown') next = addMonths(date, 1);
    if (!next) return;
    e.preventDefault();
    focus.current = true;
    onPick(next);
  };
  return (
    <div className="d-month-view">
      <div className="d-cal-week is-large" aria-hidden="true">{weekdayNames(lang).map((w, i) => <span key={w} className={i === 6 ? 'is-sunday' : ''}>{w}</span>)}</div>
      <div ref={grid} className="d-big" role="grid" aria-label={monthYear(date, lang)} onKeyDown={onKey}>
        {Array.from({ length: 6 }, (_, w) => (
          <div key={w} role="row">
            {days.slice(w * 7, w * 7 + 7).map((d) => {
              const x = info[d];
              const n = x?.count || 0;
              return (
                <button
                  key={d}
                  type="button"
                  role="gridcell"
                  data-d={d}
                  tabIndex={d === date ? 0 : -1}
                  aria-selected={d === date}
                  aria-label={t.calendar.cell(longDate(d, lang), n)}
                  className={`d-cell ${d.slice(5, 7) !== date.slice(5, 7) ? 'is-out' : ''} ${d === today ? 'is-today' : ''} ${d === date ? 'is-on' : ''} ${isSunday(d) ? 'is-sunday' : ''} ${n ? 'has-cases' : ''}`}
                  onClick={() => onPick(d)}
                >
                  <span className="d-cell-no">{Number(d.slice(8))}</span>
                  {n > 0 && <span className="d-cell-n">{n}</span>}
                  {x?.items?.length > 0 && (
                    <span className="d-cell-items" aria-hidden="true">
                      {x.items.slice(0, n > 3 ? 2 : 3).map((i) => <i key={i.id} className={`tone-${stageTone(i.stage)} ${i.stage === RESOLVED ? 'is-resolved' : ''}`}>{i.party || i.caseNo}</i>)}
                      {n > 3 && <em>{t.calendar.more(n - 2)}</em>}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function YearView({ date, onPick }) {
  const { t, lang } = useT();
  const { today } = useDiary();
  const y = date.slice(0, 4);
  const info = useRange(`${y}-01-01`, `${y}-12-31`);
  const root = useRef(null);
  useLayoutEffect(() => {
    if (reducedMotion()) return undefined;
    const a = gsap.from(root.current.querySelectorAll('.d-mini'), { opacity: 0, y: 22, rotateX: -18, duration: 0.7, stagger: 0.035, clearProps: 'all' });
    return () => a.revert();
  }, [y]);
  return (
    <div ref={root} className="d-year">
      {Array.from({ length: 12 }, (_, m) => {
        const mm = String(m + 1).padStart(2, '0');
        const first = `${y}-${mm}-01`;
        const days = monthGrid(Number(y), m + 1);
        return (
          <section key={mm} className="d-mini" aria-label={monthYear(first, lang)}>
            <h3>{monthLong(first, lang)}</h3>
            <div className="d-mini-grid">
              {days.map((d) =>
                d.slice(5, 7) !== mm ? <span key={d} /> : (
                  <button key={d} type="button" data-heat={heat(info[d]?.count || 0)} className={`${d === today ? 'is-today' : ''} ${d === date ? 'is-on' : ''} ${isSunday(d) ? 'is-sunday' : ''}`} aria-label={t.calendar.cell(longDate(d, lang), info[d]?.count || 0)} aria-pressed={d === date} onClick={() => onPick(d)}>
                    {Number(d.slice(8))}
                  </button>
                ),
              )}
            </div>
          </section>
        );
      })}
      <p className="d-legend"><span>{t.calendar.legend}:</span> {t.calendar.few} {[1, 2, 3, 4].map((h) => <i key={h} data-heat={h} />)} {t.calendar.many}</p>
    </div>
  );
}

export default function CalendarView() {
  const { t, lang } = useT();
  const { today } = useDiary();
  const [params, setParams] = useSearchParams();
  const date = isDate(params.get('d')) ? params.get('d') : today;
  const mode = params.get('view') === 'year' ? 'year' : 'month';
  const sheet = useRef(null);
  const docket = useRef(null);
  const last = useRef(date);
  const y = date.slice(0, 4);
  const monthDays = useRange(`${date.slice(0, 7)}-01`, addDays(addMonths(`${date.slice(0, 7)}-01`, 1), -1));
  const yearDays = useRange(`${y}-01-01`, `${y}-12-31`);
  const sum = (o, p) => Object.entries(o).reduce((n, [d, v]) => (d.startsWith(p) ? n + v.count : n), 0);

  const go = useCallback((d, m = mode) => setParams({ ...(d === today ? {} : { d }), ...(m === 'year' ? { view: 'year' } : {}) }, { replace: true }), [setParams, today, mode]);

  // The sheet flips like a wall calendar when the month (or year) changes.
  useLayoutEffect(() => {
    const from = last.current;
    last.current = date;
    const unit = mode === 'year' ? 4 : 7;
    if (reducedMotion() || from.slice(0, unit) === date.slice(0, unit)) return undefined;
    const up = date > from;
    const a = gsap.fromTo(sheet.current, { rotateX: up ? -58 : 34, y: up ? 24 : -10, opacity: 0, transformOrigin: up ? '50% 0' : '50% 0' }, { rotateX: 0, y: 0, opacity: 1, duration: 0.75, clearProps: 'all' });
    return () => a.revert();
  }, [date, mode]);

  const pick = (d) => {
    go(d);
    // On a phone the docket is below the calendar: bring it into view.
    if (window.matchMedia('(max-width: 1023px)').matches) {
      requestAnimationFrame(() => {
        const r = docket.current?.getBoundingClientRect();
        if (r && r.top > window.innerHeight * 0.62) window.scrollBy({ top: r.top - window.innerHeight * 0.42, behavior: reducedMotion() ? 'auto' : 'smooth' });
      });
    }
  };
  const step = (n) => go(addMonths(date, mode === 'year' ? n * 12 : n));

  return (
    <div className="d-board leather d-view d-calendar">
      <article className="d-sheet ledger-paper" data-sheet="">
        <header className="d-cal-bar">
          <div className="d-cal-title">
            <h1>{mode === 'year' ? y : <>{monthLong(date, lang)} <span>{y}</span></>}</h1>
            <p>{mode === 'year' ? t.calendar.totalYear(sum(yearDays, y)) : t.calendar.total(sum(monthDays, date.slice(0, 7)))}</p>
          </div>
          <div className="d-cal-ctl">
            <div className="d-seg" role="group" aria-label={t.calendar.title}>
              <button type="button" aria-pressed={mode === 'month'} onClick={() => go(date, 'month')}>{t.calendar.month}</button>
              <button type="button" aria-pressed={mode === 'year'} onClick={() => go(date, 'year')}>{t.calendar.year}</button>
            </div>
            <button type="button" className="d-icon-btn" onClick={() => step(-1)} aria-label={mode === 'year' ? t.calendar.prevYear : t.calendar.prevMonth}><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" className="d-btn d-btn-line" disabled={date === today} onClick={() => go(today)}>{t.calendar.today}</button>
            <button type="button" className="d-icon-btn" onClick={() => step(1)} aria-label={mode === 'year' ? t.calendar.nextYear : t.calendar.nextMonth}><ChevronRight className="h-5 w-5" /></button>
          </div>
        </header>
        <div className="d-cal-split">
          <div className="d-cal-stage"><div ref={sheet}>{mode === 'year' ? <YearView date={date} onPick={pick} /> : <MonthView date={date} onPick={pick} />}</div></div>
          <div ref={docket}><Docket key={date} date={date} /></div>
        </div>
        <p className="d-foot" aria-hidden="true">{t.private} <i>·</i> {dayOfYear(date)}</p>
      </article>
    </div>
  );
}
