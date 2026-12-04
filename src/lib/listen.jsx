// "Listen": reads the page aloud, passage by passage, in the language being shown,
// with the voices already installed in the visitor's browser.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useLang } from './i18n';
import { scrollToY } from './smooth';

const ListenContext = createContext(null);
const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
const SELECTOR = 'h1, h2, h3, h4, p, li, dt, dd, figcaption, blockquote, [data-read]';
const SKIP = '[data-noread], [aria-hidden="true"], nav, form, button, select, .sr-only, dialog, [hidden], [inert]';

const EN_SUBS = [[/\bv\./g, 'versus'], [/& Ors\./g, 'and others'], [/& Anr\./g, 'and another'], [/\bNo\./g, 'number'], [/\bAdv\./g, 'Advocate'], [/\bIPC\b/g, 'I P C'], [/\bFIR\b/g, 'F I R'], [/\bFTSC\b/g, 'fast track special court'], [/\bNDPS\b/g, 'N D P S'], [/\bCNR\b/g, 'C N R'], [/§\s*/g, 'section '], [/&/g, 'and'], [/[·•→]/g, ', ']];
const HI_SUBS = [[/भा\.दं\.सं\./g, 'भारतीय दंड संहिता'], [/मु\.अ\.सं\./g, 'मुकदमा अपराध संख्या'], [/एफ\.टी\.एस\.सी\./g, 'फास्ट ट्रैक स्पेशल कोर्ट'], [/एफ\.आई\.आर\. सं\./g, 'एफ आई आर संख्या'], [/एन\.डी\.पी\.एस\./g, 'एन डी पी एस'], [/सी\.एन\.आर\./g, 'सी एन आर'], [/§\s*/g, 'धारा '], [/[·•→]/g, ', ']];

