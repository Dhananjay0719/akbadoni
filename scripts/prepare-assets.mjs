// One-off / repeatable asset pipeline.
//   node scripts/prepare-assets.mjs
//
// - Repairs the judgement PDFs (they begin with two stray bytes before "%PDF", which
//   breaks strict viewers such as pdf.js / iOS) and copies them to seed/uploads with
//   descriptive file names.
// - Writes seed/data/judgements.json from scripts/judgements.source.mjs.
// - Produces the full-length portrait crops and the gallery images.
//
// Not made here: public/images/portrait/* (cut-outs), og-default.jpg, portrait-square.jpg and the icons
// were prepared once for the December 2026 design.
//
// Originals in /assets and /judgements are never modified.

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { judgements } from './judgements.source.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const r = (...p) => path.join(root, ...p);

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const id = (seed) => crypto.createHash('sha1').update(seed).digest('hex').slice(0, 12);
const now = new Date().toISOString();

async function pdfs() {
  const out = [];
  for (const [i, j] of judgements.entries()) {
    const buf = await fs.readFile(r('judgements', j.source));
    const start = buf.indexOf('%PDF-');
    if (start < 0 || start > 1024) throw new Error(`${j.source}: not a PDF`);
    const clean = buf.subarray(start);
    const pages = (clean.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    const num = j.caseNumber.match(/(\d+)\/(\d{4})/);
    const slug = slugify(`${j.title.replace(/ & (Anr|Ors)\./, '')} ${num ? `${num[1]}-${num[2]}` : ''}`);
    const file = `${slug}.pdf`;
    await fs.writeFile(r('seed/uploads/judgements', file), clean);
    const { source, ...rest } = j;
    out.push({
      id: id(source),
      slug,
      ...rest,
      counsel: j.counsel || 'Shri Ajay Kumar Badoni',
      language: 'Hindi',
      pages,
      document: `/files/judgements/${file}`,
      documentPublic: true,
      legacyFile: source,
      featured: !!j.featured,
      published: true,
      sortOrder: i,
      createdAt: now,
      updatedAt: now,
    });
  }
  await fs.writeFile(r('seed/data/judgements.json'), JSON.stringify(out, null, 2));
  console.log(`judgements: ${out.length}`);
}

async function portraits() {
  const src = r('assets/profilepic');
  // Full-length (3:4) for the profile page — trims the blurred Instagram side padding.
  const full = { left: 180, top: 0, width: 1080, height: 1440 };
  for (const w of [540, 900]) {
    await sharp(src).extract(full).resize(w).webp({ quality: 80 }).toFile(r(`public/images/portrait-full-${w}.webp`));
  }
  console.log('portraits written');
}

const gallerySeed = [
  ['650935494', 'Addressing a programme of the District Legal Services Authority, Dehradun', 'Legal Services', true],
  ['651005437', 'On the dais at the District Legal Services Authority, Dehradun', 'Legal Services', true],
  ['650931074', 'Participants of a District Legal Services Authority programme, Dehradun', 'Legal Services', false],
  ['650997129', 'Session of a District Legal Services Authority programme', 'Legal Services', false],
  ['652092021', 'Proceedings in session, District Legal Services Authority, Dehradun', 'Legal Services', false],
  ['702589862', 'North Zone Regional Conference on “Enhancing Access to Justice”, Dehradun, April 2026', 'Conferences', true],
  ['702107052', 'At the North Zone Regional Conference on “Enhancing Access to Justice”', 'Conferences', false],
  ['703092067', 'In attendance at the conference sessions', 'Conferences', false],
  ['705177821', 'In conversation at the North Zone Regional Conference', 'Conferences', false],
  ['809373831', 'With colleagues at a professional gathering', 'Professional Events', true],
  ['809167732', 'At a professional gathering', 'Professional Events', false],
  ['809163218', 'At a professional gathering', 'Professional Events', false],
  ['809201791', 'Arriving at a professional gathering', 'Professional Events', false],
  ['809201823', 'Among attendees at a professional gathering', 'Professional Events', false],
  ['808943218', 'At a professional gathering', 'Professional Events', false],
];

async function gallery() {
  const files = await fs.readdir(r('assets'));
  const items = [];
  for (const [i, [key, caption, category, featured]] of gallerySeed.entries()) {
    const f = files.find((x) => x.includes(`_${key}_`));
    if (!f) throw new Error(`missing ${key}`);
    const name = `gallery-${key}`;
    const img = sharp(r('assets', f)).rotate();
    const meta = await img.metadata();
    await img.clone().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toFile(r('seed/uploads/gallery', `${name}.webp`));
    await img.clone().resize({ width: 640 }).webp({ quality: 72 }).toFile(r('seed/uploads/gallery', `${name}-640.webp`));
    items.push({
      id: id(key),
      image: `/files/gallery/${name}.webp`,
      thumb: `/files/gallery/${name}-640.webp`,
      width: meta.width,
      height: meta.height,
      caption,
      alt: `Ajay Kumar Badoni — ${caption}`,
      category,
      featured,
      published: true,
      sortOrder: i,
      createdAt: now,
      updatedAt: now,
    });
  }
  await fs.writeFile(r('seed/data/gallery.json'), JSON.stringify(items, null, 2));
  console.log(`gallery: ${items.length}`);
}

await pdfs();
await portraits();
await gallery();
