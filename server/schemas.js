// Input validation for every admin-editable record.
// Fields are whitelisted, trimmed, length-limited and stripped of control characters.
// All text is later rendered as plain text by React (never as HTML), so stored content
// cannot inject markup.

import { parseYouTubeUrl } from '../shared/youtube.js';

// eslint-disable-next-line no-control-regex -- stripping control characters is the point
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

// Uploaded files: local "/files/…" / bundled "/images/…" paths, or a Vercel Blob public URL.
const LOCAL_FILE = /^\/(files|images)\/[A-Za-z0-9._/-]+$/;
const BLOB_FILE = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[A-Za-z0-9._/-]+$/;

class Fields {
  constructor(input) {
    this.input = input && typeof input === 'object' ? input : {};
    this.data = {};
    this.errors = {};
  }
  has(k) {
    return Object.prototype.hasOwnProperty.call(this.input, k);
  }
  text(k, { max = 200, required = false, multiline = false, label = k } = {}) {
    let v = this.input[k];
    if (v === undefined || v === null) v = '';
    if (typeof v !== 'string') v = String(v);
    v = v.replace(CTRL, '');
    v = multiline ? v.replace(/\r\n/g, '\n').trim() : v.replace(/\s+/g, ' ').trim();
    if (required && !v) this.errors[k] = `${label} is required.`;
    else if (v.length > max) this.errors[k] = `${label} must be at most ${max} characters.`;
    this.data[k] = v;
    return this;
  }
  bool(k, def = false) {
    const v = this.input[k];
    this.data[k] = v === undefined ? def : v === true || v === 'true' || v === 1 || v === '1' || v === 'on';
    return this;
  }
  int(k, { min = 0, max = 100000, def = 0 } = {}) {
    const n = Number(this.input[k]);
    this.data[k] = Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : def;
    return this;
  }
  date(k, { required = false, label = k } = {}) {
    const v = String(this.input[k] || '').trim();
    if (!v) {
      if (required) this.errors[k] = `${label} is required.`;
      this.data[k] = '';
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) {
      this.errors[k] = `${label} must be a valid date (YYYY-MM-DD).`;
    } else this.data[k] = v;
    return this;
  }
  url(k, { label = k } = {}) {
    const v = String(this.input[k] || '').trim();
    if (!v) this.data[k] = '';
    else {
      try {
        const u = new URL(v);
        if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error();
        this.data[k] = u.toString();
      } catch {
        this.errors[k] = `${label} must be a valid http(s) link.`;
      }
    }
    return this;
  }
  file(k, { label = k, required = false } = {}) {
    const v = String(this.input[k] || '').trim();
    if (!v) {
      if (required) this.errors[k] = `${label} is required.`;
      this.data[k] = '';
    } else if (!(LOCAL_FILE.test(v) || BLOB_FILE.test(v)) || v.includes('..')) {
      this.errors[k] = `${label} must be an uploaded file.`;
    } else this.data[k] = v;
    return this;
  }
  email(k, { label = k, required = false } = {}) {
    this.text(k, { max: 160, required, label });
    const v = this.data[k];
    if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) this.errors[k] = `${label} must be a valid email address.`;
    return this;
  }
  result() {
    return { data: this.data, errors: Object.keys(this.errors).length ? this.errors : null };
  }
}

// Optional Hindi versions of a record's text. Only filled-in fields are kept; anything left
// empty falls back to the built-in translation, then to the English text.
function hindi(input, texts) {
  const f = new Fields(input);
  for (const [k, max] of Object.entries(texts)) f.text(k, { max, multiline: max > 300, label: `${k} (Hindi)` });
  const data = Object.fromEntries(Object.entries(f.data).filter(([, v]) => v.length));
  const errors = Object.fromEntries(Object.entries(f.errors).map(([k, v]) => [`hi.${k}`, v]));
  return { data, errors };
}

// A list and its Hindi lines, kept in step: line 3 of the Hindi belongs to line 3 of the English.
function pairedLists(input, key, { max, itemMax }) {
  const clean = (x, n) => String(x ?? '').replace(CTRL, '').trim().slice(0, n);
  const en = Array.isArray(input?.[key]) ? input[key] : [];
  const hi = Array.isArray(input?.hi?.[key]) ? input.hi[key] : [];
  const pairs = en.map((x, i) => [clean(x, itemMax), clean(hi[i], Math.round(itemMax * 1.4))]).filter(([x]) => x).slice(0, max);
  const lines = pairs.map(([, h]) => h);
  return { en: pairs.map(([x]) => x), hi: lines.some(Boolean) ? lines : [] };
}

