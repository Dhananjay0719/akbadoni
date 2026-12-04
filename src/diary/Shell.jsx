// The open diary: the bar with the name, the sections, and everything that can float above the page.
import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, NavLink, useNavigate, useParams } from 'react-router-dom';
import { Alert, Bookmark, Calendar, Dots, Globe, Grid, Keyboard, LogOut, Pencil, Plus, Replay, Search } from '../components/Icons';
import LangToggle from '../components/LangToggle';
import { isDate } from '../../shared/diary.js';
import DayView from './DayView';
import HistoryDrawer from './HistoryDrawer';
import StageManager from './StageManager';
import { useDiary } from './store';
import { useT } from './text';
import { Dialog, Popover, useUi } from './ui';

const CalendarView = lazy(() => import('./CalendarView'));
const AwaitingView = lazy(() => import('./AwaitingView'));
const SearchView = lazy(() => import('./SearchView'));

const ShellContext = createContext(null);
export const useShell = () => useContext(ShellContext);

const VIEWS = ['calendar', 'awaiting', 'search'];
export const dayPath = (date, today) => (date === today ? '/diary' : `/diary/${date}`);

function NameMark({ onReplay }) {
  const { t, lang } = useT();
  return (
    <button type="button" className="d-name" onClick={onReplay} title={t.opening.replay} aria-label={`${t.full}. ${t.opening.replay}`}>
      {lang === 'hi' ? <span className="d-name-hi foil">अजय कुमार बडोनी</span> : <span className="d-name-en foil">Ajay Kumar Badoni</span>}
      <span className="d-name-sub">{t.title}</span>
    </button>
  );
}

