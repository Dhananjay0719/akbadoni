// Content updates that ship with a release. Each runs once (tracked by settings.contentVersion)
// and only touches values that still hold their original text — anything edited in the admin
// portal since is left exactly as it is.

import { isDeepStrictEqual } from 'node:util';

const CARRIED_OVER = /^Carried over from the previous website/;

// ── Version 2 · December 2026 ───────────────────────────────────────────────
// Contact details; the Legal Aid Defence Counsel office is now a former one; practice extended
// from criminal law to family court, land, IT and other matters.
const V2 = {
  contact: { phone: '+91 94120 09051', email: 'akbadoni1971@gmail.com' },
  replace: {
    heroStatement: [
      'Over twenty-five years at the Bar in Vikasnagar and Dehradun, with a practice devoted to criminal trial and appellate advocacy.',
      'Over twenty-five years at the Bar in Vikasnagar and Dehradun: criminal trials and appeals, family court, land and IT matters.',
    ],
    roles: [
      ['Chief Legal Aid Defence Counsel, Dehradun (as recorded in court judgements)'],
      ['Ex Chief Legal Aid Defence Counsel, Dehradun'],
    ],
    courts: [
      [
        'Courts at Vikasnagar, including the Court of the Additional Sessions Judge, Vikasnagar',
        'Sessions Courts, Dehradun',
        'Special Courts (POCSO) and Fast Track Special Courts, Dehradun',
      ],
      [
        'Courts at Vikasnagar, including the Court of the Additional Sessions Judge, Vikasnagar',
        'Sessions Courts, Dehradun',
        'Special Courts (POCSO) and Fast Track Special Courts, Dehradun',
        'Family, civil and revenue courts at Vikasnagar and Dehradun',
      ],
    ],
    highlights: [
      [
        { value: '25+', label: 'Years of legal practice' },
        { value: 'Hundreds', label: 'Criminal matters conducted' },
        { value: 'Vikasnagar', label: 'and Dehradun courts — trial and appellate practice' },
        { value: '', label: 'Criminal Trial & Appellate Advocacy', note: 'Sessions, Special & Fast Track Courts' },
      ],
      [
        { value: '25+', label: 'Years of legal practice' },
        { value: 'Hundreds', label: 'Criminal matters conducted' },
        { value: 'Vikasnagar', label: 'and Dehradun courts — trial and appellate practice' },
        { value: '', label: 'Criminal, Family, Land & IT Matters', note: 'Trial & appellate practice' },
      ],
    ],
  },
  bio: [
    [
      'Ajay Kumar Badoni is an advocate from Vikasnagar, Dehradun, with more than twenty-five years of legal practice before the courts at Vikasnagar and Dehradun, Uttarakhand. His work is centred on criminal trials and appeals, including cases before the Special and Fast Track Courts that try offences under the Protection of Children from Sexual Offences (POCSO) Act.',
      'Ajay Kumar Badoni is an advocate from Vikasnagar, Dehradun, with more than twenty-five years of legal practice before the courts at Vikasnagar and Dehradun, Uttarakhand. Criminal trials and appeals are at the centre of his work, including cases before the Special and Fast Track Courts that try offences under the Protection of Children from Sexual Offences (POCSO) Act. He also appears in family court, land and property, information technology and other civil matters.',
    ],
    [
      'Judgements of the Dehradun courts record his appearance as Chief Legal Aid Defence Counsel, Dehradun — representation provided through the legal aid defence counsel system to accused persons who are entitled to legal aid.',
      'He is Ex Chief Legal Aid Defence Counsel, Dehradun. Judgements of the Dehradun courts record his appearance in that office, defending accused persons entitled to representation through the legal aid defence counsel system.',
    ],
  ],
  // In display order. `was` is the original text; an area without it is new.
  areas: [
    {
      id: 'criminal-trials',
      was: {
        title: 'Criminal Trial Defence',
        description: 'Representation of the accused in sessions trials — from the framing of charges, through the examination and cross-examination of witnesses, to final arguments and judgement.',
      },
      title: 'Criminal Defence',
      description: 'Defence of the accused before the Magistrates’ and Sessions Courts — from the framing of charges, through the examination and cross-examination of witnesses, to final arguments and judgement.',
    },
    {
      id: 'family-court',
      title: 'Family Court Matters',
      description: 'Divorce and judicial separation, maintenance, custody and guardianship of children, restitution of conjugal rights, and proceedings under the Protection of Women from Domestic Violence Act, 2005.',
    },
    {
      id: 'land-property',
      title: 'Land & Property Matters',
      description: 'Title, possession and boundary disputes, partition suits, declarations and injunctions, and mutation and demarcation proceedings before the revenue authorities.',
    },
    {
      id: 'it-cyber',
      title: 'IT & Cyber Matters',
      description: 'Matters under the Information Technology Act, 2000 — online fraud, identity theft, unauthorised access, and offences involving social media, electronic communication and digital evidence.',
    },
    { id: 'pocso' },
    { id: 'serious-offences' },
    { id: 'criminal-appeals' },
    {
      id: 'bail',
      was: { description: 'Applications for regular and anticipatory bail.' },
      description: 'Applications for regular and anticipatory bail before the courts at Vikasnagar and Dehradun.',
      publish: true,
    },
    { id: 'ndps', publish: true },
    {
      id: 'white-collar',
      was: { title: 'White Collar Crime' },
      title: 'Economic & White-Collar Offences',
      publish: true,
    },
    {
      id: 'civil-other',
      title: 'Civil & Other Matters',
      description: 'Civil suits and injunctions, cheque dishonour under Section 138 of the Negotiable Instruments Act, motor accident claims, consumer disputes, legal notices and drafting.',
    },
    {
      id: 'legal-aid',
      was: {
        description: 'Representation of accused persons through the legal aid defence counsel system at Dehradun, ensuring that the right to a defence does not depend on the ability to pay.',
      },
      description: 'Experience as Ex Chief Legal Aid Defence Counsel, Dehradun, of defending accused persons entitled to legal aid — so that the right to a defence does not depend on the ability to pay.',
    },
  ],
};

