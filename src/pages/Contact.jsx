import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Clock, Copy, Mail, MapPin, Phone, Social } from '../components/Icons';
import Emblem from '../components/Emblem';
import Split from '../components/Split';
import { PageHeader, Reveal } from '../components/ui';
import { useLang } from '../lib/i18n';
import { handleOf, telHref } from '../lib/format';
import { usePageMeta } from '../lib/hooks';
import { gsap, reducedMotion } from '../lib/motion';
import { TLink } from '../lib/nav';
import { useSite } from '../lib/site';

const EMPTY = { name: '', email: '', phone: '', subject: '', message: '', consent: false, website: '' };
// Kept outside the component so switching language does not lose what has been typed.
let draft = EMPTY;

function validate(f) {
  const e = [];
  if (f.name.trim().length < 2) e.push('name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.push('email');
  if (f.phone.trim() && !/^[+0-9][0-9 ()-]{6,24}$/.test(f.phone.trim())) e.push('phone');
  if (!f.subject.trim()) e.push('subject');
  if (f.message.trim().length < 10) e.push('message');
  if (!f.consent) e.push('consent');
  return e;
}

function Field({ id, label, optional, error, required, children }) {
  return (
    <div className="letter-field">
      <label htmlFor={id} className="field-label">
        {label} {required ? <span className="text-wax-500" aria-hidden="true">*</span> : <span className="normal-case tracking-normal text-stone-500">({optional})</span>}
      </label>
      {children}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}

function CopyButton({ value }) {
  const { c } = useLang();
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      /* clipboard unavailable: the text can still be selected */
    }
  };
  return (
    <button type="button" className={`copy-btn ${done ? 'is-done' : ''}`} onClick={copy}>
      {done ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      <span aria-live="polite">{done ? c.contact.copied : c.contact.copy}</span>
    </button>
  );
}

function Sealed({ onAgain }) {
  const { c } = useLang();
  const t = c.contact;
  const ref = useRef(null);
  useEffect(() => {
    if (reducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.timeline()
        .from('.sealed-letter', { y: 30, opacity: 0, duration: 0.9 })
        .from('.sealed-flap', { rotateX: -178, duration: 1, ease: 'swing' }, 0.2)
        .from('.sealed-wax', { scale: 2.6, opacity: 0, duration: 0.45, ease: 'power4.in' }, 1.05)
        .fromTo('.sealed-letter', { scale: 1 }, { scale: 0.985, duration: 0.08, yoyo: true, repeat: 1 }, 1.5)
        .from('.sealed-text > *', { y: 24, opacity: 0, duration: 0.8, stagger: 0.1 }, 1.45);
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={ref} role="status" className="sealed">
      <div className="sealed-letter" aria-hidden="true">
        <span className="sealed-flap" />
        <span className="sealed-wax"><Emblem className="h-10 w-10" strokeWidth={1.6} /></span>
      </div>
      <div className="sealed-text">
        <p className="eyebrow text-wax-500">{t.sealed}</p>
        <p className="mt-3 font-display text-[2.2rem] leading-tight text-ink-900">{t.sentTitle}</p>
        <p className="body-text mx-auto mt-3 max-w-md text-stone-600">{t.sent}</p>
        <button type="button" className="btn-outline-dark mt-8" onClick={onAgain}>{t.another}</button>
      </div>
    </div>
  );
}

export default function Contact() {
  const { data } = useSite();
  const { c } = useLang();
  const t = c.contact;
  const s = data.settings;
  const k = s.contact || {};
  const insta = s.social?.instagram;
  usePageMeta(t.meta(s.name));
  const [form, setForm] = useState(draft);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle', message: '' });

  useEffect(() => {
    draft = form;
  }, [form]);

  const on = (key) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: v }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };
  const a11y = (key) => ({ 'aria-invalid': errors[key] ? 'true' : undefined, 'aria-describedby': errors[key] ? `${key}-error` : undefined });

  async function submit(e) {
    e.preventDefault();
    const bad = validate(form);
    setErrors(Object.fromEntries(bad.map((x) => [x, t.errors[x]])));
    if (bad.length) {
      document.getElementById(bad[0])?.focus();
      return;
    }
    setStatus({ state: 'sending', message: '' });
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (body.fields) setErrors(Object.fromEntries(Object.entries(body.fields).map(([f, msg]) => [f, t.errors[f] || msg])));
        throw new Error(c.code === 'en' ? body.error || t.failed : t.failed);
      }
      setForm(EMPTY);
      setStatus({ state: 'sent', message: '' });
    } catch (err) {
      setStatus({ state: 'error', message: err.message || t.failed });
    }
  }

  return (
    <>
      <PageHeader eyebrow={t.eyebrow} title={t.title} intro={t.intro} crumbs={[[t.crumb]]} vignette="quill" />

      {(k.phone || k.email) && (
        <section className="leather contact-lines" aria-label={t.eyebrow}>
          <span className="band-vignette" aria-hidden="true" />
          <div className="wrap relative grid gap-y-10 lg:grid-cols-2">
            {k.phone && (
              <Reveal className="contact-line">
                <h2 className="eyebrow flex items-center gap-3 text-gold-300"><Phone className="h-4 w-4" />{t.telephone}</h2>
                <a href={telHref(k.phone)} className="foil contact-big">{k.phone}</a>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a href={telHref(k.phone)} className="btn-gold">{t.callNow} <ArrowRight /></a>
                  <CopyButton value={k.phone} />
                </div>
              </Reveal>
            )}
            {k.email && (
              <Reveal delay={120} className="contact-line">
                <h2 className="eyebrow flex items-center gap-3 text-gold-300"><Mail className="h-4 w-4" />{t.email}</h2>
                <a href={`mailto:${k.email}`} className="contact-big is-mail">{k.email}</a>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a href={`mailto:${k.email}`} className="btn-outline-light">{t.writeNow} <ArrowRight /></a>
                  <CopyButton value={k.email} />
                </div>
              </Reveal>
            )}
          </div>
        </section>
      )}

      <section className="paper-deep overflow-clip py-16 sm:py-24">
        <div className="wrap grid gap-14 lg:grid-cols-12">
          <aside className="lg:col-span-4">
            <Split as="h2" className="text-[2.2rem]">{s.name}</Split>
            <p className="caps mt-2 text-[0.78rem] font-medium text-gold-700">{s.designation}</p>
            {s.roles?.[0] && <p className="mt-3 font-display text-[1.2rem] italic leading-snug text-stone-600">{s.roles[0]}</p>}
            <ul className="mt-8 space-y-6">
              {k.whatsapp && (
                <li className="flex gap-4">
                  <Phone className="mt-1 h-5 w-5 shrink-0 text-gold-600" />
                  <div><p className="text-[0.86rem] text-stone-500">{t.whatsapp}</p><a href={`https://wa.me/${k.whatsapp.replace(/[^\d]/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-[1.08rem] hover:text-gold-700">{k.whatsapp}</a></div>
                </li>
              )}
              <li className="flex gap-4">
                <MapPin className="mt-1 h-5 w-5 shrink-0 text-gold-600" />
                <div>
                  <p className="text-[0.86rem] text-stone-500">{t.office}</p>
                  {k.mapUrl ? <a href={k.mapUrl} target="_blank" rel="noopener noreferrer" className="whitespace-pre-line text-[1.08rem] hover:text-gold-700">{k.address || s.location}</a> : <p className="whitespace-pre-line text-[1.08rem]">{k.address || s.location}</p>}
                </div>
              </li>
              {k.hours && (
                <li className="flex gap-4">
                  <Clock className="mt-1 h-5 w-5 shrink-0 text-gold-600" />
                  <div><p className="text-[0.86rem] text-stone-500">{t.hours}</p><p className="whitespace-pre-line text-[1.08rem]">{k.hours}</p></div>
                </li>
              )}
              {insta && (
                <li className="flex gap-4">
                  <Social.instagram className="mt-1 h-5 w-5 shrink-0 text-gold-600" />
                  <div><p className="text-[0.86rem] text-stone-500">{c.call.instagram}</p><a href={insta} target="_blank" rel="noopener noreferrer" className="text-[1.08rem] hover:text-gold-700" aria-label={`${c.call.instagram} ${handleOf(insta)} (${c.common.newTab})`}>{handleOf(insta) || c.call.instagram}</a></div>
                </li>
              )}
            </ul>
            <p className="mt-10 border-l-2 border-gold-500 pl-5 font-text text-[1.02rem] leading-relaxed text-stone-600">
              {t.warnA} <TLink to="/privacy" className="text-gold-700 underline underline-offset-4">{t.privacyLink}</TLink>{t.warnB}
            </p>
          </aside>

          <div className="lg:col-span-8">
            <Reveal className="letter paper">
              <span className="guilloche-band letter-band" aria-hidden="true" />
              <div className="px-5 pb-10 pt-8 sm:px-12 sm:pb-12">
                {status.state === 'sent' ? (
                  <Sealed onAgain={() => setStatus({ state: 'idle', message: '' })} />
                ) : (
                  <>
                    <Split as="h2" className="text-[2.2rem] sm:text-[2.8rem]">{t.formTitle}</Split>
                    <form className="mt-8 grid gap-x-7 gap-y-6 sm:grid-cols-2" onSubmit={submit} noValidate>
                      <Field id="name" label={t.name} required error={errors.name}>
                        <input id="name" className="letter-input" autoComplete="name" value={form.name} onChange={on('name')} maxLength={100} {...a11y('name')} />
                      </Field>
                      <Field id="email" label={t.emailField} required error={errors.email}>
                        <input id="email" type="email" className="letter-input" autoComplete="email" value={form.email} onChange={on('email')} maxLength={160} {...a11y('email')} />
                      </Field>
                      <Field id="phone" label={t.phone} optional={t.optional} error={errors.phone}>
                        <input id="phone" type="tel" className="letter-input" autoComplete="tel" value={form.phone} onChange={on('phone')} maxLength={25} {...a11y('phone')} />
                      </Field>
                      <Field id="subject" label={t.subject} required error={errors.subject}>
                        <input id="subject" className="letter-input" value={form.subject} onChange={on('subject')} maxLength={150} {...a11y('subject')} />
                      </Field>
                      <div className="sm:col-span-2">
                        <Field id="message" label={t.message} required error={errors.message}>
                          <textarea id="message" rows={6} className="letter-input letter-area" value={form.message} onChange={on('message')} maxLength={5000} data-lenis-prevent="" {...a11y('message')} />
                        </Field>
                      </div>
                      {/* Honeypot — hidden from people, filled by bots */}
                      <div className="hidden" aria-hidden="true">
                        <label htmlFor="website">Website</label>
                        <input id="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={on('website')} />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="flex gap-3.5 font-text text-[1.04rem] leading-relaxed text-stone-600">
                          <input id="consent" type="checkbox" className="mt-1.5 h-4 w-4 shrink-0 accent-[#8E2A2B]" checked={form.consent} onChange={on('consent')} {...a11y('consent')} />
                          <span>{t.consentA} <TLink to="/disclaimer" className="text-gold-700 underline underline-offset-4">{t.disclaimerLink}</TLink>{t.consentB}</span>
                        </label>
                        {errors.consent && <p id="consent-error" className="field-error">{errors.consent}</p>}
                      </div>
                      <div className="flex flex-col gap-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-[0.9rem] text-stone-500"><span className="text-wax-500">*</span> {t.required}</p>
                        <button type="submit" className="btn-wax" disabled={status.state === 'sending'}>{status.state === 'sending' ? t.sending : t.send} <ArrowRight /></button>
                      </div>
                      {status.state === 'error' && <p className="border border-wax-500/40 bg-wax-500/5 p-4 text-[0.98rem] text-wax-600 sm:col-span-2" role="alert">{status.message}</p>}
                    </form>
                  </>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