function speakable(el, lang) {
  let t = (el.dataset.speak || el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
  for (const [a, b] of lang === 'hi' ? HI_SUBS : EN_SUBS) t = t.replace(a, b);
  return t;
}

function collect() {
  const main = document.getElementById('main') || document.body;
  return [...main.querySelectorAll(SELECTOR)].filter((el) => {
    if (el.closest(SKIP) || el.querySelector(SELECTOR)) return false;
    if (!el.getClientRects().length) return false;
    return /[\p{L}]{2}/u.test(el.textContent || '');
  });
}

/** Browsers cut off long passages, so each is spoken a few sentences at a time. */
function chunks(text) {
  const out = [];
  let cur = '';
  for (const s of text.match(/[^.!?।;]+[.!?।;]*\s*/g) || [text]) {
    if ((cur + s).length > 190 && cur) {
      out.push(cur);
      cur = '';
    }
    cur += s;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

function pickVoice(lang) {
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return { voice: null, known: false };
  const norm = (v) => v.lang.replace('_', '-').toLowerCase();
  const wanted = lang === 'hi' ? voices.filter((v) => norm(v).startsWith('hi')) : voices.filter((v) => norm(v).startsWith('en'));
  const rank = (v) => {
    let s = 0;
    if (/natural|neural|premium|enhanced|google/i.test(v.name)) s += 4;
    if (norm(v) === (lang === 'hi' ? 'hi-in' : 'en-in')) s += 5;
    else if (norm(v) === 'en-gb') s += 2;
    if (/compact|eloquence|novelty/i.test(v.voiceURI)) s -= 2;
    return s;
  };
  return { voice: wanted.sort((a, b) => rank(b) - rank(a))[0] || null, known: true };
}

export function ListenProvider({ children }) {
  const { lang, c } = useLang();
  const { pathname } = useLocation();
  const [state, setState] = useState({ status: 'idle', index: 0, total: 0, message: '' });
  const [rate, setRateState] = useState(1);
  const run = useRef({ token: 0, nodes: [], index: 0, rate: 1 });

  const mark = (el) => {
    document.querySelectorAll('.is-being-read').forEach((n) => n.classList.remove('is-being-read'));
    if (!el) return;
    el.classList.add('is-being-read');
    const r = el.getBoundingClientRect();
    if (r.top < 110 || r.bottom > window.innerHeight - 130) scrollToY(el, { offset: -Math.round(window.innerHeight * 0.32) });
  };

  const stop = useCallback((message = '') => {
    run.current.token += 1;
    if (supported) window.speechSynthesis.cancel();
    mark(null);
    setState({ status: 'idle', index: 0, total: 0, message });
  }, []);

  const play = useCallback(
    (from) => {
      const r = run.current;
      r.token += 1;
      const token = r.token;
      window.speechSynthesis.cancel();
      const { voice, known } = pickVoice(lang);
      if (known && !voice) {
        stop(c.listen.noVoice);
        return;
      }
      const speakAt = (i) => {
        if (r.token !== token) return;
        const el = r.nodes[i];
        if (!el) {
          stop();
          return;
        }
        if (!el.isConnected) {
          speakAt(i + 1);
          return;
        }
        r.index = i;
        mark(el);
        setState({ status: 'playing', index: i, total: r.nodes.length, message: '' });
        const parts = chunks(speakable(el, lang));
        const next = (k) => {
          if (r.token !== token) return;
          if (k >= parts.length) {
            setTimeout(() => speakAt(i + 1), 140);
            return;
          }
          const u = new SpeechSynthesisUtterance(parts[k]);
          u.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
          if (voice) u.voice = voice;
          u.rate = r.rate;
          u.onend = () => next(k + 1);
          u.onerror = (e) => {
            if (r.token === token && e.error !== 'interrupted' && e.error !== 'canceled') next(k + 1);
          };
          window.speechSynthesis.speak(u);
        };
        next(0);
      };
      speakAt(from);
    },
    [lang, c, stop],
  );

  const start = useCallback(() => {
    if (!supported) {
      setState({ status: 'idle', index: 0, total: 0, message: c.listen.unsupported });
      return;
    }
    const nodes = collect();
    if (!nodes.length) return;
    run.current.nodes = nodes;
    // Begin with the first passage on screen rather than always from the top.
    const y = window.scrollY < 240 ? 0 : Math.max(0, nodes.findIndex((n) => n.getBoundingClientRect().bottom > 120));
    if (window.speechSynthesis.getVoices().length) play(y);
    else {
      let begun = false;
      const begin = () => {
        if (begun) return;
        begun = true;
        play(y);
      };
      window.speechSynthesis.addEventListener('voiceschanged', begin, { once: true });
      setTimeout(begin, 350);
    }
  }, [c, play]);

  const pause = useCallback(() => {
    run.current.token += 1;
    window.speechSynthesis.cancel();
    setState((s) => ({ ...s, status: 'paused' }));
  }, []);
  const resume = useCallback(() => play(run.current.index), [play]);
  const step = useCallback((d) => play(Math.min(run.current.nodes.length - 1, Math.max(0, run.current.index + d))), [play]);
  const setRate = useCallback(
    (v) => {
      run.current.rate = v;
      setRateState(v);
      if (run.current.nodes.length && window.speechSynthesis.speaking) play(run.current.index);
    },
    [play],
  );
  const dismiss = useCallback(() => setState((s) => ({ ...s, message: '' })), []);

  // A new page or a new language starts afresh.
  useEffect(() => {
    run.current.nodes = [];
    stop();
  }, [pathname, lang, stop]);
  useEffect(() => {
    const quit = () => supported && window.speechSynthesis.cancel();
    window.addEventListener('pagehide', quit);
    return () => {
      window.removeEventListener('pagehide', quit);
      quit();
    };
  }, []);

  const value = useMemo(() => ({ ...state, supported, rate, start, stop, pause, resume, step, setRate, dismiss }), [state, rate, start, stop, pause, resume, step, setRate, dismiss]);
  return <ListenContext.Provider value={value}>{children}</ListenContext.Provider>;
}

export const useListen = () => useContext(ListenContext);
