import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search } from '../components/Icons';
import { api } from './api';
import { Badge, HindiFields, LanguageSwitch, Notice, PageHead } from './controls';

const cap = (s) => s[0].toUpperCase() + s.slice(1);

/**
 * Generic list + editor for a content collection.
 * `config` supplies: title, singular, endpoint, blank(), columns, search(row), form({ value, set, errors }), hindi fields, viewUrl(row)
 */
export default function CollectionAdmin({ config }) {
  const [rows, setRows] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [params, setParams] = useSearchParams();
  const editId = params.get('edit');
  const [draft, setDraft] = useState(null);
  const [tab, setTab] = useState('en');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    try {
      setRows(await api.get(config.endpoint));
    } catch (e) {
      setLoadError(e.message);
    }
  }, [config.endpoint]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!editId) return setDraft(null);
    if (editId === 'new') return setDraft(config.blank());
    if (rows) {
      const r = rows.find((x) => x.id === editId);
      setDraft(r ? { ...r } : null);
    }
  }, [editId, rows, config]);

  const open = (id) => {
    setErrors({});
    setMessage(null);
    setTab('en');
    setParams(id ? { edit: id } : {});
    window.scrollTo(0, 0);
  };

  const set = useCallback((k, v) => setDraft((d) => ({ ...d, ...(typeof k === 'object' ? k : { [k]: v }) })), []);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage(null);
    try {
      const saved = draft.id ? await api.put(`${config.endpoint}/${draft.id}`, draft) : await api.post(config.endpoint, draft);
      await load();
      setMessage({ tone: 'success', text: `${cap(config.singular)} saved. The website shows it now.` });
      setParams({ edit: saved.id }, { replace: true });
    } catch (x) {
      const fields = x.fields || {};
      setErrors(fields);
      const keys = Object.keys(fields);
      if (keys.length) setTab(keys.every((k) => k.startsWith('hi.')) ? 'hi' : 'en');
      setMessage({ tone: 'error', text: x.message });
    } finally {
      setSaving(false);
      window.scrollTo(0, 0);
    }
  }

  async function remove(row) {
    if (!window.confirm(`Delete this ${config.singular}? This cannot be undone.`)) return;
    try {
      await api.del(`${config.endpoint}/${row.id}`);
      await load();
      open(null);
      setMessage({ tone: 'success', text: `${cap(config.singular)} deleted.` });
    } catch (x) {
      setMessage({ tone: 'error', text: x.message });
    }
  }

  async function quickToggle(row, key) {
    try {
      await api.put(`${config.endpoint}/${row.id}`, { ...row, [key]: !row[key] });
      await load();
    } catch (x) {
      setMessage({ tone: 'error', text: x.message });
    }
  }

  const filtered = useMemo(() => {
    if (!rows) return [];
    const n = q.trim().toLowerCase();
    const list = n ? rows.filter((r) => config.search(r).toLowerCase().includes(n)) : rows;
    return config.sort ? [...list].sort(config.sort) : list;
  }, [rows, q, config]);

  if (loadError) return <Notice tone="error">{loadError}</Notice>;
  if (!rows) return <p className="text-stone-600">Loading…</p>;

  if (draft) {
    return (
      <form onSubmit={save} noValidate>
        <PageHead sticky title={draft.id ? `Edit ${config.singular}` : `Add ${config.singular}`} back={{ label: `All ${config.title.toLowerCase()}`, onClick: () => open(null) }}>
          {draft.id && config.viewUrl && draft.published && <a href={config.viewUrl(draft)} target="_blank" rel="noopener" className="adm-btn">View on site</a>}
          <button type="submit" disabled={saving} className="adm-btn adm-btn-ink">{saving ? 'Saving…' : 'Save'}</button>
        </PageHead>
        <div className="adm-stack">
          {message && <Notice tone={message.tone}>{message.text}</Notice>}
          <LanguageSwitch value={tab} onChange={setTab} />
          <div className="adm-card">
            {tab === 'en' ? config.form({ value: draft, set, errors }) : <HindiFields fields={config.hindi} value={draft} set={set} errors={errors} />}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            {draft.id ? <button type="button" onClick={() => remove(draft)} className="adm-text-btn is-danger">Delete {config.singular}</button> : <span />}
            <button type="submit" disabled={saving} className="adm-btn adm-btn-ink">{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </div>
      </form>
    );
  }

  return (
    <>
      <PageHead title={config.title} intro={`${rows.length} in all, ${rows.filter((r) => r.published).length} published. ${config.intro}`}>
        <button type="button" onClick={() => open('new')} className="adm-btn adm-btn-gold"><Plus className="h-4 w-4" />Add {config.singular}</button>
      </PageHead>
      <div className="adm-stack">
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        {rows.length === 0 ? (
          <div className="adm-empty">
            <p className="font-display text-2xl text-ink-900">No {config.title.toLowerCase()} yet</p>
            <p className="mx-auto mt-2 max-w-md">{config.emptyHelp}</p>
            <button type="button" onClick={() => open('new')} className="adm-btn adm-btn-ink mt-6"><Plus className="h-4 w-4" />Add the first {config.singular}</button>
          </div>
        ) : (
          <>
            <div className="relative max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${config.title.toLowerCase()}`} aria-label={`Search ${config.title.toLowerCase()}`} className="adm-field !pl-10" />
            </div>
            <div className="adm-card overflow-x-auto !p-0">
              <table className="adm-table">
                <thead>
                  <tr>
                    {config.columns.map((c) => <th key={c.label} scope="col">{c.label}</th>)}
                    <th scope="col">Status</th>
                    <th scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id}>
                      {config.columns.map((c, i) => <td key={c.label} data-label={i ? c.label : undefined}>{c.render(r)}</td>)}
                      <td>
                        <div className="flex flex-col items-start gap-1.5">
                          <button type="button" onClick={() => quickToggle(r, 'published')} title="Publish or hide" className="adm-badge-btn"><Badge on={r.published} /></button>
                          {'featured' in r && <button type="button" onClick={() => quickToggle(r, 'featured')} title="Feature or not" className="adm-badge-btn"><Badge on={r.featured} yes="Featured" no="Not featured" /></button>}
                        </div>
                      </td>
                      <td className="text-right"><button type="button" onClick={() => open(r.id)} className="adm-btn !min-h-[2.5rem] !px-4">Edit</button></td>
                    </tr>
                  ))}
                  {filtered.length === 0 && <tr><td colSpan={config.columns.length + 2} className="text-stone-600">Nothing matches “{q}”.</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  );
}
