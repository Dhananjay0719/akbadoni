import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Book, Plus } from '../components/Icons';
import { api } from './api';
import { HINDI_HELP, HindiInput, LanguageSwitch, ListEditor, Notice, PageHead, TextArea, TextInput, Toggle, useBuiltInHindi } from './controls';

const when = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

/** Today in the case diary — visible here because only the advocate can sign in. */
function DiaryCard() {
  const [o, setO] = useState(null);
  useEffect(() => {
    let alive = true;
    api.get('/diary/meta').then((m) => alive && setO(m.overview)).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const items = o ? [['Today', o.today], ['Tomorrow', o.tomorrow], ['Next 7 days', o.week], ['Awaiting next date', o.overdue], ['Running cases', o.running]] : [];
  return (
    <div className="adm-diary-card">
      <div className="min-w-0">
        <h2>Case Diary</h2>
        {o ? <dl>{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl> : <p className="mt-2 text-ivory-100/75">Your private diary of dates.</p>}
      </div>
      <a href="/diary" className="btn-gold"><Book className="h-4 w-4" />Open the diary</a>
    </div>
  );
}

export function Dashboard() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    api.get('/stats').then(setS).catch((e) => setErr(e.message));
  }, []);
  if (err) return <Notice tone="error">{err}</Notice>;
  if (!s) return <p className="text-stone-600">Loading…</p>;
  const cards = [
    ['Judgements', s.judgements, '/admin/judgements'],
    ['Videos', s.media, '/admin/media'],
    ['Testimonials', s.testimonials, '/admin/testimonials'],
    ['Gallery images', s.gallery, '/admin/gallery'],
  ];
  const actions = [
    ['Add a judgement', '/admin/judgements?edit=new'],
    ['Add a video', '/admin/media?edit=new'],
    ['Add a testimonial', '/admin/testimonials?edit=new'],
    ['Add a photograph', '/admin/gallery?edit=new'],
  ];
  return (
    <>
      <PageHead title="Dashboard" intro="What you change here appears on the website straight away." />
      <div className="adm-stack">
        <DiaryCard />
        <div className="adm-stats">
          {cards.map(([label, n, to]) => <Link key={label} to={to} className="adm-stat"><b>{n}</b><span>{label}</span></Link>)}
        </div>
        <div className="flex flex-wrap gap-3">
          {actions.map(([label, to]) => <Link key={to} to={to} className="adm-btn"><Plus className="h-4 w-4" />{label}</Link>)}
        </div>
        <section className="adm-card">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="adm-h2">Recent enquiries</h2>
            <Link to="/admin/enquiries" className="adm-text-btn">{s.unread > 0 ? `View all — ${s.unread} unread` : 'View all'}</Link>
          </div>
          {s.recentEnquiries.length ? (
            <ul className="mt-3 divide-y divide-ink-900/10">
              {s.recentEnquiries.map((e) => (
                <li key={e.id} className="flex flex-wrap justify-between gap-x-6 py-3">
                  <span className={e.read ? 'text-ink-800' : 'font-medium text-ink-900'}>{e.name} — {e.subject}</span>
                  <span className="text-stone-600">{when(e.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-stone-600">No enquiries yet. Messages sent through the contact form appear here.</p>
          )}
        </section>
      </div>
    </>
  );
}

export function Enquiries() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const load = () => api.get('/enquiries').then(setRows).catch((e) => setErr(e.message));
  useEffect(() => {
    load();
  }, []);
  const mark = async (e, read) => {
    await api.patch(`/enquiries/${e.id}`, { read }).catch((x) => setErr(x.message));
    load();
  };
  const remove = async (e) => {
    if (!window.confirm('Delete this enquiry permanently?')) return;
    await api.del(`/enquiries/${e.id}`).catch((x) => setErr(x.message));
    load();
  };
  if (err) return <Notice tone="error">{err}</Notice>;
  if (!rows) return <p className="text-stone-600">Loading…</p>;
  return (
    <>
      <PageHead title="Enquiries" intro={`Messages from the website’s contact form. ${rows.filter((r) => !r.read).length} unread.`} />
      {rows.length === 0 ? (
        <div className="adm-empty">No enquiries yet.</div>
      ) : (
        <ul className="space-y-4">
          {rows.map((e) => (
            <li key={e.id} className={`adm-card ${e.read ? '' : '!border-gold-500'}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[1.1rem] font-medium">{e.subject}</p>
                  <p className="text-stone-600">
                    {e.name} · <a href={`mailto:${e.email}?subject=${encodeURIComponent(`Re: ${e.subject}`)}`} className="text-gold-700 underline underline-offset-4">{e.email}</a>
                    {e.phone && <> · <a href={`tel:${e.phone}`} className="text-gold-700 underline underline-offset-4">{e.phone}</a></>}
                  </p>
                </div>
                <p className="text-stone-600">{when(e.createdAt)}</p>
              </div>
              <p className="mt-3 max-w-3xl whitespace-pre-line">{e.message}</p>
              <div className="mt-3 flex gap-5">
                <button type="button" onClick={() => mark(e, !e.read)} className="adm-text-btn">{e.read ? 'Mark as unread' : 'Mark as read'}</button>
                <button type="button" onClick={() => remove(e)} className="adm-text-btn is-danger">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const LISTS = [
  ['bio', 'Biography paragraphs', true],
  ['roles', 'Professional roles'],
  ['courts', 'Courts'],
  ['education', 'Education'],
  ['associations', 'Professional associations'],
  ['publications', 'Publications'],
];
const LIST_HELP = { education: 'e.g. LL.B., University, year.' };

/** Every text of the website that can be read in Hindi, each beneath its English original. */
function HindiSettings({ v, setV, errors }) {
  const built = useBuiltInHindi();
  const hi = v.hi || {};
  const put = (k, x) => setV((s) => ({ ...s, hi: { ...(s.hi || {}), [k]: x } }));
  const putLine = (k, i, x) => {
    const lines = (v[k] || []).map((_, j) => hi[k]?.[j] || '');
    lines[i] = x;
    put(k, lines);
  };
  const putBox = (i, k, x) => put('highlights', (v.highlights || []).map((_, j) => ({ ...(hi.highlights?.[j] || {}), ...(j === i ? { [k]: x } : {}) })));
  const putArea = (id, k, x) => put('practiceAreas', { ...(hi.practiceAreas || {}), [id]: { ...(hi.practiceAreas?.[id] || {}), [k]: x } });
  const c = v.contact || {};
  const texts = [
    ['name', 'Name', v.name], ['designation', 'Designation', v.designation], ['location', 'Location', v.location], ['enrolment', 'Enrolment', v.enrolment],
    ['heroStatement', 'Hero statement', v.heroStatement, true], ['principle', 'Introduction statement', v.principle, true],
    ['address', 'Office address', c.address, true], ['hours', 'Office hours', c.hours],
  ].filter(([, , en]) => en);
  return (
    <>
      <p className="adm-notice">{HINDI_HELP}</p>
      <section className="adm-card adm-stack">
        <h2 className="adm-h2">Profile and contact</h2>
        <div className="grid gap-5 md:grid-cols-2">
          {texts.map(([k, label, en, multiline]) => (
            <div key={k} className={multiline ? 'md:col-span-2' : ''}>
              <HindiInput label={label} english={en} multiline={multiline} value={hi[k]} built={built} error={errors[`hi.${k}`]} onChange={(x) => put(k, x)} />
            </div>
          ))}
        </div>
      </section>
      {LISTS.filter(([k]) => v[k]?.some((x) => x.trim())).map(([k, label, multiline]) => (
        <section key={k} className="adm-card adm-stack">
          <h2 className="adm-h2">{label}</h2>
          <div className="grid gap-5">
            {v[k].map((en, i) => en.trim() && <HindiInput key={i} label={`${i + 1}`} english={en} multiline={multiline} value={hi[k]?.[i]} built={built} onChange={(x) => putLine(k, i, x)} />)}
          </div>
        </section>
      ))}
      <section className="adm-card adm-stack">
        <h2 className="adm-h2">Homepage highlights</h2>
        {(v.highlights || []).map((h, i) => (
          <div key={i} className="adm-card is-inset grid gap-4 md:grid-cols-3">
            {[['value', 'Figure'], ['label', 'Heading / label'], ['note', 'Small note']].filter(([k]) => h[k]).map(([k, label]) => (
              <HindiInput key={k} label={label} english={h[k]} value={hi.highlights?.[i]?.[k]} built={built} onChange={(x) => putBox(i, k, x)} />
            ))}
          </div>
        ))}
      </section>
      <section className="adm-card adm-stack">
        <h2 className="adm-h2">Practice areas</h2>
        {(v.practiceAreas || []).filter((a) => a.id && a.title).map((a) => (
          <div key={a.id} className="adm-card is-inset grid gap-4">
            <HindiInput label="Title" english={a.title} value={hi.practiceAreas?.[a.id]?.title} built={built} onChange={(x) => putArea(a.id, 'title', x)} />
            {a.description && <HindiInput label="Description" english={a.description} multiline value={hi.practiceAreas?.[a.id]?.description} built={built} onChange={(x) => putArea(a.id, 'description', x)} />}
          </div>
        ))}
      </section>
    </>
  );
}

export function Settings() {
  const [v, setV] = useState(null);
  const [tab, setTab] = useState('en');
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    api.get('/settings').then(setV).catch((e) => setMsg({ tone: 'error', text: e.message }));
  }, []);
  if (!v) return msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : <p className="text-stone-600">Loading…</p>;

  const set = (k, x) => setV((s) => ({ ...s, [k]: x }));
  const setIn = (grp, k, x) => setV((s) => ({ ...s, [grp]: { ...(s[grp] || {}), [k]: x } }));
  // Removing an English line removes its Hindi line as well, so that the rest stay in step.
  const removeLine = (k, i) =>
    setV((s) => ({ ...s, [k]: s[k].filter((_, j) => j !== i), hi: { ...(s.hi || {}), [k]: (s.hi?.[k] || []).filter((_, j) => j !== i) } }));
  const setArea = (i, k, x) => setV((s) => ({ ...s, practiceAreas: s.practiceAreas.map((a, j) => (j === i ? { ...a, [k]: x } : a)) }));
  const moveArea = (i, d) => setV((s) => {
    const a = [...s.practiceAreas];
    const j = i + d;
    if (j < 0 || j >= a.length) return s;
    [a[i], a[j]] = [a[j], a[i]];
    return { ...s, practiceAreas: a };
  });
  const addArea = () => set('practiceAreas', [...(v.practiceAreas || []), { id: `pa-${Date.now().toString(36)}`, title: '', description: '', legalArea: '', published: true }]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMsg(null);
    try {
      setV(await api.put('/settings', v));
      setMsg({ tone: 'success', text: 'Settings saved. The website shows them now.' });
    } catch (x) {
      const fields = x.fields || {};
      setErrors(fields);
      const keys = Object.keys(fields);
      if (keys.length) setTab(keys.every((k) => k.startsWith('hi.')) ? 'hi' : 'en');
      setMsg({ tone: 'error', text: x.message });
    } finally {
      setSaving(false);
      window.scrollTo(0, 0);
    }
  }

  const c = v.contact || {};
  const so = v.social || {};
  return (
    <form onSubmit={save} noValidate>
      <PageHead sticky title="Site settings">
        <LanguageSwitch value={tab} onChange={setTab} />
        <button type="submit" disabled={saving} className="adm-btn adm-btn-ink">{saving ? 'Saving…' : 'Save settings'}</button>
      </PageHead>
      <div className="adm-stack">
        {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
        {tab === 'hi' ? (
          <HindiSettings v={v} setV={setV} errors={errors} />
        ) : (
          <>
            <p className="text-stone-600">Leave a field empty to hide it on the website.</p>
            <section className="adm-card adm-stack">
              <h2 className="adm-h2">Contact details</h2>
              <div className="grid gap-5 md:grid-cols-2">
                <TextInput label="Telephone" type="tel" value={c.phone} onChange={(x) => setIn('contact', 'phone', x)} error={errors['contact.phone']} />
                <TextInput label="E-mail" type="email" value={c.email} onChange={(x) => setIn('contact', 'email', x)} error={errors['contact.email']} help="Shown on the website. Signing in always uses the account’s own e-mail." />
                <TextInput label="WhatsApp" type="tel" value={c.whatsapp} onChange={(x) => setIn('contact', 'whatsapp', x)} />
                <TextInput label="Office hours" value={c.hours} onChange={(x) => setIn('contact', 'hours', x)} placeholder="Mon–Sat, 10:00–18:00" />
                <TextInput label="Map link" value={c.mapUrl} onChange={(x) => setIn('contact', 'mapUrl', x)} error={errors['contact.mapUrl']} placeholder="https://maps.google.com/…" />
              </div>
              <TextArea label="Office address" rows={3} value={c.address} onChange={(x) => setIn('contact', 'address', x)} />
            </section>

            <section className="adm-card adm-stack">
              <h2 className="adm-h2">Profile</h2>
              <div className="grid gap-5 md:grid-cols-2">
                <TextInput label="Name" required value={v.name} onChange={(x) => set('name', x)} error={errors.name} />
                <TextInput label="Designation" value={v.designation} onChange={(x) => set('designation', x)} error={errors.designation} />
                <TextInput label="Years of experience" type="number" min="0" value={v.experienceYears} onChange={(x) => set('experienceYears', x)} help="Shown as “N+ years”." />
                <TextInput label="Location" value={v.location} onChange={(x) => set('location', x)} error={errors.location} />
                <TextInput label="Enrolment" value={v.enrolment} onChange={(x) => set('enrolment', x)} error={errors.enrolment} help="e.g. Bar Council of Uttarakhand, enrolment number and year." />
              </div>
              <TextArea label="Hero statement" rows={2} value={v.heroStatement} onChange={(x) => set('heroStatement', x)} error={errors.heroStatement} />
              <TextArea label="Introduction statement" rows={2} value={v.principle} onChange={(x) => set('principle', x)} error={errors.principle} help="The large statement in the homepage introduction." />
              {LISTS.map(([k, label, multiline]) => (
                <ListEditor key={k} label={label} help={LIST_HELP[k]} items={v[k]} multiline={multiline} onChange={(x) => set(k, x)} onRemove={(i) => removeLine(k, i)} />
              ))}
            </section>

            <section className="adm-card adm-stack">
              <h2 className="adm-h2">Homepage highlights</h2>
              <p className="text-stone-600">The four boxes below the introduction. Leave “Figure” empty to show the emblem with the heading instead of a number.</p>
              {[0, 1, 2, 3].map((i) => {
                const h = v.highlights?.[i] || {};
                const setH = (k, x) => setV((st) => {
                  const list = [...(st.highlights || [])];
                  while (list.length <= i) list.push({ value: '', label: '', note: '' });
                  list[i] = { ...list[i], [k]: x };
                  return { ...st, highlights: list };
                });
                return (
                  <div key={i} className="adm-card is-inset grid gap-4 md:grid-cols-3">
                    <TextInput label={`Box ${i + 1}: figure`} value={h.value} onChange={(x) => setH('value', x)} placeholder="e.g. 25+" />
                    <TextInput label="Heading / label" value={h.label} onChange={(x) => setH('label', x)} />
                    <TextInput label="Small note (emblem box only)" value={h.note} onChange={(x) => setH('note', x)} />
                  </div>
                );
              })}
            </section>

            <section className="adm-card adm-stack">
              <h2 className="adm-h2">Practice areas</h2>
              <p className="text-stone-600">Unpublished areas are hidden. “Related legal areas” links an area to judgements with matching legal areas (comma-separated).</p>
              <ul className="space-y-4">
                {(v.practiceAreas || []).map((a, i) => (
                  <li key={a.id || i} className="adm-card is-inset space-y-4">
                    {a.note && <Notice>{a.note}</Notice>}
                    <div className="grid gap-4 md:grid-cols-2">
                      <TextInput label="Title" required value={a.title} onChange={(x) => setArea(i, 'title', x)} error={errors[`practiceAreas.${i}.title`]} />
                      <TextInput label="Related legal areas" value={a.legalArea} onChange={(x) => setArea(i, 'legalArea', x)} />
                    </div>
                    <TextArea label="Description" rows={2} value={a.description} onChange={(x) => setArea(i, 'description', x)} error={errors[`practiceAreas.${i}.description`]} />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Toggle label="Published" checked={a.published} onChange={(x) => setArea(i, 'published', x)} />
                      <div className="flex gap-5">
                        <button type="button" onClick={() => moveArea(i, -1)} className="adm-text-btn" disabled={i === 0}>Move up</button>
                        <button type="button" onClick={() => moveArea(i, 1)} className="adm-text-btn" disabled={i === v.practiceAreas.length - 1}>Move down</button>
                        <button type="button" onClick={() => set('practiceAreas', v.practiceAreas.filter((_, j) => j !== i))} className="adm-text-btn is-danger">Remove</button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <button type="button" className="adm-text-btn" onClick={addArea}>+ Add practice area</button>
            </section>

            <section className="adm-card adm-stack">
              <h2 className="adm-h2">Social media</h2>
              <div className="grid gap-5 md:grid-cols-2">
                {[['youtube', 'YouTube'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn'], ['facebook', 'Facebook'], ['x', 'X / Twitter']].map(([k, l]) => (
                  <TextInput key={k} label={l} value={so[k]} onChange={(x) => setIn('social', k, x)} error={errors[`social.${k}`]} placeholder="https://…" />
                ))}
              </div>
            </section>
          </>
        )}
        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="adm-btn adm-btn-ink">{saving ? 'Saving…' : 'Save settings'}</button>
        </div>
      </div>
    </form>
  );
}
