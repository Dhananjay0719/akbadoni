// One line of the diary:
// S.No. | Previous Date | Court | Case No | Party Name | Section | Stage | Next Date
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Calendar, Check, ChevronDown, Dots, History, Trash } from '../components/Icons';
import { gsap, reducedMotion } from '../lib/motion';
import { LIMITS, RESOLVED, addDays } from '../../shared/diary.js';
import { api } from '../admin/api';
import DatePicker from './DatePicker';
import InkText from './InkText';
import { useShell } from './Shell';
import StageMenu, { StageTag } from './StageMenu';
import { useDiary } from './store';
import { dmy, longDate, shortDate, stageName, useT, weekdayShort } from './text';
import { Popover } from './ui';
import { useCaseActions } from './useCaseActions';

function ResolvedStamp({ press }) {
  const { t } = useT();
  const ref = useRef(null);
  useEffect(() => {
    if (!press || reducedMotion()) return undefined;
    const a = gsap.timeline();
    a.fromTo(ref.current, { scale: 2.6, rotate: -22, opacity: 0 }, { scale: 1, rotate: -8, opacity: 1, duration: 0.34, ease: 'power4.in' })
      .fromTo(ref.current.closest('tr'), { y: 0 }, { keyframes: { y: [0, 3, -1, 0] }, duration: 0.26, ease: 'none' }, 0.34);
    return () => a.revert();
  }, [press]);
  return <span ref={ref} className="d-stamp">{t.row.resolvedStamp}</span>;
}

