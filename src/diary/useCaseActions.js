// Everything that can be done to a line of the diary, with its confirmations and messages.
import { useCallback, useRef, useState } from 'react';
import { RESOLVED } from '../../shared/diary.js';
import { flySlip } from './fly';
import { useShell } from './Shell';
import { useDiary } from './store';
import { errorText, shortDate, stageName, useT } from './text';
import { useUi } from './ui';

export function useCaseActions(row, { rowRef, total = 0 } = {}) {
  const { t, lang } = useT();
  const { save, remove } = useDiary();
  const { ask, toast } = useUi();
  const { goDay } = useShell();
  const [opt, setOpt] = useState(null); // shown at once, before the server has answered
  const [state, setState] = useState(''); // '' | saving | saved | failed
  const timer = useRef(0);
  const who = row.party || row.caseNo || t.row.untitled;

  const mark = useCallback((s) => {
    clearTimeout(timer.current);
    setState(s);
    if (s === 'saved') timer.current = setTimeout(() => setState(''), 1600);
  }, []);

  const change = useCallback(
    async (patch, { force = false, quiet = false } = {}) => {
      if (!quiet) setOpt(patch);
      mark('saving');
      try {
        const r = await save(row.id, force ? { ...patch, force: true } : patch);
        setOpt(null);
        mark('saved');
        return r;
      } catch (e) {
        setOpt(null);
        if (e.code === 'confirm') {
          mark('');
          const dates = (e.details?.dates || []).map((d) => shortDate(d, lang)).join(', ');
          const resolving = patch.stage === RESOLVED;
          const yes = await ask({
            title: resolving ? t.ask.resolveTitle : t.ask.clearTitle,
            text: resolving ? t.ask.resolveText(dates) : t.ask.clearText(dates),
            choices: [{ id: 'yes', label: resolving ? t.ask.resolveYes : t.ask.clearYes, tone: 'danger' }],
          });
          return yes ? change(patch, { force: true }) : null;
        }
        mark('failed');
        toast(errorText(t, lang, e), { error: true });
        return null;
      }
    },
    [row.id, save, mark, ask, toast, t, lang],
  );

  return {
    row: opt ? { ...row, ...opt } : row,
    state,
    who,
    /** Text columns. Resolves to true when the words were accepted. */
    write: async (key, value) => !!(await change({ [key]: value }, { quiet: true })),
    setStage: async (stage) => {
      if (stage === row.stage) return;
      const was = row.stage;
      const r = await change({ stage });
      if (!r) return;
      if (stage === RESOLVED) toast(t.resolvedToast);
      else if (was === RESOLVED) toast(t.reopened);
      else toast(t.stage.saved(stageName(t, stage)));
    },
    setNext: async (date) => {
      if (date === row.nextDate) return;
      const r = await change({ nextDate: date });
      if (!r) return;
      const label = shortDate(date, lang);
      flySlip(rowRef?.current, date, { party: who, label });
      toast(t.carried(label), { action: { label: t.carriedView, run: () => goDay(date) } });
    },
    clearNext: async () => {
      if (await change({ nextDate: '' })) toast(t.cleared);
    },
    setPrev: (date) => change({ prevDate: date }),
    moveTo: async (date) => {
      if (date === row.date) return;
      const r = await change({ date });
      if (r) toast(t.moved(shortDate(date, lang)), { action: { label: t.carriedView, run: () => goDay(date) } });
    },
    removeEntry: async () => {
      const yes = await ask({ title: t.ask.removeTitle, text: t.ask.removeText(who, shortDate(row.date, lang)), choices: [{ id: 'yes', label: t.ask.removeYes, tone: 'danger' }] });
      if (!yes) return;
      try {
        await remove(row.id, 'entry');
        toast(t.removed);
      } catch (e) {
        toast(errorText(t, lang, e), { error: true });
      }
    },
    removeCase: async (n = total) => {
      const yes = await ask({ title: t.ask.removeCaseTitle, text: t.ask.removeCaseText(who, n), choices: [{ id: 'yes', label: t.ask.removeCaseYes, tone: 'danger' }] });
      if (!yes) return;
      try {
        await remove(row.id, 'case');
        toast(t.removedCase);
      } catch (e) {
        toast(errorText(t, lang, e), { error: true });
      }
    },
  };
}