function withHindi(f, input, texts) {
  const hi = hindi(input?.hi, texts);
  f.data.hi = hi.data;
  Object.assign(f.errors, hi.errors);
  return f.result();
}

export const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);

export function judgementSchema(input) {
  const f = new Fields(input)
    .text('title', { required: true, max: 200, label: 'Case title' })
    .text('slug', { max: 100 })
    .text('court', { required: true, max: 200, label: 'Court' })
    .text('presidingOfficer', { max: 120 })
    .text('caseNumber', { max: 160, label: 'Case number' })
    .text('firNumber', { max: 240 })
    .text('policeStation', { max: 120 })
    .text('sections', { max: 300 })
    .date('judgementDate', { label: 'Date of judgement' })
    .text('legalArea', { max: 80, label: 'Legal area' })
    .text('outcome', { max: 160 })
    .text('summary', { max: 3000, multiline: true })
    .text('counsel', { max: 200 })
    .text('language', { max: 40 })
    .int('pages', { max: 2000 })
    .file('document', { label: 'Judgement document' })
    .bool('documentPublic', true)
    .bool('published', true)
    .bool('featured', false)
    .int('sortOrder', { max: 100000 });
  f.data.slug = slugify(f.data.slug || f.data.title);
  return withHindi(f, input, {
    title: 240, court: 240, presidingOfficer: 160, caseNumber: 200, firNumber: 300, policeStation: 160,
    sections: 360, legalArea: 120, outcome: 220, summary: 4000, counsel: 260, language: 60,
  });
}

export function mediaSchema(input) {
  const f = new Fields(input)
    .text('url', { required: true, max: 500, label: 'YouTube URL' })
    .text('title', { required: true, max: 200, label: 'Title' })
    .text('description', { max: 1500, multiline: true })
    .date('date', { label: 'Date' })
    .text('category', { max: 60 })
    .file('thumbnail', { label: 'Thumbnail' })
    .bool('featured', false)
    .bool('published', true)
    .int('sortOrder');
  const yt = parseYouTubeUrl(f.data.url);
  if (!yt) f.errors.url = 'Enter a valid YouTube link (youtube.com/watch?v=… or youtu.be/…).';
  else {
    f.data.videoId = yt.id;
    f.data.start = yt.start;
  }
  return withHindi(f, input, { title: 260, description: 2000, category: 100 });
}

export function testimonialSchema(input) {
  const f = new Fields(input)
    .text('name', { required: true, max: 100, label: 'Name' })
    .text('designation', { max: 140 })
    .text('text', { required: true, max: 2000, multiline: true, label: 'Testimonial' })
    .int('rating', { min: 0, max: 5, def: 0 })
    .file('photo', { label: 'Photo' })
    .date('date', { label: 'Date' })
    .bool('featured', false)
    .bool('published', true)
    .int('sortOrder');
  return withHindi(f, input, { name: 140, designation: 200, text: 2600 });
}

export function gallerySchema(input) {
  const f = new Fields(input)
    .file('image', { required: true, label: 'Image' })
    .file('thumb', { label: 'Thumbnail' })
    .int('width', { max: 20000 })
    .int('height', { max: 20000 })
    .text('caption', { max: 240 })
    .text('alt', { max: 240 })
    .text('category', { max: 60 })
    .bool('featured', false)
    .bool('published', true)
    .int('sortOrder');
  return withHindi(f, input, { caption: 320, alt: 320, category: 100 });
}

export function enquirySchema(input) {
  const f = new Fields(input)
    .text('name', { required: true, max: 100, label: 'Name' })
    .email('email', { required: true, label: 'Email' })
    .text('phone', { max: 25, label: 'Phone' })
    .text('subject', { required: true, max: 150, label: 'Subject' })
    .text('message', { required: true, max: 5000, multiline: true, label: 'Message' })
    .bool('consent', false);
  const d = f.data;
  if (d.name && d.name.length < 2) f.errors.name = 'Please enter your full name.';
  if (d.phone && !/^[+0-9][0-9 ()-]{6,24}$/.test(d.phone)) f.errors.phone = 'Please enter a valid phone number.';
  if (d.message && d.message.length < 10) f.errors.message = 'Please describe your enquiry in a little more detail.';
  if (!d.consent) f.errors.consent = 'Please confirm that you have read the disclaimer.';
  return f.result();
}

