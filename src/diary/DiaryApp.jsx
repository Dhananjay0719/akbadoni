// The private case diary. Nothing here is fetched until the advocate has signed in, and the server
// answers only his account.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft } from '../components/Icons';
import LangToggle from '../components/LangToggle';
import { usePageMeta } from '../lib/hooks';
import { holdScroll } from '../lib/smooth';
import { todayIST } from '../../shared/diary.js';
import { api, setUnauthorizedHandler } from '../admin/api';
import LoginForm from '../admin/Login';
import BookScene from './BookScene';
import Shell from './Shell';
import { DiaryProvider } from './store';
import { useT } from './text';
import { UiProvider } from './ui';
import '../styles/diary.css';

const KEY = 'akb.diary.opened';
const lastOpened = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return '';
  }
};

export default function DiaryApp() {
  const { t } = useT();
  const [phase, setPhase] = useState('checking'); // checking → (login) → opening → open
  const [session, setSession] = useState({ configured: true, username: '' });
  const [notice, setNotice] = useState('');
  const [run, setRun] = useState({ id: 0, full: false });
  const [arrived, setArrived] = useState(false);
  const scene = useRef(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  usePageMeta(t.full);

  // The whole page belongs to the diary, and search engines are told to stay away.
  useEffect(() => {
    document.documentElement.classList.add('in-diary');
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow, noarchive';
    document.head.append(meta);
    return () => {
      document.documentElement.classList.remove('in-diary');
      meta.remove();
    };
  }, []);

  /** The full ceremony on the day's first opening; a short one after that. */
  const begin = useCallback((full = lastOpened() !== todayIST()) => {
    setArrived(false);
    setRun((r) => ({ id: r.id + 1, full }));
    setPhase('opening');
    try {
      localStorage.setItem(KEY, todayIST());
    } catch {
      /* storage unavailable: the full opening simply plays again */
    }
  }, []);

  useEffect(() => {
    let alive = true;
    setUnauthorizedHandler(() => {
      if (phaseRef.current === 'login' || phaseRef.current === 'checking') return;
      setNotice('expired');
      setPhase('login');
    });
    api
      .get('/session')
      .then((s) => {
        if (!alive) return;
        setSession(s);
        if (s.authenticated) begin();
        else setPhase('login');
      })
      .catch((e) => {
        if (!alive) return;
        setNotice(e.code === 'offline' ? 'offline' : '');
        setPhase('login');
      });
    return () => {
      alive = false;
      setUnauthorizedHandler(() => {});
    };
  }, [begin]);

  // Play the opening, then hand over to the page.
  useEffect(() => {
    if (phase !== 'opening') return undefined;
    let alive = true;
    const release = holdScroll();
    const finish = () => {
      if (!alive) return;
      setArrived(true);
      setPhase('open');
    };
    const fonts = document.fonts?.load ? Promise.all([document.fonts.load('500 40px "Bodoni Moda"'), document.fonts.load('400 16px Newsreader')]) : Promise.resolve();
    Promise.race([fonts, new Promise((r) => setTimeout(r, 500))]).then(() => {
      if (!alive || !scene.current) return;
      scene.current.open({ full: run.full, target: () => document.querySelector('[data-sheet]'), onArrive: () => alive && setArrived(true) }).then(finish);
    });
    const skip = (e) => {
      if (e.type === 'keydown' && (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Shift')) return;
      e.preventDefault();
      setArrived(true);
      scene.current?.skip().then(finish);
    };
    window.addEventListener('keydown', skip);
    return () => {
      alive = false;
      release();
      window.removeEventListener('keydown', skip);
    };
  }, [phase, run]);

  const signOut = async () => {
    await api.post('/logout').catch(() => {});
    setNotice('');
    setPhase('login');
  };

  const skip = () => {
    if (phase !== 'opening') return;
    setArrived(true);
    scene.current?.skip().then(() => setPhase('open'));
  };
  const inside = phase === 'opening' || phase === 'open';
  return (
    <>
      {inside && (
        <UiProvider>
          <DiaryProvider>
            <Shell ready={arrived} covered={phase === 'opening'} username={session.username} onReplay={() => begin(true)} onSignOut={signOut} />
          </DiaryProvider>
        </UiProvider>
      )}
      {phase !== 'open' && <BookScene ref={scene} today={todayIST()} posed={phase} onSkip={skip} />}
      {phase === 'opening' && (
        <div className="opening-bar">
          <p className="sr-only" role="status">{t.opening.label}</p>
          <button type="button" onClick={skip}>{t.opening.skip}</button>
        </div>
      )}
      {phase === 'login' && (
        <>
          <div className="gate-bar">
            <a href="/"><ArrowLeft className="h-4 w-4" />{t.login.back}</a>
            <LangToggle />
          </div>
          <main className="gate">
            <LoginForm
              configured={session.configured !== false}
              notice={notice ? t.login[notice] : ''}
              onLogin={(username) => {
                setSession({ authenticated: true, configured: true, username });
                setNotice('');
                begin();
              }}
            />
          </main>
        </>
      )}
    </>
  );
}
