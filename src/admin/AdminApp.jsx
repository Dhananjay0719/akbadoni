// Administration of the public website. One account: the advocate's own e-mail address.
import { useCallback, useEffect, useState } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import Guilloche from '../components/Guilloche';
import { ArrowLeft, ArrowUpRight, Camera, Close, Gavel, Globe, Grid, LogOut, Mail, Menu, Quote, Screen, Settings as Cog } from '../components/Icons';
import LangToggle from '../components/LangToggle';
import { usePageMeta } from '../lib/hooks';
import { useSite } from '../lib/site';
import { useT } from '../diary/text';
import { api, setUnauthorizedHandler } from './api';
import { Notice } from './controls';
import CollectionAdmin from './CollectionAdmin';
import { galleryConfig, judgementsConfig, mediaConfig, testimonialsConfig } from './collections';
import LoginForm from './Login';
import { Dashboard, Enquiries, Settings } from './pages';
import './admin.css';

const NAV = [
  { to: '/admin', label: 'Dashboard', Icon: Grid, end: true },
  { to: '/admin/judgements', label: 'Judgements', Icon: Gavel },
  { to: '/admin/media', label: 'Media', Icon: Screen },
  { to: '/admin/testimonials', label: 'Testimonials', Icon: Quote },
  { to: '/admin/gallery', label: 'Gallery', Icon: Camera },
  { to: '/admin/enquiries', label: 'Enquiries', Icon: Mail },
  { to: '/admin/settings', label: 'Site settings', Icon: Cog },
];

function Gate({ configured, notice, onLogin }) {
  const { t } = useT();
  return (
    <div className="adm-gate">
      <div className="adm-gate-seal animate-spin-slow" aria-hidden="true"><Guilloche preset="rosette" opacity={0.42} width={0.5} className="w-full" /></div>
      <div className="adm-gate-bar">
        <a href="/"><ArrowLeft className="h-4 w-4" />{t.login.back}</a>
        <LangToggle />
      </div>
      <main className="adm-gate-main">
        <p className="adm-name foil" lang="en">Ajay Kumar Badoni</p>
        <LoginForm variant="admin" configured={configured} notice={notice} onLogin={onLogin} />
      </main>
    </div>
  );
}

export default function AdminApp() {
  usePageMeta('Website administration');
  const { t } = useT();
  const { refresh } = useSite();
  const { pathname } = useLocation();
  const [session, setSession] = useState(null);
  const [notice, setNotice] = useState('');
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    let alive = true;
    setUnauthorizedHandler(() =>
      setSession((s) => {
        if (s?.authenticated) setNotice('expired');
        return { configured: true, ...s, authenticated: false };
      }),
    );
    api
      .get('/session')
      .then((s) => alive && setSession(s))
      .catch(() => alive && setSession({ authenticated: false, configured: true }));
    return () => {
      alive = false;
      setUnauthorizedHandler(() => {});
    };
  }, []);

  const logout = useCallback(async () => {
    await api.post('/logout').catch(() => {});
    refresh();
    setNotice('');
    setSession({ authenticated: false, configured: true });
  }, [refresh]);

  if (!session) return <div className="adm-gate" />;
  if (!session.authenticated) {
    return <Gate configured={session.configured !== false} notice={notice ? t.login[notice] : ''} onLogin={(username) => setSession({ authenticated: true, configured: true, username })} />;
  }

  return (
    <div className="adm">
      <a href="#adm-main" className="sr-only z-[70] bg-gold-400 px-4 py-3 text-ink-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <aside className="adm-side">
        <div className="adm-brand">
          <a href="/" title="View the website">
            <span className="adm-name foil" lang="en">Ajay Kumar Badoni</span>
            <span className="adm-name-sub">Website administration</span>
          </a>
          <button type="button" className="adm-menu-btn" aria-expanded={menu} aria-controls="adm-nav" aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu((m) => !m)}>
            {menu ? <Close className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        <nav id="adm-nav" aria-label="Administration" className={`adm-nav ${menu ? 'is-open' : ''}`}>
          <a href="/diary" className="adm-diary">
            <i aria-hidden="true" />
            <span><b>Case Diary</b><small>Private — open the diary</small></span>
            <ArrowUpRight className="h-4 w-4" />
          </a>
          <ul>
            {NAV.map(({ to, label, Icon, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} onClick={() => setMenu(false)} className={({ isActive }) => `adm-link ${isActive ? 'is-on' : ''}`}>
                  <Icon className="h-[1.15rem] w-[1.15rem]" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="adm-foot">
            <p>Signed in as <b>{session.username}</b></p>
            <a href="/" target="_blank" rel="noopener" className="adm-link"><Globe className="h-[1.15rem] w-[1.15rem]" />View website</a>
            <button type="button" onClick={logout} className="adm-link"><LogOut className="h-[1.15rem] w-[1.15rem]" />Sign out</button>
          </div>
        </nav>
      </aside>
      <main id="adm-main" tabIndex={-1} className="adm-main">
        <div key={pathname} className="adm-page">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="judgements" element={<CollectionAdmin key="judgements" config={judgementsConfig} />} />
            <Route path="media" element={<CollectionAdmin key="media" config={mediaConfig} />} />
            <Route path="testimonials" element={<CollectionAdmin key="testimonials" config={testimonialsConfig} />} />
            <Route path="gallery" element={<CollectionAdmin key="gallery" config={galleryConfig} />} />
            <Route path="enquiries" element={<Enquiries />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Notice tone="error">Page not found.</Notice>} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
