// Sign-in shared by the case diary and the website administration. Only the advocate's own
// e-mail address is accepted (checked by the server).
import { useEffect, useId, useRef, useState } from 'react';
import { Eye, EyeOff, Lock } from '../components/Icons';
import { gsap, reducedMotion } from '../lib/motion';
import { useT } from '../diary/text';
import { api } from './api';
import './login.css';

export default function LoginForm({ variant = 'diary', configured = true, notice = '', onLogin }) {
  const { t } = useT();
  const L = t.login;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const plate = useRef(null);
  const first = useRef(null);
  const id = useId();

  useEffect(() => {
    if (window.matchMedia('(hover: hover)').matches) first.current?.focus({ preventScroll: true });
  }, []);

  const message = (x) => {
    if (x.code === 'offline') return L.offline;
    if (x.status === 401) return L.wrong;
    if (x.status === 429) return L.tooMany;
    if (x.status === 503) return L.notConfigured;
    return x.message;
  };

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const r = await api.post('/login', { email, password, remember });
      setUnlocked(true);
      setTimeout(() => onLogin(r.username), reducedMotion() ? 0 : 620);
    } catch (x) {
      setBusy(false);
      setError(message(x));
      if (!reducedMotion()) gsap.fromTo(plate.current, { x: 0 }, { keyframes: { x: [0, -9, 8, -6, 4, -2, 0] }, duration: 0.5, ease: 'none' });
    }
  }

  const capsOn = (e) => setCaps(!!e.getModifierState?.('CapsLock'));
  return (
    <form ref={plate} onSubmit={submit} className={`lockplate ${unlocked ? 'is-unlocked' : ''}`} noValidate={false}>
      <i className="screw" /><i className="screw" /><i className="screw" /><i className="screw" />
      <span className="lock-escutcheon" aria-hidden="true">
        <svg viewBox="0 0 60 74">
          <path className="lock-shackle" d="M17 36V23a13 13 0 0 1 26 0v13" />
          <rect x="8" y="34" width="44" height="36" rx="5" className="lock-body" />
          <g className="lock-keyhole"><circle cx="30" cy="48" r="5" /><path d="M28 50h4l2 11h-8z" /></g>
        </svg>
      </span>
      <p className="eyebrow mt-4 text-gold-400">{L.eyebrow}</p>
      <h1 className="mt-2 font-display text-[2.1rem] leading-tight text-ivory-50">{variant === 'diary' ? L.title : L.adminTitle}</h1>
      <p className="mt-2 text-[0.98rem] leading-relaxed text-ivory-100/70">{variant === 'diary' ? L.intro : L.adminIntro}</p>

      {!configured && <p className="lock-note is-error" role="alert">{L.notConfigured}</p>}
      {notice && configured && <p className="lock-note">{notice}</p>}

      <div className="mt-6">
        <label htmlFor={`${id}e`} className="lock-label">{L.email}</label>
        <input ref={first} id={`${id}e`} name="email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck="false" required className="lock-field" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="mt-4">
        <label htmlFor={`${id}p`} className="lock-label">{L.password}</label>
        <div className="relative">
          <input id={`${id}p`} name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required className="lock-field !pr-12" value={password} onChange={(e) => setPassword(e.target.value)} onKeyUp={capsOn} onKeyDown={capsOn} onBlur={() => setCaps(false)} />
          <button type="button" className="lock-eye" onClick={() => setShow((v) => !v)} aria-label={show ? L.hide : L.show} aria-pressed={show}>
            {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
        {caps && <p className="mt-1.5 text-sm text-gold-300">{L.caps}</p>}
      </div>
      <label className="mt-4 flex min-h-[2.75rem] cursor-pointer items-center gap-3 text-[0.96rem] text-ivory-100/80">
        <input type="checkbox" className="lock-check" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        {L.remember}
      </label>
      <div aria-live="assertive">{error && <p className="lock-note is-error">{error}</p>}</div>
      <button type="submit" disabled={busy} className="btn-gold mt-4 w-full">
        <Lock className="h-4 w-4" />
        {busy ? L.busy : L.submit}
      </button>
    </form>
  );
}
