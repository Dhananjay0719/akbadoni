import { useEffect, useId, useState } from 'react';
import { ArrowLeft } from '../components/Icons';
import { parseYouTubeUrl, youTubeThumbnail } from '../../shared/youtube.js';
import { api } from './api';

export function PageHead({ title, intro, back, sticky = false, children }) {
  return (
    <div className={`adm-head ${sticky ? 'adm-head-sticky' : ''}`}>
      <div className="min-w-0">
        {back && <button type="button" className="adm-back" onClick={back.onClick}><ArrowLeft className="h-4 w-4" />{back.label}</button>}
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </div>
      {children && <div className="adm-head-actions">{children}</div>}
    </div>
  );
}

export function Field({ label, help, error, required, children, htmlFor }) {
  return (
    <div className="min-w-0">
      <label htmlFor={htmlFor} className="adm-label">
        {label} {required && <span className="text-wax-500" title="Required">*</span>}
      </label>
      {children}
      {help && !error && <p className="adm-help">{help}</p>}
      {error && <p className="adm-error">{error}</p>}
    </div>
  );
}

export function TextInput({ label, help, error, required, value, onChange, type = 'text', ...rest }) {
  const id = useId();
  return (
    <Field label={label} help={help} error={error} required={required} htmlFor={id}>
      <input id={id} type={type} className="adm-field" value={value ?? ''} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? 'true' : undefined} {...rest} />
    </Field>
  );
}

export function TextArea({ label, help, error, required, value, onChange, rows = 3, ...rest }) {
  const id = useId();
  return (
    <Field label={label} help={help} error={error} required={required} htmlFor={id}>
      <textarea id={id} rows={rows} className="adm-field" value={value ?? ''} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? 'true' : undefined} {...rest} />
    </Field>
  );
}

export function Select({ label, help, error, value, onChange, options, ...rest }) {
  const id = useId();
  return (
    <Field label={label} help={help} error={error} htmlFor={id}>
      <select id={id} className="adm-field" value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest}>
        {options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o || '—'}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
      </select>
    </Field>
  );
}

