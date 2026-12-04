// Server-side SEO: per-route <title>, meta description, canonical, Open Graph / Twitter
// tags and JSON-LD are injected into index.html, together with the initial content so
// the app renders without a second request. The canonical domain comes from SITE_URL.
// Every public page also exists in Hindi at the same address with ?lang=hi.

import en from '../src/i18n/en.js';
import hi from '../src/i18n/hi.js';
import * as hindiContent from '../src/i18n/content.hi.js';
import { localise } from '../src/lib/localise.js';
import { config } from './config.js';
import { publicSite } from './content.js';

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const clip = (s, n = 158) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : t;
};

export function baseUrl(req) {
  return config.siteUrl || `${req.protocol}://${req.get('host')}`;
}

const STATIC = [
  ['/', 1.0, 'weekly'],
  ['/about', 0.9, 'monthly'],
  ['/practice-areas', 0.8, 'monthly'],
  ['/judgements', 0.9, 'weekly'],
  ['/gallery', 0.6, 'monthly'],
  ['/media', 0.6, 'weekly'],
  ['/testimonials', 0.5, 'monthly'],
  ['/contact', 0.8, 'yearly'],
  ['/disclaimer', 0.3, 'yearly'],
  ['/privacy', 0.3, 'yearly'],
];

// Titles are the ones the app itself sets (src/i18n); descriptions are written here.
const COPY = { en, hi };
const DESCRIBE = {
  en: {
    eyebrow: 'Advocate · Vikasnagar & Dehradun',
    home: (n, y) => `${n}, advocate from Vikasnagar with ${y}+ years in the Vikasnagar and Dehradun courts: criminal defence, family court, land, IT and civil matters.`,
    about: (n, y, role) => `Profile of ${n}, advocate at Vikasnagar and Dehradun${role ? `, ${role}` : ''}. ${y}+ years of practice, courts and notable judgements.`,
    practice: (n, areas) => `${areas}. Practice of ${n}, advocate at Vikasnagar and Dehradun.`,
    judgements: (n, k) => `${k} judgements of the Vikasnagar and Dehradun courts in cases defended by ${n}, with case details and the original judgement documents.`,
    defence: (n) => `Defence: ${n}.`,
    gallery: (n) => `Photographs of ${n} at legal services programmes, conferences and professional gatherings.`,
    media: (n) => `Video appearances and news coverage featuring ${n}.`,
    testimonials: (n) => `Testimonials about ${n}.`,
    contact: (n, c) => `${[c.phone && `Call ${c.phone}`, c.email && `write to ${c.email}`].filter(Boolean).join(' or ')}${c.phone || c.email ? '. ' : ''}Office of ${n}, advocate at Vikasnagar and Dehradun, Uttarakhand.`,
    disclaimer: 'Legal disclaimer for this website, in accordance with the rules of the Bar Council of India.',
    privacy: 'How this website handles information submitted through the enquiry form.',
    missing: 'The page you were looking for could not be found.',
    service: (y) => `Law practice before the courts at Vikasnagar and Dehradun, Uttarakhand: criminal defence, family court, land and property, information technology and civil matters. ${y}+ years of legal experience.`,
  },
  hi: {
    eyebrow: 'अधिवक्ता · विकासनगर एवं देहरादून',
    home: (n, y) => `${n}, अधिवक्ता — विकासनगर एवं देहरादून के न्यायालयों में ${y}+ वर्ष: फौजदारी, पारिवारिक न्यायालय, भूमि, आईटी एवं दीवानी मामले।`,
    about: (n, y, role) => `${n} का परिचय: विकासनगर एवं देहरादून में अधिवक्ता${role ? `, ${role}` : ''}। ${y}+ वर्षों की वकालत।`,
    practice: (n, areas) => `${areas}। ${n}, अधिवक्ता, विकासनगर एवं देहरादून।`,
    judgements: (n, k) => `विकासनगर एवं देहरादून के न्यायालयों के ${k} निर्णय, जिनमें बचाव पक्ष की पैरवी ${n} ने की — वाद का विवरण एवं मूल निर्णय।`,
    defence: (n) => `बचाव पक्ष: ${n}।`,
    gallery: (n) => `विधिक सेवा कार्यक्रमों, सम्मेलनों एवं आयोजनों में ${n} के चित्र।`,
    media: (n) => `समाचारों एवं साक्षात्कारों में ${n}।`,
    testimonials: (n) => `${n} के विषय में मुवक्किलों एवं सहकर्मियों के विचार।`,
    contact: (n, c) => `${[c.phone && `फ़ोन ${c.phone}`, c.email && `ई-मेल ${c.email}`].filter(Boolean).join(', ')}${c.phone || c.email ? '। ' : ''}${n}, अधिवक्ता, विकासनगर एवं देहरादून, उत्तराखण्ड।`,
    disclaimer: 'भारतीय विधिज्ञ परिषद के नियमों के अनुसार इस वेबसाइट का अस्वीकरण।',
    privacy: 'पूछताछ प्रपत्र से मिली जानकारी का यह वेबसाइट किस प्रकार उपयोग करती है।',
    missing: 'जो पृष्ठ आप खोज रहे हैं वह उपलब्ध नहीं है।',
    service: (y) => `विकासनगर एवं देहरादून, उत्तराखण्ड के न्यायालयों में वकालत: फौजदारी, पारिवारिक, भूमि, सूचना प्रौद्योगिकी एवं दीवानी मामले। ${y}+ वर्षों का अनुभव।`,
  },
};

