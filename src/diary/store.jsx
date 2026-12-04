// The diary's data on this device: pages already opened are kept so that turning back is instant,
// and every change re-reads whatever pages it touched.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../admin/api';
import { todayIST } from '../../shared/diary.js';

const Ctx = createContext(null);
export const useDiary = () => useContext(Ctx);

export function DiaryProvider({ children }) {
  const [today, setToday] = useState(todayIST);
  const [meta, setMeta] = useState(null);
  const [days, setDays] = useState({}); // date → { rows, at, error }
  const [rev, setRev] = useState(0); // bumped by every change, so lists and calendars re-read
  const ranges = useRef(new Map());
  const loading = useRef(new Map());
  const daysRef = useRef(days);
  daysRef.current = days;

  // A diary left open overnight moves on to the new day.
  useEffect(() => {
    const tick = () => setToday((t) => {
      const now = todayIST();
      return now === t ? t : now;
    });
    const id = setInterval(tick, 30000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const loadMeta = useCallback(() => api.get('/diary/meta').then(setMeta).catch(() => {}), []);
  useEffect(() => {
    loadMeta();
  }, [loadMeta, today]);

  const loadDay = useCallback((date, { force = false } = {}) => {
    const have = daysRef.current[date];
    if (!force && have?.rows && Date.now() - have.at < 20000) return Promise.resolve();
    if (loading.current.has(date)) return loading.current.get(date);
    const p = api
      .get(`/diary/day/${date}`)
      .then((r) => setDays((d) => ({ ...d, [date]: { rows: r.rows, at: Date.now() } })))
      .catch((e) => setDays((d) => ({ ...d, [date]: { ...d[date], error: e, at: Date.now() } })))
      .finally(() => loading.current.delete(date));
    loading.current.set(date, p);
    return p;
  }, []);

  const changed = useCallback(
    (dates) => {
      ranges.current.clear();
      setRev((n) => n + 1);
      loadMeta();
      return Promise.all((dates || []).filter((d) => daysRef.current[d]).map((d) => loadDay(d, { force: true })));
    },
    [loadDay, loadMeta],
  );

  // Coming back to this tab: another device may have written in the diary meanwhile.
  useEffect(() => {
    const back = () => {
      if (document.visibilityState !== 'visible') return;
      const stale = Object.entries(daysRef.current).filter(([, v]) => Date.now() - v.at > 20000).map(([d]) => d);
      if (stale.length) {
        setDays((d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, { ...v, at: stale.includes(k) ? 0 : v.at }])));
        ranges.current.clear();
        setRev((n) => n + 1);
        loadMeta();
      }
    };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [loadMeta]);

  const save = useCallback(
    async (id, patch) => {
      const r = await api.patch(`/diary/entries/${id}`, patch);
      setDays((d) => {
        const day = d[r.entry.date];
        if (!day?.rows) return d;
        return { ...d, [r.entry.date]: { ...day, rows: day.rows.map((x) => (x.id === id ? { ...x, ...r.entry } : x)) } };
      });
      changed(r.dates);
      return r;
    },
    [changed],
  );
  const create = useCallback(
    async (input) => {
      const r = await api.post('/diary/entries', input);
      await changed(r.dates);
      return r;
    },
    [changed],
  );
  const remove = useCallback(
    async (id, scope) => {
      const r = await api.del(`/diary/entries/${id}?scope=${scope}`);
      await changed(r.dates);
      return r;
    },
    [changed],
  );
  const saveStages = useCallback(async (list) => {
    const stages = await api.put('/diary/stages', { stages: list });
    setMeta((m) => (m ? { ...m, stages } : m));
    return stages;
  }, []);
  const loadRange = useCallback(async (from, to, detail) => {
    const key = `${from}|${to}|${detail ? 1 : 0}`;
    if (!ranges.current.has(key)) {
      const p = api.get(`/diary/range?from=${from}&to=${to}${detail ? '&detail=1' : ''}`).then((r) => r.days);
      ranges.current.set(key, p);
      p.catch(() => ranges.current.delete(key));
    }
    return ranges.current.get(key);
  }, []);

  const value = useMemo(
    () => ({ today, meta, days, rev, loadDay, loadRange, loadMeta, save, create, remove, saveStages, changed }),
    [today, meta, days, rev, loadDay, loadRange, loadMeta, save, create, remove, saveStages, changed],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Rows of one page. Shows what is already known at once and re-reads in the background. */
export function useDay(date) {
  const { days, loadDay, rev } = useDiary();
  useEffect(() => {
    loadDay(date);
  }, [date, loadDay, rev]);
  const d = days[date];
  return { rows: d?.rows || null, error: !d?.rows && d?.error ? d.error : null, retry: () => loadDay(date, { force: true }) };
}

/** Counts (and, with `detail`, the first few cases) for a span of dates. */
export function useRange(from, to, detail = false) {
  const { loadRange, rev } = useDiary();
  const [state, setState] = useState({ key: '', days: {} });
  const key = `${from}|${to}`;
  useEffect(() => {
    let alive = true;
    loadRange(from, to, detail)
      .then((d) => alive && setState({ key: `${from}|${to}`, days: d }))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [from, to, detail, loadRange, rev]);
  return state.key === key || Object.keys(state.days).length ? state.days : {};
}
