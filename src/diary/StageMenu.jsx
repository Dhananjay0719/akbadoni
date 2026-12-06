// The Stage dropdown: the standard stages (shared/diary.js), any the advocate adds, and Resolved.
import { useRef, useState } from 'react';
import { Check, Plus } from '../components/Icons';
import { DEFAULT_STAGES, LIMITS, RESOLVED, canonicalStage } from '../../shared/diary.js';
import { useDiary } from './store';
import { errorText, stageName, stageTone, useT } from './text';
import { Popover, useUi } from './ui';

export function StageTag({ stage }) {
  const { t } = useT();
  return <span className={`d-stage tone-${stageTone(stage)}`}>{stageName(t, stage)}</span>;
}

export default function StageMenu({ anchor, value, label, onPick, onClose }) {
  const { t, lang } = useT();
  const { meta, saveStages } = useDiary();
  const { toast } = useUi();
  const stages = meta?.stages || DEFAULT_STAGES;
  const list = stages.includes(value) || !value ? stages : [...stages.slice(0, -1), value, RESOLVED];
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const box = useRef(null);

  const onKey = (e) => {
    const items = [...box.current.querySelectorAll('[role="option"]')];
    const i = items.indexOf(document.activeElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      items[(to + items.length) % items.length]?.focus();
      return;
    }
    if (e.key.length === 1 && /\S/.test(e.key)) {
      const hit = items.find((x, k) => k > i && x.dataset.name.toLowerCase().startsWith(e.key.toLowerCase())) || items.find((x) => x.dataset.name.toLowerCase().startsWith(e.key.toLowerCase()));
      hit?.focus();
    }
  };

  async function add(e) {
    e.preventDefault();
    const clean = canonicalStage(name);
    if (!clean || busy) return;
    const had = stages.find((s) => s.toLowerCase() === clean.toLowerCase());
    if (had) {
      onPick(had);
      return;
    }
    setBusy(true);
    try {
      const next = await saveStages([...stages, clean]);
      onPick(next.find((s) => s.toLowerCase() === clean.toLowerCase()) || clean);
    } catch (x) {
      setBusy(false);
      toast(errorText(t, lang, x), { error: true });
    }
  }

  return (
    <Popover anchor={anchor} label={label || t.stage.choose} className="d-stages" onClose={onClose}>
      <p className="d-pop-title">{t.stage.choose}</p>
      <ul ref={box} role="listbox" aria-label={label || t.stage.choose} onKeyDown={onKey}>
        {list.map((s) => (
          <li
            key={s}
            role="option"
            tabIndex={s === value ? 0 : -1}
            data-autofocus={s === (value || list[0]) ? '' : undefined}
            data-name={stageName(t, s)}
            aria-selected={s === value}
            className={`tone-${stageTone(s)} ${s === RESOLVED ? 'is-last' : ''}`}
            onClick={() => onPick(s)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              onPick(s);
            }}
          >
            <i aria-hidden="true" />
            <span>{stageName(t, s)}</span>
            {s === value && <Check className="h-4 w-4" />}
          </li>
        ))}
      </ul>
      {adding ? (
        <form className="d-stage-new" onSubmit={add}>
          <label className="sr-only" htmlFor="d-stage-new">{t.stage.newLabel}</label>
          <input id="d-stage-new" autoFocus maxLength={LIMITS.stage} value={name} placeholder={t.stage.newHint} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="d-btn d-btn-ink" disabled={busy || !name.trim()}>{t.stage.save}</button>
        </form>
      ) : (
        <button type="button" className="d-stage-add" onClick={() => setAdding(true)}><Plus className="h-4 w-4" />{t.stage.add}</button>
      )}
    </Popover>
  );
}