function personLd(site, base, d) {
  const s = site.settings;
  const sameAs = Object.values(s.social || {}).filter(Boolean);
  const address = { '@type': 'PostalAddress', addressLocality: 'Vikasnagar', addressRegion: 'Uttarakhand', addressCountry: 'IN' };
  const person = {
    '@type': 'Person',
    '@id': `${base}/#person`,
    name: s.name,
    ...(s.nameEn && s.nameEn !== s.name ? { alternateName: s.nameEn } : {}),
    jobTitle: s.designation || 'Advocate',
    url: `${base}/`,
    image: `${base}/images/portrait-square.jpg`,
    address,
    homeLocation: { '@type': 'Place', name: 'Vikasnagar, Dehradun, Uttarakhand' },
    knowsAbout: s.practiceAreas.map((p) => p.title),
    worksFor: { '@id': `${base}/#practice` },
  };
  if (sameAs.length) person.sameAs = sameAs;
  const service = {
    '@type': 'LegalService',
    '@id': `${base}/#practice`,
    name: `${s.name}, ${s.designation || 'Advocate'}`,
    url: `${base}/`,
    image: `${base}/images/og-default.jpg`,
    founder: { '@id': `${base}/#person` },
    description: d.service(s.experienceYears || 35),
    areaServed: [
      { '@type': 'City', name: 'Vikasnagar' },
      { '@type': 'City', name: 'Dehradun' },
      { '@type': 'AdministrativeArea', name: 'Dehradun district, Uttarakhand' },
    ],
    knowsAbout: s.practiceAreas.map((p) => p.title),
    knowsLanguage: ['en', 'hi'],
    address: { ...address },
  };
  if (s.contact?.phone) service.telephone = s.contact.phone;
  if (s.contact?.email) service.email = s.contact.email;
  if (s.contact?.address) service.address.streetAddress = s.contact.address.replace(/\n/g, ', ');
  return [person, service];
}