const LISTS = {
  bio: { max: 12, itemMax: 1500 },
  roles: { max: 12, itemMax: 300 },
  courts: { max: 20, itemMax: 300 },
  education: { max: 12, itemMax: 300 },
  associations: { max: 20, itemMax: 300 },
  publications: { max: 30, itemMax: 300 },
};

export function settingsSchema(input) {
  const f = new Fields(input)
    .text('name', { required: true, max: 100, label: 'Name' })
    .text('honorific', { max: 20 })
    .text('designation', { max: 100 })
    .int('experienceYears', { min: 0, max: 80, def: 25 })
    .text('location', { max: 120 })
    .text('heroStatement', { max: 400, multiline: true })
    .text('principle', { max: 400, multiline: true })
    .text('enrolment', { max: 200 });

  const c = new Fields(input?.contact)
    .text('phone', { max: 40 })
    .text('whatsapp', { max: 40 })
    .email('email', { label: 'Email' })
    .text('address', { max: 400, multiline: true })
    .text('hours', { max: 120 })
    .url('mapUrl', { label: 'Map link' });
  const s = new Fields(input?.social)
    .url('youtube', { label: 'YouTube' })
    .url('instagram', { label: 'Instagram' })
    .url('linkedin', { label: 'LinkedIn' })
    .url('facebook', { label: 'Facebook' })
    .url('x', { label: 'X / Twitter' });

  const hi = hindi(input?.hi, { name: 140, designation: 140, location: 160, heroStatement: 600, principle: 600, enrolment: 260, address: 600, hours: 160 });

  for (const [k, limits] of Object.entries(LISTS)) {
    const list = pairedLists(input, k, limits);
    f.data[k] = list.en;
    if (list.hi.length) hi.data[k] = list.hi;
  }

  const box = (h, n) => new Fields(h).text('value', { max: n(24) }).text('label', { max: n(80) }).text('note', { max: n(80) }).result().data;
  const boxes = (Array.isArray(input?.highlights) ? input.highlights : [])
    .slice(0, 4)
    .map((h, i) => ({ en: box(h, (n) => n), hi: box(input?.hi?.highlights?.[i], (n) => Math.round(n * 1.5)) }))
    .filter((b) => b.en.value || b.en.label);
  hi.data.highlights = boxes.map((b) => b.hi);

  const areas = (Array.isArray(input?.practiceAreas) ? input.practiceAreas : []).slice(0, 30).map((a, i) => {
    const pa = new Fields(a)
      .text('id', { max: 40 })
      .text('title', { required: true, max: 100, label: `Practice area ${i + 1} title` })
      .text('description', { max: 600, multiline: true })
      .text('legalArea', { max: 200 })
      .text('note', { max: 200 })
      .bool('published', true);
    return pa.result();
  });
  hi.data.practiceAreas = {};
  for (const a of areas) {
    const t = input?.hi?.practiceAreas?.[a.data.id];
    if (!a.data.id || !t) continue;
    const d = new Fields(t).text('title', { max: 160 }).text('description', { max: 900, multiline: true }).result().data;
    if (d.title || d.description) hi.data.practiceAreas[a.data.id] = d;
  }

  const errors = { ...f.errors, ...hi.errors };
  for (const [k, v] of Object.entries(c.errors)) errors[`contact.${k}`] = v;
  for (const [k, v] of Object.entries(s.errors)) errors[`social.${k}`] = v;
  areas.forEach((a, i) => a.errors && Object.entries(a.errors).forEach(([k, v]) => (errors[`practiceAreas.${i}.${k}`] = v)));

  const data = {
    ...f.data,
    highlights: boxes.map((b) => b.en),
    contact: c.data,
    social: s.data,
    hi: hi.data,
    practiceAreas: areas.map((a, i) => ({ ...a.data, id: a.data.id || `pa-${Date.now().toString(36)}-${i}` })),
  };
  return { data, errors: Object.keys(errors).length ? errors : null };
}