export default function Shell({ ready, covered, username, onReplay, onSignOut }) {
  const { t } = useT();
  const { today, meta } = useDiary();
  const { ask } = useUi();
  const navigate = useNavigate();
  const rest = (useParams()['*'] || '').replace(/\/+$/, '');
  const view = VIEWS.includes(rest) ? rest : 'day';
  const date = isDate(rest) ? rest : today;
  const [menu, setMenu] = useState(null);
  const [history, setHistory] = useState('');
  const [stages, setStages] = useState(false);
  const [keys, setKeys] = useState(false);
  const [compose, setCompose] = useState(null); // { date } — open the new-case line on that page
  const main = useRef(null);
  const awaiting = meta?.overview?.overdue || 0;

  const goDay = useCallback((d, opts) => navigate(dayPath(d, today), opts), [navigate, today]);
  const startNew = useCallback(
    (d) => {
      setCompose({ date: d, at: Date.now() });
      goDay(d);
    },
    [goDay],
  );
  const shell = useMemo(
    () => ({ go: navigate, goDay, startNew, compose, clearCompose: () => setCompose(null), openHistory: setHistory, ready }),
    [navigate, goDay, startNew, compose, ready],
  );

  // Shortcuts, when nothing is being typed and nothing floats above the page.
  useEffect(() => {
    if (covered) return undefined;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      if (e.target.closest?.('input, textarea, select, [contenteditable], [role="listbox"], [role="grid"]')) return;
      if (document.querySelector('.d-dialog, .d-pop, .d-drawer')) return;
      const k = e.key.toLowerCase();
      const run = {
        t: () => navigate('/diary'),
        n: () => startNew(view === 'day' ? date : today),
        c: () => navigate('/diary/calendar'),
        '/': () => navigate('/diary/search'),
        p: () => view === 'day' && window.print(),
        '?': () => setKeys(true),
      }[k];
      if (!run) return;
      e.preventDefault();
      run();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [covered, navigate, startNew, view, date, today]);

  if (rest && !VIEWS.includes(rest) && !isDate(rest)) return <Navigate to="/diary" replace />;

  const leave = async () => {
    setMenu(null);
    const yes = await ask({ title: t.ask.signOutTitle, choices: [{ id: 'yes', label: t.ask.signOutYes }] });
    if (yes) onSignOut();
  };
  const tabs = [
    { to: date === today || view !== 'day' ? '/diary' : `/diary/${date}`, key: 'day', label: t.nav.day, Icon: Bookmark },
    { to: '/diary/calendar', key: 'calendar', label: t.nav.calendar, Icon: Calendar },
    { to: '/diary/awaiting', key: 'awaiting', label: t.nav.awaiting, short: t.nav.awaitingShort, Icon: Alert, badge: awaiting },
    { to: '/diary/search', key: 'search', label: t.nav.search, Icon: Search },
  ];
  const tab = ({ to, key, label, short, Icon, badge }, mobile) => (
    <NavLink key={key} to={to} end className={`d-tab ${view === key ? 'is-on' : ''}`} aria-current={view === key ? 'page' : undefined} data-fly={key === 'calendar' ? (mobile ? 'calendar-m' : 'calendar') : undefined}>
      <Icon className="d-tab-icon" />
      <span>{mobile && short ? short : label}</span>
      {badge ? <b className="d-badge">{badge}</b> : null}
    </NavLink>
  );

  return (
    <ShellContext.Provider value={shell}>
      <div className={`d-shell ${ready ? 'is-ready' : ''}`} inert={covered}>
        <span className="d-desk no-print" aria-hidden="true" />
        <a href="#diary" className="sr-only z-[70] bg-gold-400 px-4 py-3 text-ink-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">{t.nav.skip}</a>
        <header className="d-bar no-print">
          <NameMark onReplay={onReplay} />
          <nav aria-label={t.nav.label} className="d-tabs">{tabs.map((x) => tab(x, false))}</nav>
          <div className="d-bar-end">
            <LangToggle />
            <button type="button" className="d-icon-btn" aria-haspopup="dialog" aria-expanded={!!menu} aria-label={t.nav.more} onClick={(e) => setMenu(e.currentTarget)}>
              <Dots className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main id="diary" ref={main} tabIndex={-1} className="d-main">
          <Suspense fallback={<div className="d-wait" role="status">{t.page.loading}</div>}>
            {view === 'day' && <DayView date={date} />}
            {view === 'calendar' && <CalendarView />}
            {view === 'awaiting' && <AwaitingView />}
            {view === 'search' && <SearchView />}
          </Suspense>
        </main>

        <nav aria-label={t.nav.label} className="d-dock no-print">
          {tab(tabs[0], true)}
          {tab(tabs[1], true)}
          <button type="button" className="d-dock-new" onClick={() => startNew(view === 'day' ? date : today)} aria-label={t.page.add}><Plus className="h-6 w-6" /></button>
          {tab(tabs[2], true)}
          {tab(tabs[3], true)}
        </nav>
      </div>

      {menu && (
        <Popover anchor={menu} align="end" label={t.nav.more} className="d-menu" onClose={() => setMenu(null)}>
          {username && <p className="d-menu-who">{t.nav.signedInAs} <b>{username}</b></p>}
          <button type="button" onClick={() => { setMenu(null); setStages(true); }}><Pencil className="h-4 w-4" />{t.nav.stages}</button>
          <button type="button" onClick={() => { setMenu(null); onReplay(); }}><Replay className="h-4 w-4" />{t.opening.replay}</button>
          <button type="button" className="max-md:!hidden" onClick={() => { setMenu(null); setKeys(true); }}><Keyboard className="h-4 w-4" />{t.nav.keys}</button>
          <a href="/admin"><Grid className="h-4 w-4" />{t.nav.admin}</a>
          <a href="/"><Globe className="h-4 w-4" />{t.nav.website}</a>
          <button type="button" onClick={leave}><LogOut className="h-4 w-4" />{t.nav.signOut}</button>
        </Popover>
      )}
      {history && <HistoryDrawer caseId={history} onClose={() => setHistory('')} />}
      {stages && <StageManager onClose={() => setStages(false)} />}
      {keys && (
        <Dialog title={t.keys.title} onClose={() => setKeys(false)} actions={<button type="button" className="d-btn d-btn-ink" onClick={() => setKeys(false)}>{t.stage.done}</button>}>
          <dl className="d-keys">{t.keys.list.map(([k, v]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{v}</dd></div>)}</dl>
        </Dialog>
      )}
    </ShellContext.Provider>
  );
}
