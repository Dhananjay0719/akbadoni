import { useState } from 'react';
import { Plus, Trash } from '../components/Icons';
import { DEFAULT_STAGES, LIMITS, canonicalStage } from '../../shared/diary.js';
import { StageTag } from './StageMenu';
import { useDiary } from './store';
import { errorText, stageName, useT } from './text';
import { Dialog, useUi } from './ui';

/** Stages can be added and taken away; the standard ones always stay. */
export default function StageManager({ onClose }) {
  const { t, lang } = useT();
  const { meta, saveStages } = useDiary();
  const { toast } = useUi();
  const stages = meta?.stages || DEFAULT_STAGES;
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(next) {
    setBusy(true);
    try {
      await saveStages(next);
      setName('');
    } catch (e) {
      toast(errorText(t, lang, e), { error: true });
    } finally {
      setBusy(false);
    }
  }
  const clean = canonicalStage(name);
  const exists = stages.some((s) => s.toLowerCase() === clean.toLowerCase());
  return (
    <Dialog title={t.stage.manage} onClose={onClose} actions={<button type="button" className="d-btn d-btn-ink" onClick={onClose}>{t.stage.done}</button>}>
      <p>{t.stage.manageText}</p>
      <ul className="d-stage-list">
        {stages.map((s) => (
          <li key={s}>
            <StageTag stage={s} />
            {!DEFAULT_STAGES.includes(s) && (
              <button type="button" className="d-icon-btn" disabled={busy} aria-label={t.stage.remove(stageName(t, s))} title={t.stage.remove(stageName(t, s))} onClick={() => save(stages.filter((x) => x !== s))}><Trash className="h-4 w-4" /></button>
            )}
          </li>
        ))}
      </ul>
      <form
        className="d-stage-new"
        onSubmit={(e) => {
          e.preventDefault();
          if (clean && !exists) save([...stages, clean]);
        }}
      >
        <label className="sr-only" htmlFor="d-stage-more">{t.stage.newLabel}</label>
        <input id="d-stage-more" value={name} maxLength={LIMITS.stage} placeholder={t.stage.newHint} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="d-btn d-btn-line" disabled={busy || !clean || exists}><Plus className="h-4 w-4" />{t.stage.save}</button>
      </form>
      <p className="d-fine">{exists && clean ? t.stage.exists : t.stage.removed}</p>
    </Dialog>
  );
}
