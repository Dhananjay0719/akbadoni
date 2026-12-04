// A field that offers suggestions as you type: courts already used, or cases already in the diary.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

export default function Combo({ value, onChange, options, onChoose, heading = '', label, placeholder, maxLength, inputRef, invalid = false, describedBy, form }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const box = useRef(null);
  const shown = open && options.length > 0;

  const [up, setUp] = useState(false);

  useEffect(() => setAt(-1), [options.length, value]);
  // Near the foot of the screen the suggestions open upwards.
  useLayoutEffect(() => {
    if (!shown) return;
    const r = box.current.getBoundingClientRect();
    const need = Math.min(330, 48 + options.length * 62);
    setUp(window.innerHeight - r.bottom < need && r.top > need);
  }, [shown, options.length]);
  const choose = (o) => {
    setOpen(false);
    onChoose(o);
  };
  return (
    <div ref={box} className="d-combo" onBlur={(e) => !box.current.contains(e.relatedTarget) && setOpen(false)}>
      <input
        ref={inputRef}
        form={form}
        type="text"
        className="ink ink-input"
        role="combobox"
        aria-label={label}
        aria-expanded={shown}
        aria-controls={id}
        aria-autocomplete="list"
        aria-activedescendant={shown && at >= 0 ? `${id}-${at}` : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        spellCheck="false"
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          setOpen(true);
          onChange(e.target.value);
        }}
        onFocus={() => value && setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (!options.length) return;
            e.preventDefault();
            setOpen(true);
            setAt((i) => (e.key === 'ArrowDown' ? (i + 1) % options.length : (i <= 0 ? options.length : i) - 1));
          } else if (e.key === 'Enter' && shown && at >= 0) {
            e.preventDefault();
            choose(options[at]);
          } else if (e.key === 'Escape' && shown) {
            e.stopPropagation();
            setOpen(false);
          }
        }}
      />
      {shown && (
        <div className={`d-combo-list ${up ? 'is-up' : ''}`}>
          {heading && <p aria-hidden="true">{heading}</p>}
          <ul id={id} role="listbox" aria-label={heading || label}>
            {options.map((o, i) => (
              <li key={o.key} id={`${id}-${i}`} role="option" aria-selected={i === at} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(o)} onMouseEnter={() => setAt(i)}>
                <b>{o.title}</b>
                {o.sub && <span>{o.sub}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
