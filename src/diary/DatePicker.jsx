// Choosing a date: quick adjournments, a month with the number of cases already listed on each day,
// or simply typing it.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from '../components/Icons';
import { gsap, reducedMotion } from '../lib/motion';
import { addDays, addMonths, isDate, isSunday, monthGrid } from '../../shared/diary.js';
import { useDiary, useRange } from './store';
import { longDate, monthYear, shortDate, useT, weekdayShort } from './text';
import { Popover } from './ui';

const MONDAY = '2024-01-01';

export function weekdayNames(lang) {
  return Array.from({ length: 7 }, (_, i) => weekdayShort(addDays(MONDAY, i), lang));
}

export default function DatePicker({ anchor, title, value = '', base, min = '', max = '', quick = false, align = 'center', onPick, onClear, onClose }) {
  const { t, lang } = useT();
  const { today } = useDiary();
  const start = value || (base && (!min || base >= min) ? base : min || base || today);
  const [cursor, setCursor] = useState(start);
  const [typed, setTyped] = useState('');
  const grid = useRef(null);
  const moved = useRef(0);
  const y = Number(cursor.slice(0, 4));
  const m = Number(cursor.slice(5, 7));
  const days = useMemo(() => monthGrid(y, m), [y, m]);
  const counts = useRange(days[0], days[41]);
  const allowed = (d) => (!min || d >= min) && (!max || d <= max);

  // Keyboard movement keeps focus on the day under the cursor.
  useEffect(() => {
    if (!moved.current) return;
    if (moved.current === 'focus') grid.current?.querySelector(`[data-d="${cursor}"]`)?.focus({ preventScroll: true });
    moved.current = 0;
  }, [cursor]);

  const shift = (n) => {
    const next = addMonths(cursor, n);
    if (!reducedMotion()) gsap.fromTo(grid.current, { xPercent: 10 * n, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.45 });
    setCursor(next);
  };
  const onKey = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    let next = '';
    if (step) next = addDays(cursor, step);
    else if (e.key === 'PageUp') next = addMonths(cursor, -1);
    else if (e.key === 'PageDown') next = addMonths(cursor, 1);
    if (!next) return;
    e.preventDefault();
    moved.current = 'focus';
    setCursor(next);
  };
  const choose = (d) => allowed(d) && onPick(d);
  const from = base || today;
  const chips = [
    [t.date.tomorrow, addDays(from, 1)],
    [t.date.days(7), addDays(from, 7)],
    [t.date.days(15), addDays(from, 15)],
    [t.date.month, addMonths(from, 1)],
  ];
  const n = counts[cursor]?.count || 0;

  return (
    <Popover anchor={anchor} align={align} label={title} className="d-cal" onClose={onClose}>
      <p className="d-pop-title">{title}</p>
      {quick && (
        <div className="d-chips">
          {chips.map(([label, d]) => (
            <button key={label} type="button" disabled={!allowed(d)} onClick={() => choose(d)} onMouseEnter={() => setCursor(d)} onFocus={() => setCursor(d)}>
              <b>{label}</b>
              <span className={isSunday(d) ? 'is-sunday' : ''}>{weekdayShort(d, lang)} {Number(d.slice(8))}</span>
            </button>
          ))}
        </div>
      )}
      <div className="d-cal-head">
        <button type="button" className="d-icon-btn" onClick={() => shift(-1)} aria-label={t.date.prevMonth}><ChevronLeft className="h-5 w-5" /></button>
        <p aria-live="polite">{monthYear(cursor, lang)}</p>
        <button type="button" className="d-icon-btn" onClick={() => shift(1)} aria-label={t.date.nextMonth}><ChevronRight className="h-5 w-5" /></button>
      </div>
      <div className="d-cal-week" aria-hidden="true">{weekdayNames(lang).map((w, i) => <span key={w} className={i === 6 ? 'is-sunday' : ''}>{w}</span>)}</div>
      <div ref={grid} className="d-cal-grid" role="grid" aria-label={monthYear(cursor, lang)} onKeyDown={onKey}>
        {Array.from({ length: 6 }, (_, w) => (
          <div key={w} role="row">
            {days.slice(w * 7, w * 7 + 7).map((d) => {
              const c = counts[d]?.count || 0;
              const out = d.slice(5, 7) !== cursor.slice(5, 7);
              return (
                <button
                  key={d}
                  type="button"
                  role="gridcell"
                  data-d={d}
                  data-autofocus={d === cursor ? '' : undefined}
                  tabIndex={d === cursor ? 0 : -1}
                  aria-selected={d === value}
                  aria-disabled={!allowed(d) || undefined}
                  aria-label={t.calendar.cell(longDate(d, lang), c)}
                  className={`${out ? 'is-out' : ''} ${d === today ? 'is-today' : ''} ${d === value ? 'is-value' : ''} ${isSunday(d) ? 'is-sunday' : ''} ${d === cursor ? 'is-cursor' : ''}`}
                  onClick={() => choose(d)}
                >
                  {Number(d.slice(8))}
                  {c > 0 && <i>{c}</i>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="d-cal-note" aria-live="polite">
        <b>{shortDate(cursor, lang)}</b>
        {isSunday(cursor) ? <em>{t.date.sunday}</em> : n > 0 ? <span>{t.date.listed(n)}</span> : null}
      </p>
      <div className="d-cal-foot">
        <label>
          <span>{t.date.type}</span>
          <input
            type="date"
            min={min || undefined}
            max={max || undefined}
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              if (isDate(e.target.value)) setCursor(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              if (isDate(typed)) choose(typed);
            }}
          />
        </label>
        {isDate(typed) && allowed(typed) && <button type="button" className="d-btn d-btn-ink" onClick={() => choose(typed)}>{t.stage.done}</button>}
        {onClear && value && !typed && <button type="button" className="d-btn d-btn-line" onClick={onClear}>{t.date.clear}</button>}
      </div>
    </Popover>
  );
}
