// Turns the stored (English) content into the language being read. Records may carry their own
// Hindi (`hi`, entered in the admin portal), which wins over the built-in translations.
// `legalArea` and `category` stay in English because they are also filter keys; the translated
// wording is added alongside as `legalAreaLabel` / `categoryLabel`.

const J_TEXT = ['title', 'court', 'presidingOfficer', 'caseNumber', 'firNumber', 'policeStation', 'sections', 'outcome', 'summary', 'counsel', 'language'];

const en = (data) => ({
  ...data,
  judgements: data.judgements.map((j) => ({ ...j, legalAreaLabel: j.legalArea, search: '' })),
  gallery: data.gallery.map((g) => ({ ...g, categoryLabel: g.category })),
  media: data.media.map((m) => ({ ...m, categoryLabel: m.category })),
});

export function localise(data, lang, content) {
  if (!data) return data;
  if (lang !== 'hi' || !content) return en(data);
  const t = content.hindi;
  const own = (rec, key) => (rec.hi && typeof rec.hi[key] === 'string' && rec.hi[key].trim()) || t(rec[key]);
  const list = (rec, key) => (rec[key] || []).map((x, i) => rec.hi?.[key]?.[i] || t(x)); // line by line

  const s = data.settings;
  const settings = {
    ...s,
    nameEn: s.name,
    name: own(s, 'name'),
    honorific: t(s.honorific),
    designation: own(s, 'designation'),
    location: own(s, 'location'),
    heroStatement: own(s, 'heroStatement'),
    principle: own(s, 'principle'),
    enrolment: own(s, 'enrolment'),
    bio: list(s, 'bio'),
    roles: list(s, 'roles'),
    courts: list(s, 'courts'),
    education: list(s, 'education'),
    associations: list(s, 'associations'),
    publications: list(s, 'publications'),
    highlights: (s.highlights || []).map((h, i) => {
      const o = s.hi?.highlights?.[i] || {};
      return { ...h, value: o.value || t(h.value), label: o.label || t(h.label), note: o.note || t(h.note) };
    }),
    contact: { ...s.contact, address: s.hi?.address || s.contact?.address || '', hours: s.hi?.hours || s.contact?.hours || '' },
    practiceAreas: (s.practiceAreas || []).map((p) => {
      const o = s.hi?.practiceAreas?.[p.id] || {};
      return { ...p, title: o.title || t(p.title), description: o.description || t(p.description) };
    }),
  };

  return {
    ...data,
    settings,
    judgements: data.judgements.map((j) => {
      const out = { ...j, legalAreaLabel: t(j.legalArea), search: J_TEXT.map((k) => j[k]).join(' ') };
      for (const k of J_TEXT) out[k] = own(j, k);
      return out;
    }),
    gallery: data.gallery.map((g) => ({ ...g, caption: own(g, 'caption'), alt: own(g, 'alt'), categoryLabel: t(g.category) })),
    media: data.media.map((m) => ({ ...m, title: own(m, 'title'), description: own(m, 'description'), categoryLabel: t(m.category) })),
    testimonials: data.testimonials.map((x) => ({ ...x, text: own(x, 'text'), designation: own(x, 'designation') })),
  };
}
