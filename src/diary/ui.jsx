// Dialogs, toasts and popovers used throughout the diary.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Close } from '../components/Icons';
import { gsap, reducedMotion } from '../lib/motion';
import { useT } from './text';

const UiContext = createContext(null);
export const useUi = () => useContext(UiContext);

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Keeps Tab inside `ref`, closes on Escape and gives focus back afterwards. */
export function useTrap(ref, onClose, { restore = true, auto = true } = {}) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const node = ref.current;
    const before = document.activeElement;
    const list = () => [...node.querySelectorAll(FOCUSABLE)].filter((n) => n.getClientRects().length);
    if (auto) (node.querySelector('[data-autofocus]') || list()[0] || node).focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close.current();
      } else if (e.key === 'Tab') {
        const els = list();
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && (document.activeElement === first || !node.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !node.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    node.addEventListener('keydown', onKey);
    return () => {
      node.removeEventListener('keydown', onKey);
      if (restore && before?.isConnected) before.focus?.({ preventScroll: true });
    };
  }, [ref, restore, auto]);
}

export function Dialog({ title, onClose, children, actions, wide = false, tone = '' }) {
  const ref = useRef(null);
  const box = useRef(null);
  useTrap(ref, onClose);
  useEffect(() => {
    if (reducedMotion()) return undefined;
    const a = gsap.from(box.current, { y: 34, rotateX: -14, opacity: 0, duration: 0.6 });
    return () => a.revert();
  }, []);
  return createPortal(
    <div ref={ref} className="d-dialog" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} className={`d-dialog-box ${wide ? 'is-wide' : ''} ${tone}`}>
        <span className="guilloche-band d-dialog-band" aria-hidden="true" />
        <div className="d-dialog-in">
          <h2>{title}</h2>
          {children}
          {actions && <div className="d-dialog-actions">{actions}</div>}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Toast({ item, onDone }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const ms = item.error ? 7000 : item.action ? 5200 : 3200;
    const id = setTimeout(() => {
      if (reducedMotion()) onDone(item.id);
      else gsap.to(el, { y: 20, opacity: 0, duration: 0.35, ease: 'power2.in', onComplete: () => onDone(item.id) });
    }, ms);
    return () => clearTimeout(id);
  }, [item, onDone]);
  return (
    <div ref={ref} className={`d-toast ${item.error ? 'is-error' : ''}`} role={item.error ? 'alert' : 'status'}>
      {!item.error && <Check className="h-4 w-4 shrink-0" />}
      <span>{item.text}</span>
      {item.action && <button type="button" onClick={() => { item.action.run(); onDone(item.id); }}>{item.action.label}</button>}
      {item.error && <button type="button" className="d-toast-x" onClick={() => onDone(item.id)} aria-label="×"><Close className="h-4 w-4" /></button>}
    </div>
  );
}

export function UiProvider({ children }) {
  const { t } = useT();
  const [toasts, setToasts] = useState([]);
  const [question, setQuestion] = useState(null);
  const seq = useRef(0);

  const drop = useCallback((id) => setToasts((l) => l.filter((x) => x.id !== id)), []);
  const toast = useCallback((text, opts = {}) => {
    seq.current += 1;
    const id = seq.current;
    setToasts((l) => [...l.slice(-2), { id, text, ...opts }]);
  }, []);
  /** ask({ title, text, choices: [{ id, label, tone }] }) → the chosen id, or null if cancelled. */
  const ask = useCallback((q) => new Promise((resolve) => setQuestion({ ...q, resolve })), []);
  const answer = (id) => {
    question?.resolve(id);
    setQuestion(null);
  };

  const value = useMemo(() => ({ toast, ask }), [toast, ask]);
  return (
    <UiContext.Provider value={value}>
      {children}
      {question && (
        <Dialog
          title={question.title}
          onClose={() => answer(null)}
          actions={
            <>
              <button type="button" className="d-btn d-btn-plain" onClick={() => answer(null)} data-autofocus="">{t.ask.cancel}</button>
              {question.choices.map((x) => (
                <button key={x.id} type="button" className={`d-btn ${x.tone === 'danger' ? 'd-btn-wax' : x.tone === 'soft' ? 'd-btn-line' : 'd-btn-ink'}`} onClick={() => answer(x.id)}>{x.label}</button>
              ))}
            </>
          }
        >
          {question.text && <p>{question.text}</p>}
        </Dialog>
      )}
      {createPortal(
        <div className="d-toasts no-print" aria-live="polite">
          {toasts.map((x) => <Toast key={x.id} item={x} onDone={drop} />)}
        </div>,
        document.body,
      )}
    </UiContext.Provider>
  );
}

const isSheet = () => window.matchMedia('(max-width: 639px)').matches;

/** Floats beside `anchor` on large screens; slides up from the bottom on phones. */
export function Popover({ anchor, onClose, label, children, className = '', align = 'start', role = 'dialog' }) {
  const ref = useRef(null);
  const [sheet] = useState(isSheet);
  useTrap(ref, onClose);

  useLayoutEffect(() => {
    if (sheet) return undefined;
    const el = ref.current.firstElementChild;
    const place = () => {
      const a = anchor?.getBoundingClientRect();
      if (!a) return;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      let x = align === 'end' ? a.right - w : align === 'center' ? a.left + a.width / 2 - w / 2 : a.left;
      const below = vh - a.bottom - 12;
      const above = a.top - 12;
      const up = below < h && above >= h;
      let y = up ? a.top - h - 8 : a.bottom + 8;
      if (below < h && above < h) {
        // Too tall for either: stand beside it, so that the line being edited stays in view.
        y = Math.max(10, Math.min(a.top + a.height / 2 - h / 2, vh - h - 10));
        if (a.left > w + 24) x = a.left - w - 12;
        else if (vw - a.right > w + 24) x = a.right + 12;
      }
      x = Math.max(10, Math.min(x, vw - w - 10));
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.transformOrigin = `${Math.round(a.left + a.width / 2 - x)}px ${up ? '100%' : '0'}`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    if (!reducedMotion()) gsap.fromTo(el, { scaleY: 0.86, scaleX: 0.96, opacity: 0 }, { scaleY: 1, scaleX: 1, opacity: 1, duration: 0.42, clearProps: 'transform,opacity' });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [anchor, align, sheet]);

  useEffect(() => {
    const down = (e) => {
      if (ref.current?.firstElementChild?.contains(e.target) || anchor?.contains(e.target)) return;
      onClose();
    };
    document.addEventListener('pointerdown', down, true);
    return () => document.removeEventListener('pointerdown', down, true);
  }, [anchor, onClose]);

  return createPortal(
    <div ref={ref} className={`d-pop ${sheet ? 'is-sheet' : ''}`} role={role} aria-modal={sheet || undefined} aria-label={label} tabIndex={-1}>
      <div className={`d-pop-box ${className}`}>{children}</div>
    </div>,
    document.body,
  );
}