function toV2(s) {
  const next = { ...s, contact: { ...(s.contact || {}) } };
  for (const [k, v] of Object.entries(V2.contact)) if (!next.contact[k]) next.contact[k] = v;
  for (const [k, [was, now]] of Object.entries(V2.replace)) if (isDeepStrictEqual(sortKeys(next[k]), sortKeys(was))) next[k] = now;
  if (Array.isArray(next.bio)) next.bio = next.bio.map((p) => (V2.bio.find(([was]) => was === p) || [])[1] || p);

  const current = new Map((next.practiceAreas || []).map((a) => [a.id, a]));
  const ordered = [];
  for (const a of V2.areas) {
    const have = current.get(a.id);
    current.delete(a.id);
    if (!have) {
      // New area. (An area that existed before and has been removed by the admin stays removed.)
      if (a.title && !a.was) ordered.push({ id: a.id, title: a.title, description: a.description, legalArea: '', note: '', published: true });
      continue;
    }
    const area = { ...have };
    for (const k of ['title', 'description']) if (a[k] && a.was?.[k] === area[k]) area[k] = a[k];
    if (a.publish && !area.published && CARRIED_OVER.test(area.note || '')) {
      area.published = true;
      area.note = '';
    }
    ordered.push(area);
  }
  next.practiceAreas = [...ordered, ...current.values()];
  return next;
}

// Postgres jsonb does not keep key order, so compare objects with their keys sorted.
function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  return v;
}

// ── Version 3 · December 2026 ───────────────────────────────────────────────
// The unverified "Constitutional & Writ Petitions" area becomes Gangster Act cases, published, in
// the owner's words. Only while the old area still holds its original title and description.
export const V3 = {
  was: { id: 'writs', title: 'Constitutional & Writ Petitions', description: 'Writ petitions for the protection of fundamental rights.' },
  area: {
    id: 'gangster-act',
    title: 'Gangster Act',
    description:
      'Gangster Act cases involve prosecutions, gang-chart approvals, property attachments, and court challenges under laws like the Uttar Pradesh Gangsters and Anti-Social Activities (Prevention) Act, 1986 and its 2021 Rules, which target organized crime and anti-social activities for temporary gain or public disturbance.',
    legalArea: '',
    note: '',
    published: true,
  },
};

function toV3(s) {
  const areas = s.practiceAreas || [];
  const i = areas.findIndex((a) => a.id === V3.was.id);
  const old = areas[i];
  if (!old || old.title !== V3.was.title || old.description !== V3.was.description || areas.some((a) => a.id === V3.area.id)) return s;
  const next = { ...s, practiceAreas: areas.map((a, j) => (j === i ? { ...V3.area } : a)) };
  // Hindi kept for the old area (by its id) no longer belongs to anything
  if (next.hi?.practiceAreas?.[V3.was.id]) {
    const hiAreas = { ...next.hi.practiceAreas };
    delete hiAreas[V3.was.id];
    next.hi = { ...next.hi, practiceAreas: hiAreas };
  }
  return next;
}

// ── Version 4 · December 2026 ───────────────────────────────────────────────
// Thirty-five years at the Bar, not twenty-five; and the Instagram page. Only wording that still
// says twenty-five changes, and the Instagram address is added only if none has been entered.
export const V4 = { instagram: 'https://www.instagram.com/badoniajaykumar' };

const TWENTY_FIVE = [
  [/\b([Tt])wenty-five years/g, (_, t) => `${t === 'T' ? 'T' : 't'}hirty-five years`],
  [/\b25(\+?) years/g, '35$1 years'],
  [/पच्चीस वर्ष/g, 'पैंतीस वर्ष'],
  [/\b25(\+?) वर्ष/g, '35$1 वर्ष'],
];
export const thirtyFive = (t) => (typeof t === 'string' ? TWENTY_FIVE.reduce((x, [re, to]) => x.replace(re, to), t) : t);

/** The profile wording in English, or in the Hindi kept beside it (`hi`). */
function profileIn35(o) {
  if (!o || typeof o !== 'object') return o;
  const out = { ...o };
  for (const k of ['heroStatement', 'principle', 'enrolment']) if (typeof out[k] === 'string') out[k] = thirtyFive(out[k]);
  for (const k of ['bio', 'roles', 'education', 'associations', 'publications']) if (Array.isArray(out[k])) out[k] = out[k].map((x) => thirtyFive(x));
  if (Array.isArray(out.highlights)) out.highlights = out.highlights.map((h) => (h?.value === '25+' ? { ...h, value: '35+' } : h));
  return out;
}

function toV4(s) {
  const next = profileIn35(s);
  if (next.hi) next.hi = profileIn35(next.hi);
  if (Number(next.experienceYears) === 25) next.experienceYears = 35;
  if (!next.social?.instagram) next.social = { ...(next.social || {}), instagram: V4.instagram };
  return next;
}

export const CONTENT_VERSION = 4;

/** Returns updated settings, or null when nothing needs to change. Each update runs once, in order. */
export function migrateContent(settings) {
  const from = Number(settings.contentVersion) || 1;
  if (from >= CONTENT_VERSION) return null;
  let next = settings;
  if (from < 2) next = toV2(next);
  if (from < 3) next = toV3(next);
  if (from < 4) next = toV4(next);
  return { ...next, contentVersion: CONTENT_VERSION };
}