function breadcrumb(base, items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${base}${path}` })),
  };
}

/** Resolve page metadata for a path. Returns null for unknown routes (→ 404). */
function routeMeta(pathname, site, base, lang) {
  const c = COPY[lang];
  const d = DESCRIBE[lang];
  const s = site.settings;
  const name = s.name || 'Ajay Kumar Badoni';
  const years = s.experienceYears || 35;
  const brand = `${name}, ${c.common.advocate}`;
  const p = pathname.replace(/\/+$/, '') || '/';

  const page = (title, description, extra = {}) => ({ title, description: clip(description), ...extra });
  const crumbs = (label, path) => [breadcrumb(base, [[c.common.home, '/'], [label, path]])];
  const areas = s.practiceAreas.map((a) => a.title);

  if (p === '/') {
    return page(c.hero.meta(name), d.home(name, years), {
      ld: [{ '@type': 'WebSite', '@id': `${base}/#website`, url: `${base}/`, name: brand, inLanguage: ['en-IN', 'hi-IN'] }, ...personLd(site, base, d)],
      h1: name,
      paras: [s.heroStatement, ...(s.roles || [])],
      items: areas.map((t) => [t, '/practice-areas']),
      preloadHero: true,
    });
  }
  if (p === '/about') return page(c.about.meta(name), d.about(name, years, s.roles?.[0]), { ld: [...personLd(site, base, d), ...crumbs(c.about.crumb, '/about')], h1: name, paras: s.bio });
  if (p === '/practice-areas') return page(c.practice.meta(name), d.practice(name, areas.slice(0, 5).join(', ')), { ld: crumbs(c.practice.crumb, p), h1: c.practice.title, sections: s.practiceAreas.map((a) => [a.title, a.description]) });
  if (p === '/judgements') return page(c.judgements.meta(name), d.judgements(name, site.judgements.length), { ld: crumbs(c.judgements.crumb, p), h1: c.judgements.title, items: site.judgements.map((j) => [j.title, `/judgements/${j.slug}`]) });
  if (p.startsWith('/judgements/')) {
    let slug = '';
    try {
      slug = decodeURIComponent(p.slice('/judgements/'.length));
    } catch {
      return null; // a malformed address
    }
    const j = site.judgements.find((x) => x.slug === slug);
    if (!j) return null;
    const facts = [j.caseNumber, j.court, j.judgementDate && j.judgementDate.split('-').reverse().join('.')].filter(Boolean).join(', ');
    const stop = lang === 'hi' ? '।' : '.';
    return page(`${j.title} — ${c.detail.metaSuffix}`, `${facts}${stop} ${j.outcome ? `${j.outcome}${stop} ` : ''}${d.defence(name)}`, {
      type: 'article',
      ld: [breadcrumb(base, [[c.common.home, '/'], [c.judgements.crumb, '/judgements'], [j.title, p]])],
      h1: j.title,
      paras: [facts, j.summary],
    });
  }
  if (p === '/gallery') return page(c.gallery.meta(name), d.gallery(name), { ld: crumbs(c.gallery.crumb, p), h1: c.gallery.title });
  if (p === '/media') return page(c.media.meta(name), d.media(name), { ld: crumbs(c.media.crumb, p), h1: c.media.title });
  if (p === '/testimonials') return page(c.testimonials.meta(name), d.testimonials(name), { ld: crumbs(c.nav.testimonials, p), h1: c.testimonials.title });
  if (p === '/contact') return page(c.contact.meta(name), d.contact(name, s.contact || {}), { ld: [...personLd(site, base, d), ...crumbs(c.contact.crumb, p)], h1: c.contact.title });
  if (p === '/disclaimer') return page(`${c.legal.disclaimer.title} — ${brand}`, d.disclaimer, { h1: c.legal.disclaimer.title });
  if (p === '/privacy') return page(`${c.legal.privacy.title} — ${brand}`, d.privacy, { h1: c.legal.privacy.title });
  // Private: served to anyone (it is only the sign-in page), shown to no search engine.
  if (p === '/admin' || p.startsWith('/admin/')) return page('Website administration', 'Sign-in page.', { noindex: true, private: true, h1: 'Website administration' });
  if (p === '/diary' || p.startsWith('/diary/')) return page(`${s.nameEn || name} — Case Diary`, 'Private.', { noindex: true, private: true, h1: 'Case Diary' });
  return null;
}

/** The page as plain HTML: for visitors without JavaScript, and until the app has loaded. */
function prerender(m, site, c, d, query) {
  if (m.private) return '';
  const s = site.settings;
  const contact = s.contact || {};
  const link = (to, label) => `<a href="${esc(to + query)}">${esc(label)}</a>`;
  const reach = [
    contact.phone && `<a href="tel:${esc(contact.phone.replace(/[^+\d]/g, ''))}">${esc(contact.phone)}</a>`,
    contact.email && `<a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a>`,
  ].filter(Boolean);
  const nav = [['/', c.nav.home], ['/about', c.nav.about], ['/practice-areas', c.nav.practiceFull], ['/judgements', c.nav.judgements], ['/gallery', c.nav.gallery], ['/contact', c.nav.contact]];
  return [
    '<div class="prerender">',
    `<p class="prerender-eyebrow">${esc(d.eyebrow)}</p><h1>${esc(m.h1)}</h1>`,
    (m.paras?.filter(Boolean).length ? m.paras.filter(Boolean) : [m.description]).map((t) => `<p>${esc(t)}</p>`).join(''),
    (m.sections || []).map(([t, x]) => `<h2>${esc(t)}</h2><p>${esc(x)}</p>`).join(''),
    m.items?.length ? `<ul>${m.items.map(([t, u]) => `<li>${link(u, t)}</li>`).join('')}</ul>` : '',
    reach.length ? `<p>${reach.join(' · ')}</p>` : '',
    `<nav aria-label="Site">${nav.map(([u, t]) => link(u, t)).join(' · ')}</nav>`,
    '</div>',
  ].join('');
}

