// Writing a new line. A case already in the diary is offered as its number or party is typed, so
// that its earlier date and details are carried over instead of being written twice.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronDown, Close } from '../components/Icons';
import { gsap, reducedMotion } from '../lib/motion';
import { LIMITS, RESOLVED, addDays } from '../../shared/diary.js';
import { api } from '../admin/api';
import Combo from './Combo';
import DatePicker from './DatePicker';
import StageMenu, { StageTag } from './StageMenu';
import { useDiary } from './store';
import { dmy, errorText, shortDate, stageName, useT } from './text';
import { useUi } from './ui';

export const BLANK = { court: '', caseNo: '', party: '', section: '', stage: 'Appearance', prevDate: '', nextDate: '', caseId: '', lastDate: '' };

function useCaseSuggestions(q, onPage, skip) {
  const [hits, setHits] = useState([]);
  useEffect(() => {
    const term = q.trim();
    if (skip || term.length < 2) {
      setHits([]);
      return undefined;
    }
    let alive = true;
    const id = setTimeout(() => {
      api
        .get(`/diary/search?q=${encodeURIComponent(term)}`)
        .then((rows) => alive && setHits(rows.filter((r) => r.stage !== RESOLVED && !onPage.has(r.caseId)).slice(0, 5)))
        .catch(() => {});
    }, 220);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [q, skip, onPage]);
  return hits;
}

export default function NewEntry({ date, no, draft, setDraft, rows, onDone, onCancel }) {
  const { t, lang } = useT();
  const { meta, create, today } = useDiary();
  const { toast, ask } = useUi();
  const [pop, setPop] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [asking, setAsking] = useState('caseNo');
  const tr = useRef(null);
  const first = useRef(null);
  const party = useRef(null);
  const formId = `new-${date}`;
  const C = t.columns;
  const onPage = useMemo(() => new Set(rows.map((r) => r.caseId)), [rows]);
  const set = (patch) => {
    setError('');
    setDraft({ ...draft, ...patch });
  };
  const found = useCaseSuggestions(draft[asking], onPage, !!draft.caseId);
  const cases = found.map((r) => ({
    key: r.caseId,
    title: [r.caseNo, r.party].filter(Boolean).join(' — '),
    sub: [r.court, stageName(t, r.stage), shortDate(r.date, lang)].filter(Boolean).join(' · '),
    row: r,
  }));
  const courts = useMemo(() => {
    const q = draft.court.trim().toLowerCase();
    return (meta?.courts || []).filter((x) => x.toLowerCase() !== q && (!q || x.toLowerCase().includes(q))).slice(0, 6).map((x) => ({ key: x, title: x }));
  }, [meta, draft.court]);

  useEffect(() => {
    const el = tr.current;
    el.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
    // On a phone the party's name is the first field of the slip.
    (window.matchMedia('(max-width: 999px)').matches ? party : first).current?.focus({ preventScroll: true });
    if (reducedMotion()) return undefined;
    const a = gsap.from(el, { opacity: 0, y: -8, duration: 0.5, clearProps: 'all' });
    return () => a.revert();
  }, []);

  const continueCase = (o) => set({ caseId: o.row.caseId, court: o.row.court, caseNo: o.row.caseNo, party: o.row.party, section: o.row.section || '', stage: o.row.stage, lastDate: o.row.date, prevDate: o.row.date < date ? o.row.date : '' });

  async function submit(extra = {}) {
    setBusy(true);
    setError('');
    const body = {
      date,
      court: draft.court,
      caseNo: draft.caseNo,
      party: draft.party,
      section: draft.section,
      stage: draft.stage,
      nextDate: draft.nextDate,
      ...(draft.caseId ? { caseId: draft.caseId } : { prevDate: draft.prevDate }),
      ...extra,
    };
    try {
      const r = await create(body);
      toast(draft.nextDate ? t.form.addedNext(shortDate(draft.nextDate, lang)) : t.form.added);
      onDone(r.entry);
    } catch (e) {
      if (e.code === 'duplicate') {
        const d = e.details;
        const pick = await ask({
          title: t.ask.dupTitle,
          text: t.ask.dupText({ ...d, date: shortDate(d.date, lang), stage: stageName(t, d.stage) }),
          choices: [
            { id: 'new', label: t.ask.dupNew, tone: 'soft' },
            { id: 'same', label: t.ask.dupContinue },
          ],
        });
        if (pick === 'same') return submit({ caseId: d.caseId, prevDate: undefined });
        if (pick === 'new') return submit({ allowDuplicate: true });
      } else {
        setError(errorText(t, lang, e));
      }
    } finally {
      setBusy(false);
    }
    return undefined;
  }

  const onSubmit = (e) => {
    e.preventDefault();
    if (busy) return;
    if (!draft.party.trim() && !draft.caseNo.trim()) {
      setError(t.form.needName);
      return;
    }
    submit();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') {
      // Never throws away words already typed: only an empty line closes.
      e.preventDefault();
      e.stopPropagation();
      if (!['court', 'caseNo', 'party', 'section', 'prevDate', 'nextDate', 'caseId'].some((k) => draft[k])) onCancel();
    } else if (e.key === 'Enter' && e.target.matches('input')) {
      // Enter in any field of the line writes it (the inputs sit outside the form element).
      if (!e.defaultPrevented) onSubmit(e);
    }
  };
  const resolved = draft.stage === RESOLVED;
  const errId = `${formId}-error`;

  return (
    <>
      <tr ref={tr} role="row" className="d-row d-new" onKeyDown={onKey}>
        <td role="cell" className="c-no"><b>{no}</b></td>
        <td role="cell" className="c-prev" data-label={C.prev}>
          {draft.caseId ? (
            <span className="d-date is-fixed" title={t.row.prevLocked}>{draft.prevDate ? dmy(draft.prevDate) : '—'}</span>
          ) : (
            <button type="button" className={`d-date ${draft.prevDate ? '' : 'is-empty'}`} aria-haspopup="dialog" aria-label={draft.prevDate ? `${C.prev}: ${shortDate(draft.prevDate, lang)}` : t.date.pickPrev} onClick={(e) => setPop({ kind: 'prev', anchor: e.currentTarget })}>
              {draft.prevDate ? dmy(draft.prevDate) : t.row.addPrev}
            </button>
          )}
        </td>
        <td role="cell" className="c-court" data-label={C.court}>
          <Combo inputRef={first} label={C.court} placeholder={t.form.courtHint} maxLength={LIMITS.court} value={draft.court} onChange={(v) => set({ court: v })} options={courts} onChoose={(o) => set({ court: o.title })} />
        </td>
        <td role="cell" className="c-case" data-label={C.caseNo}>
          <Combo label={C.caseNo} placeholder={t.form.caseHint} maxLength={LIMITS.caseNo} value={draft.caseNo} heading={t.form.existing} onChange={(v) => { setAsking('caseNo'); set({ caseNo: v }); }} options={asking === 'caseNo' ? cases : []} onChoose={continueCase} invalid={!!error} describedBy={error ? errId : undefined} />
        </td>
        <td role="cell" className="c-party" data-label={C.party}>
          <Combo inputRef={party} label={C.party} placeholder={t.form.partyHint} maxLength={LIMITS.party} value={draft.party} heading={t.form.existing} onChange={(v) => { setAsking('party'); set({ party: v }); }} options={asking === 'party' ? cases : []} onChoose={continueCase} invalid={!!error} describedBy={error ? errId : undefined} />
        </td>
        <td role="cell" className="c-section" data-label={C.section}>
          <Combo label={C.section} placeholder={t.form.sectionHint} maxLength={LIMITS.section} value={draft.section} onChange={(v) => set({ section: v })} options={[]} />
        </td>
        <td role="cell" className="c-stage" data-label={C.stage}>
          <button type="button" className="d-stage-btn" aria-haspopup="dialog" aria-label={`${C.stage}: ${stageName(t, draft.stage)}`} onClick={(e) => setPop({ kind: 'stage', anchor: e.currentTarget })}>
            <StageTag stage={draft.stage} /><ChevronDown className="h-4 w-4" />
          </button>
        </td>
        <td role="cell" className="c-next" data-label={C.next}>
          {resolved ? <span className="d-date is-fixed">{t.row.noNext}</span> : (
            <button type="button" className={draft.nextDate ? 'd-date d-date-next' : 'd-give'} aria-haspopup="dialog" aria-label={draft.nextDate ? `${C.next}: ${shortDate(draft.nextDate, lang)}` : t.row.give} onClick={(e) => setPop({ kind: 'next', anchor: e.currentTarget })}>
              {draft.nextDate ? dmy(draft.nextDate) : <><Calendar className="h-4 w-4" />{t.row.give}</>}
            </button>
          )}
        </td>
        <td role="cell" className="c-menu">
          <button type="button" className="d-icon-btn" onClick={onCancel} aria-label={t.form.cancel}><Close className="h-5 w-5" /></button>
        </td>
      </tr>
      <tr role="row" className="d-new-foot">
        <td role="cell" colSpan={9}>
          <form id={formId} onSubmit={onSubmit}>
            <div className="d-new-note">
              {draft.caseId && (
                <p>{t.form.continuing(draft.lastDate ? shortDate(draft.lastDate, lang) : '')} <button type="button" onClick={() => set({ caseId: '', lastDate: '', prevDate: '' })}>{t.form.unlink}</button></p>
              )}
              {error && <p id={errId} className="is-error" role="alert">{error}</p>}
            </div>
            <button type="button" className="d-btn d-btn-plain" onClick={onCancel}>{t.form.cancel}</button>
            <button type="submit" className="d-btn d-btn-ink" disabled={busy}>{busy ? t.form.saving : t.form.save}</button>
          </form>
        </td>
      </tr>
      {pop?.kind === 'stage' && <StageMenu anchor={pop.anchor} value={draft.stage} onClose={() => setPop(null)} onPick={(s) => { setPop(null); set(s === RESOLVED ? { stage: s, nextDate: '' } : { stage: s }); }} />}
      {pop?.kind === 'next' && <DatePicker anchor={pop.anchor} align="end" quick title={t.date.pickNext} value={draft.nextDate} base={date > today ? date : today > date ? today : date} min={addDays(date, 1)} onClose={() => setPop(null)} onPick={(d) => { setPop(null); set({ nextDate: d }); }} onClear={() => { setPop(null); set({ nextDate: '' }); }} />}
      {pop?.kind === 'prev' && <DatePicker anchor={pop.anchor} align="start" title={t.date.pickPrev} value={draft.prevDate} base={addDays(date, -1)} max={addDays(date, -1)} onClose={() => setPop(null)} onPick={(d) => { setPop(null); set({ prevDate: d }); }} onClear={() => { setPop(null); set({ prevDate: '' }); }} />}
    </>
  );
}