export function Toggle({ label, help, checked, onChange }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={!!checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-7 w-12 shrink-0 rounded-full transition-colors duration-300 ${checked ? 'bg-gold-600' : 'bg-ink-900/25'}`}
      >
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
      <label htmlFor={id} className="cursor-pointer leading-snug">
        <span className="block font-medium text-ink-800">{label}</span>
        {help && <span className="block text-[0.88rem] text-stone-600">{help}</span>}
      </label>
    </div>
  );
}

// ── Hindi ─────────────────────────────────────────────────────────────

/** The website's own translation of a piece of content, or '' when it has none. */
export function useBuiltInHindi() {
  const [fn, setFn] = useState(null);
  useEffect(() => {
    let alive = true;
    import('../i18n/content.hi').then((m) => alive && setFn(() => m.hindi)).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return (text) => {
    const out = fn && text ? fn(text) : '';
    return out === text ? '' : out;
  };
}

export const HINDI_HELP = 'Shown to visitors who read the site in Hindi. Grey text is the website’s own translation and is used until you write something. Where there is none, the English is shown.';

/** One line in Hindi beneath its English original. */
export function HindiInput({ label, english, value, onChange, error, built, multiline = false }) {
  const C = multiline ? TextArea : TextInput;
  return <C lang="hi" label={label} value={value} onChange={onChange} error={error} placeholder={built(english)} help={<span className="adm-en" lang="en">English: {english}</span>} />;
}

export function LanguageSwitch({ value, onChange }) {
  return (
    <div className="adm-switch" role="group" aria-label="Language of this form">
      <button type="button" aria-pressed={value === 'en'} onClick={() => onChange('en')}>English</button>
      <button type="button" aria-pressed={value === 'hi'} onClick={() => onChange('hi')} lang="hi">हिन्दी</button>
    </div>
  );
}

/** `fields`: [key, label, multiline] — only fields that have English text are offered. */
export function HindiFields({ fields, value, set, errors }) {
  const built = useBuiltInHindi();
  const hi = value.hi || {};
  const shown = fields.filter(([k]) => value[k]);
  return (
    <div className="adm-stack">
      <p className="adm-help !mt-0">{HINDI_HELP}</p>
      {shown.length === 0 && <p>Fill in the English text first.</p>}
      <div className="grid gap-5 md:grid-cols-2">
        {shown.map(([k, label, multiline]) => (
          <div key={k} className={multiline ? 'md:col-span-2' : ''}>
            <HindiInput label={label} english={value[k]} value={hi[k]} multiline={multiline} built={built} error={errors[`hi.${k}`]} onChange={(x) => set('hi', { ...hi, [k]: x })} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Uploads ───────────────────────────────────────────────────────────

// Large photos are resized in the browser first, so uploads stay under the hosting
// platform's 4.5 MB request limit. The server re-encodes them again regardless.
async function shrinkImage(file, maxSide = 2400, maxBytes = 3.5 * 1024 * 1024) {
  if (!file.type.startsWith('image/') || file.size <= maxBytes) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', 0.9));
  return blob ? new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' }) : file;
}

function useUpload(endpoint, onDone, extra) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setErr('');
    try {
      onDone(await api.upload(endpoint, await shrinkImage(file), extra));
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, err, pick };
}

const well = 'flex flex-wrap items-center gap-4 border border-dashed border-ink-900/25 bg-[#f8f3e8] p-3';

export function PdfUpload({ label, value, onUploaded, error, name }) {
  const id = useId();
  const { busy, err, pick } = useUpload('/upload/pdf', onUploaded, name ? { name } : {});
  return (
    <Field label={label} error={error || err} htmlFor={id} help="PDF only, up to 4 MB.">
      <div className={well}>
        {value ? (
          <a href={value} target="_blank" rel="noopener" className="max-w-full truncate text-gold-700 underline underline-offset-4">{value.split('/').pop()}</a>
        ) : (
          <span className="text-stone-600">No document attached</span>
        )}
        <label htmlFor={id} className="adm-btn ml-auto cursor-pointer">{busy ? 'Uploading…' : value ? 'Replace PDF' : 'Upload PDF'}</label>
        <input id={id} type="file" accept="application/pdf,.pdf" className="sr-only" onChange={pick} disabled={busy} />
      </div>
    </Field>
  );
}

export function ImageUpload({ label, value, onUploaded, onClear, kind = 'gallery', error, help }) {
  const id = useId();
  const { busy, err, pick } = useUpload(`/upload/image?kind=${kind}`, onUploaded);
  return (
    <Field label={label} error={error || err} htmlFor={id} help={help || 'JPEG, PNG or WebP. Images are resized and optimised automatically.'}>
      <div className={well}>
        {value ? <img src={value} alt="" className="h-20 w-28 object-cover" /> : <span className="flex h-20 w-28 items-center justify-center bg-ink-900/5 text-sm text-stone-600">No image</span>}
        <label htmlFor={id} className="adm-btn cursor-pointer">{busy ? 'Uploading…' : value ? 'Replace image' : 'Upload image'}</label>
        {value && onClear && <button type="button" onClick={onClear} className="adm-text-btn is-danger">Remove</button>}
        <input id={id} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" className="sr-only" onChange={pick} disabled={busy} />
      </div>
    </Field>
  );
}

export function YouTubeInput({ value, onChange, error }) {
  const parsed = parseYouTubeUrl(value || '');
  return (
    <div className="space-y-3">
      <TextInput label="YouTube link" required value={value} onChange={onChange} error={error} placeholder="https://www.youtube.com/watch?v=…  or  https://youtu.be/…" help="Paste the link from YouTube’s Share button or address bar." />
      {value && (
        parsed ? (
          <div className="adm-notice is-success flex items-center gap-4">
            <img src={youTubeThumbnail(parsed.id, 'mqdefault')} alt="" className="h-14 w-24 object-cover" />
            <span>Valid video, ID <code className="font-mono">{parsed.id}</code>{parsed.start ? `, starts at ${parsed.start} s` : ''}</span>
          </div>
        ) : (
          <p className="adm-notice">This doesn’t look like a YouTube video link yet.</p>
        )
      )}
    </div>
  );
}

export function ListEditor({ label, help, items, onChange, onRemove, placeholder, multiline = false }) {
  const list = items || [];
  const set = (i, v) => onChange(list.map((x, j) => (j === i ? v : x)));
  const Tag = multiline ? 'textarea' : 'input';
  return (
    <fieldset className="min-w-0">
      <legend className="adm-label">{label}</legend>
      {help && <p className="adm-help !mb-2 !mt-0">{help}</p>}
      <div className="space-y-2">
        {list.map((x, i) => (
          <div key={i} className="flex items-start gap-2">
            <Tag aria-label={`${label} ${i + 1}`} rows={multiline ? 3 : undefined} className="adm-field" value={x} onChange={(e) => set(i, e.target.value)} placeholder={placeholder} />
            <button type="button" className="adm-text-btn is-danger shrink-0 px-2" onClick={() => (onRemove ? onRemove(i) : onChange(list.filter((_, j) => j !== i)))} aria-label={`Remove ${label} ${i + 1}`}>
              Remove
            </button>
          </div>
        ))}
      </div>
      <button type="button" className="adm-text-btn mt-1" onClick={() => onChange([...list, ''])}>+ Add</button>
    </fieldset>
  );
}

export function Badge({ on, yes = 'Published', no = 'Hidden' }) {
  return <span className={`adm-badge ${on ? 'is-on' : ''}`}>{on ? yes : no}</span>;
}

export function Notice({ tone = 'info', children }) {
  return <div className={`adm-notice ${tone === 'info' ? '' : `is-${tone}`}`} role={tone === 'error' ? 'alert' : 'status'}>{children}</div>;
}