/** `lead` replaces the serial number on the Awaiting list with the date of the page. */
export default function Row({ row: saved, no, lead = null, fresh = false, base }) {
  const { t, lang } = useT();
  const { today } = useDiary();
  const { goDay, openHistory } = useShell();
  const tr = useRef(null);
  const act = useCaseActions(saved, { rowRef: tr });
  const { row, state, who } = act;
  const [pop, setPop] = useState(null); // { kind, anchor }
  // A stage picked from the list waits here until 'Save changes', so a slip of the finger
  // never changes a case's stage.
  const [pending, setPending] = useState(null);
  const [savingStage, setSavingStage] = useState(false);
  useEffect(() => {
    if (!pending) return undefined;
    const warn = (e) => e.preventDefault(); // the browser asks before leaving with it unsaved
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [pending]);
  const saveStage = async () => {
    setSavingStage(true);
    try {
      await act.setStage(pending);
    } finally {
      setSavingStage(false);
      setPending(null);
    }
  };
  const resolved = row.stage === RESOLVED;
  const wasResolved = useRef(resolved);
  const pressed = resolved && !wasResolved.current;
  useEffect(() => {
    if (!resolved) wasResolved.current = false;
  }, [resolved]);
  const close = () => setPop(null);
  const open = (kind) => (e) => setPop({ kind, anchor: e.currentTarget });
  const C = t.columns;

  // A line just written is inked in from left to right.
  useEffect(() => {
    if (!fresh || reducedMotion()) return undefined;
    const a = gsap.fromTo(tr.current, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1, ease: 'power2.inOut', clearProps: 'clipPath' });
    return () => a.revert();
  }, [fresh]);

  const askDelete = async () => {
    close();
    let n = 1;
    try {
      n = (await api.get(`/diary/case/${row.caseId}`)).length;
    } catch {
      /* the count is only for the question */
    }
    act.removeCase(n);
  };

  return (
    <>
      <tr ref={tr} role="row" className={`d-row ${resolved ? 'is-resolved' : ''} ${state ? `is-${state}` : ''}`}>
        <td role="cell" className="c-no">
          <span className="sr-only">{C.sno} </span>
          {lead || <b>{no}</b>}
          <span className="d-state" role="status">{state === 'saved' ? <><Check className="h-3.5 w-3.5" /><span className="sr-only">{t.row.saved}</span></> : state ? <span className="sr-only">{t.row[state]}</span> : null}</span>
        </td>

        <td role="cell" className="c-prev" data-label={C.prev}>
          {row.first ? (
            <button type="button" className={`d-date ${row.prevDate ? '' : 'is-empty'}`} onClick={open('prev')} title={t.date.pickPrev} aria-label={row.prevDate ? `${C.prev}: ${longDate(row.prevDate, lang)}. ${t.date.pickPrev}` : t.date.pickPrev}>
              {row.prevDate ? dmy(row.prevDate) : t.row.addPrev}
            </button>
          ) : (
            <button type="button" className="d-date is-link" onClick={() => goDay(row.prevDate)} title={t.row.openPrev} aria-label={`${C.prev}: ${longDate(row.prevDate, lang)}. ${t.row.openPrev}`}>
              {dmy(row.prevDate)}
            </button>
          )}
        </td>

        <td role="cell" className="c-court" data-label={C.court}><InkText value={row.court} label={`${C.court} — ${who}`} maxLength={LIMITS.court} onSave={(v) => act.write('court', v)} placeholder="—" /></td>
        <td role="cell" className="c-case" data-label={C.caseNo}><InkText value={row.caseNo} label={`${C.caseNo} — ${who}`} maxLength={LIMITS.caseNo} onSave={(v) => act.write('caseNo', v)} placeholder="—" /></td>
        <td role="cell" className="c-party" data-label={C.party}><InkText value={row.party} label={C.party} maxLength={LIMITS.party} onSave={(v) => act.write('party', v)} placeholder="—" /></td>
        <td role="cell" className="c-section" data-label={C.section}><InkText value={row.section || ''} label={`${C.section} — ${who}`} maxLength={LIMITS.section} onSave={(v) => act.write('section', v)} placeholder="—" /></td>

        <td role="cell" className={`c-stage ${pending ? 'is-pending' : ''}`} data-label={C.stage}>
          <button type="button" className="d-stage-btn" aria-haspopup="dialog" aria-expanded={pop?.kind === 'stage'} aria-label={`${t.row.stageOf(who)}: ${stageName(t, pending || row.stage)}`} onClick={open('stage')}>
            <StageTag stage={pending || row.stage} />
            <ChevronDown className="h-4 w-4" />
          </button>
          {pending && (
            <div className="d-stage-confirm" role="status">
              <p>{t.stage.changed}</p>
              <div>
                <button type="button" className="d-btn d-btn-ink" disabled={savingStage} onClick={saveStage}><Check className="h-4 w-4" />{t.stage.saveChange}</button>
                <button type="button" className="d-btn d-btn-line" disabled={savingStage} onClick={() => setPending(null)}>{t.stage.undo}</button>
              </div>
            </div>
          )}
        </td>

        <td role="cell" className="c-next" data-label={C.next}>
          {resolved ? (
            <><span className="sr-only">{t.row.noNext}</span><ResolvedStamp press={pressed} /></>
          ) : row.nextDate ? (
            <button type="button" className="d-date d-date-next" aria-haspopup="dialog" onClick={open('next')} title={longDate(row.nextDate, lang)} aria-label={`${C.next}: ${longDate(row.nextDate, lang)}. ${t.row.change}`}>
              <span>{dmy(row.nextDate)}</span>
              <small>{weekdayShort(row.nextDate, lang)}</small>
            </button>
          ) : (
            <button type="button" className={`d-give ${row.date <= today ? 'is-due' : ''}`} aria-haspopup="dialog" onClick={open('next')}><Calendar className="h-4 w-4" />{t.row.give}</button>
          )}
        </td>

        <td role="cell" className="c-menu">
          <button type="button" className="d-icon-btn" aria-haspopup="dialog" aria-expanded={pop?.kind === 'menu'} aria-label={t.row.menu(who)} onClick={open('menu')}><Dots className="h-5 w-5" /></button>
        </td>
      </tr>

      {pop?.kind === 'stage' && <StageMenu anchor={pop.anchor} value={pending || row.stage} label={t.row.stageOf(who)} onClose={close} onPick={(s) => { close(); setPending(s === row.stage ? null : s); }} />}
      {pop?.kind === 'next' && (
        <DatePicker
          anchor={pop.anchor} align="end" quick title={t.date.pickNext} value={row.nextDate} base={base || (row.date > today ? row.date : today)} min={addDays(row.date, 1)}
          onClose={close}
          onPick={(d) => { close(); act.setNext(d); }}
          onClear={row.nextDate ? () => { close(); act.clearNext(); } : undefined}
        />
      )}
      {pop?.kind === 'prev' && (
        <DatePicker
          anchor={pop.anchor} align="start" title={t.date.pickPrev} value={row.prevDate} base={addDays(row.date, -1)} max={addDays(row.date, -1)}
          onClose={close}
          onPick={(d) => { close(); act.setPrev(d); }}
          onClear={row.prevDate ? () => { close(); act.setPrev(''); } : undefined}
        />
      )}
      {pop?.kind === 'move' && <DatePicker anchor={pop.anchor} align="end" title={t.date.pickMove} value={row.date} base={row.date} onClose={close} onPick={(d) => { close(); act.moveTo(d); }} />}
      {pop?.kind === 'menu' && (
        <Popover anchor={pop.anchor} align="end" label={t.row.menu(who)} className="d-menu" onClose={close}>
          <button type="button" onClick={() => { close(); openHistory(row.caseId); }}><History className="h-4 w-4" />{t.row.history}</button>
          {!row.first && row.prevDate && <button type="button" onClick={() => { close(); goDay(row.prevDate); }}><ArrowLeft className="h-4 w-4" />{t.row.openPrev}<small>{shortDate(row.prevDate, lang)}</small></button>}
          {row.nextDate && <button type="button" onClick={() => { close(); goDay(row.nextDate); }}><ArrowRight className="h-4 w-4" />{t.row.openNext}<small>{shortDate(row.nextDate, lang)}</small></button>}
          <button type="button" onClick={() => setPop({ kind: 'move', anchor: pop.anchor })}><Calendar className="h-4 w-4" />{t.row.move}</button>
          <hr />
          <button type="button" onClick={() => { close(); act.removeEntry(); }}><Trash className="h-4 w-4" />{t.row.remove}</button>
          <button type="button" className="is-danger" onClick={askDelete}><Trash className="h-4 w-4" />{t.row.removeCase}</button>
        </Popover>
      )}
    </>
  );
}