export async function renderPage(template, req) {
  const raw = await publicSite();
  const lang = req.query.lang === 'hi' ? 'hi' : 'en';
  const c = COPY[lang];
  const d = DESCRIBE[lang];
  const site = localise(raw, lang, hindiContent);
  const base = baseUrl(req);
  const meta = routeMeta(req.path, site, base, lang);
  const status = meta ? 200 : 404;
  const brand = `${site.settings.name}, ${c.common.advocate}`;
  const m = meta || { title: `${c.notFound.meta} — ${brand}`, description: d.missing, noindex: true, h1: c.notFound.title };
  const page = `${base}${req.path === '/' ? '/' : req.path.replace(/\/+$/, '')}`;
  const query = lang === 'hi' ? '?lang=hi' : '';
  const image = `${base}/images/og-default.jpg`;
  const noindex = m.noindex || !config.allowIndexing;

  const head = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    noindex ? `<meta name="robots" content="noindex, nofollow${m.private ? ', noarchive' : ''}" />` : '<meta name="robots" content="index, follow, max-image-preview:large" />',
    ...(meta && !m.noindex
      ? [
          `<link rel="canonical" href="${esc(page + query)}" />`,
          `<link rel="alternate" hreflang="en-IN" href="${esc(page)}" />`,
          `<link rel="alternate" hreflang="hi-IN" href="${esc(page)}?lang=hi" />`,
          `<link rel="alternate" hreflang="x-default" href="${esc(page)}" />`,
        ]
      : []),
    ...(m.private
      ? []
      : [
          `<meta property="og:type" content="${m.type || 'website'}" />`,
          `<meta property="og:site_name" content="${esc(brand)}" />`,
          `<meta property="og:title" content="${esc(m.title)}" />`,
          `<meta property="og:description" content="${esc(m.description)}" />`,
          `<meta property="og:url" content="${esc(page + query)}" />`,
          `<meta property="og:image" content="${esc(image)}" />`,
          '<meta property="og:image:width" content="1200" />',
          '<meta property="og:image:height" content="630" />',
          `<meta property="og:image:alt" content="${esc(brand)}" />`,
          `<meta property="og:locale" content="${lang === 'hi' ? 'hi_IN' : 'en_IN'}" />`,
          `<meta property="og:locale:alternate" content="${lang === 'hi' ? 'en_IN' : 'hi_IN'}" />`,
          '<meta name="geo.region" content="IN-UT" />',
          '<meta name="geo.placename" content="Vikasnagar, Dehradun, Uttarakhand" />',
          '<meta name="twitter:card" content="summary_large_image" />',
          `<meta name="twitter:title" content="${esc(m.title)}" />`,
          `<meta name="twitter:description" content="${esc(m.description)}" />`,
          `<meta name="twitter:image" content="${esc(image)}" />`,
        ]),
    config.googleVerification ? `<meta name="google-site-verification" content="${esc(config.googleVerification)}" />` : '',
    // the hero's photograph (CHAMBER_PHOTO in src/home/HeroFrame.jsx)
    m.preloadHero ? '<link rel="preload" as="image" href="/images/portrait/chamber-864.webp" imagesrcset="/images/portrait/chamber-576.webp 576w, /images/portrait/chamber-864.webp 864w, /images/portrait/chamber-1152.webp 1152w" imagesizes="(min-width: 1024px) 29rem, 76vw" fetchpriority="high" />' : '',
    m.ld ? `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': m.ld })}</script>` : '',
  ].filter(Boolean).join('\n    ');

  const html = template
    .replace('<html lang="en-IN">', () => `<html lang="${lang === 'hi' ? 'hi-IN' : 'en-IN'}">`)
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace('<!--app-head-->', () => head)
    .replace('<!--app-body-->', () => prerender(m, site, c, d, query))
    .replace('<!--app-data-->', () => `<script id="__SITE__" type="application/json">${json(raw)}</script>`);
  return { status, html, noindex };
}

export async function sitemap(req) {
  const site = await publicSite();
  const base = baseUrl(req);
  const entry = (path, rest) => {
    const loc = esc(base + path);
    return `<url><loc>${loc}</loc><xhtml:link rel="alternate" hreflang="en-IN" href="${loc}"/><xhtml:link rel="alternate" hreflang="hi-IN" href="${loc}?lang=hi"/>${rest}</url>`;
  };
  const urls = STATIC.filter(([p]) => (p === '/media' ? site.media.length : p === '/testimonials' ? site.testimonials.length : true)).map(
    ([p, pr, cf]) => entry(p, `<changefreq>${cf}</changefreq><priority>${pr.toFixed(1)}</priority>`),
  );
  for (const j of site.judgements) {
    urls.push(entry(`/judgements/${j.slug}`, `${j.updatedAt ? `<lastmod>${j.updatedAt.slice(0, 10)}</lastmod>` : ''}<changefreq>yearly</changefreq><priority>0.7</priority>`));
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}

// The case diary is not listed here on purpose: it answers "noindex" (header and tag), which search
// engines can only obey on pages they are allowed to read.
export function robots(req) {
  const base = baseUrl(req);
  if (!config.allowIndexing) return 'User-agent: *\nDisallow: /\n';
  return `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`;
}
