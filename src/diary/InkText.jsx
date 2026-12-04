import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** Words written on the page. Click and type; they are saved on leaving the field or with Enter. */
export default function InkText({ value, label, maxLength, onSave, className = '', placeholder = '' }) {
  const [draft, setDraft] = useState(value);
  const [unsaved, setUnsaved] = useState(false);
  const ref = useRef(null);
  const dirty = useRef(false); // typed here and not yet accepted by the server
  const busy = useRef(false);
  const commitRef = useRef(null);

  // Never replaces words that have not been saved.
  useEffect(() => {
    if (!dirty.current && document.activeElement !== ref.current) setDraft(value);
  }, [value]);

  useLayoutEffect(() => {
    const el = ref.current;
    const fit = () => {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    };
    // Browsers with `field-sizing` do this themselves; for the rest the height follows the words.
    if (CSS.supports?.('field-sizing', 'content')) return undefined;
    fit();
    document.fonts?.ready.then(() => el.isConnected && fit());
    let w = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === w) return;
      w = el.clientWidth;
      fit();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [draft]);

  const commit = async () => {
    if (busy.current) return;
    const next = draft.replace(/\s+/g, ' ').trim();
    if (next === value) {
      dirty.current = false;
      setUnsaved(false);
      setDraft(value);
      return;
    }
    busy.current = true;
    const ok = await onSave(next);
    busy.current = false;
    if (ok) dirty.current = false;
    setUnsaved(!ok);
  };
  commitRef.current = commit;

  // Switching away from the diary (or closing it) saves what is being typed.
  useEffect(() => {
    const hide = () => document.visibilityState === 'hidden' && dirty.current && commitRef.current();
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  return (
    <textarea
      ref={ref}
      rows={1}
      className={`ink ${unsaved ? 'is-unsaved' : ''} ${className}`}
      aria-label={label}
      aria-invalid={unsaved || undefined}
      value={draft}
      maxLength={maxLength}
      placeholder={placeholder}
      spellCheck="false"
      onChange={(e) => {
        dirty.current = true;
        setDraft(e.target.value.replace(/\n/g, ' '));
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.currentTarget.blur();
        } else if (e.key === 'Escape') {
          e.stopPropagation();
          dirty.current = false;
          setUnsaved(false);
          setDraft(value);
          requestAnimationFrame(() => ref.current?.blur());
        }
      }}
    />
  );
}
