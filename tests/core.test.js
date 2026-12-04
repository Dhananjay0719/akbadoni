import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseYouTubeUrl, youTubeEmbedUrl } from '../shared/youtube.js';
import { mediaSchema, enquirySchema, judgementSchema, settingsSchema } from '../server/schemas.js';
import { createToken, currentAdmin, hashPassword } from '../server/auth.js';
import { config } from '../server/config.js';
import { migrateContent, V3 } from '../server/migrations.js';
import { hindi } from '../src/i18n/content.hi.js';

test('YouTube: accepts standard URL forms', () => {
  for (const u of [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ',
    'https://m.youtube.com/watch?v=dQw4w9WgXcQ&feature=share',
    'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    'https://www.youtube.com/live/dQw4w9WgXcQ',
  ]) assert.equal(parseYouTubeUrl(u)?.id, 'dQw4w9WgXcQ', u);
  assert.equal(parseYouTubeUrl('https://youtu.be/dQw4w9WgXcQ?t=1m30s').start, 90);
});

test('YouTube: rejects anything else', () => {
  for (const u of [
    'javascript:alert(1)',
    'https://evil.example/watch?v=dQw4w9WgXcQ',
    'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=short',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ"><script>',
    'ftp://youtu.be/dQw4w9WgXcQ',
    '',
    null,
  ]) assert.equal(parseYouTubeUrl(u), null, String(u));
  assert.equal(youTubeEmbedUrl('../../x'), null);
  assert.match(youTubeEmbedUrl('dQw4w9WgXcQ'), /^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?/);
});

test('media schema derives videoId from the URL, never from input', () => {
  const { data, errors } = mediaSchema({ url: 'https://youtu.be/dQw4w9WgXcQ', title: 'T', videoId: 'INJECTED' });
  assert.equal(errors, null);
  assert.equal(data.videoId, 'dQw4w9WgXcQ');
});

test('enquiry schema validates required fields and consent', () => {
  assert.ok(enquirySchema({}).errors.consent);
  const ok = enquirySchema({ name: 'Test Person', email: 'a@b.co', subject: 'Hi', message: 'A sufficiently long message', consent: true });
  assert.equal(ok.errors, null);
});

test('judgement schema rejects non-upload document paths and builds slugs', () => {
  assert.ok(judgementSchema({ title: 'X', court: 'Y', document: 'https://evil.example/a.pdf' }).errors.document);
  assert.ok(judgementSchema({ title: 'X', court: 'Y', document: '/files/../../etc/passwd' }).errors.document);
  assert.equal(judgementSchema({ title: 'State of Uttarakhand v. A & B', court: 'Y' }).data.slug, 'state-of-uttarakhand-v-a-and-b');
});

test('settings schema rejects javascript: links', () => {
  const { errors } = settingsSchema({ name: 'N', social: { youtube: 'javascript:alert(1)' } });
  assert.ok(errors['social.youtube']);
});

test('settings: Hindi lines stay with the English lines they belong to', () => {
  const { data, errors } = settingsSchema({
    name: 'N',
    roles: ['One', '  ', 'Three'],
    highlights: [{ value: '25+', label: 'Years' }, {}, { label: 'Third' }],
    practiceAreas: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }],
    hi: {
      name: ' नाम ',
      roles: ['एक', 'हटाया गया', 'तीन', 'अतिरिक्त'],
      courts: ['बिना अंग्रेज़ी'],
      highlights: [{ label: 'वर्ष' }, { label: 'हटाया गया' }, { label: 'तीसरा' }],
      practiceAreas: { b: { title: 'ब' }, gone: { title: 'x' } },
    },
  });
  assert.equal(errors, null);
  assert.deepEqual(data.roles, ['One', 'Three']);
  assert.deepEqual(data.hi.roles, ['एक', 'तीन']);
  assert.equal(data.hi.courts, undefined);
  assert.equal(data.hi.name, 'नाम');
  assert.deepEqual(data.hi.highlights.map((h) => h.label), ['वर्ष', 'तीसरा']);
  assert.deepEqual(Object.keys(data.hi.practiceAreas), ['b']);
});

test('password hash format', () => {
  assert.match(hashPassword('correct horse battery'), /^scrypt\$16384\$8\$1\$[^$]+\$[^$]+$/);
});

test('changing the password signs every device out', () => {
  const saved = { ...config.admin };
  try {
    config.admin.passwordHash = hashPassword('the first password');
    const req = { headers: { cookie: `akb_admin=${createToken(config.admin.email, 60_000)}` } };
    assert.equal(currentAdmin(req), config.admin.email);
    config.admin.passwordHash = hashPassword('a different password');
    assert.equal(currentAdmin(req), null);
    const other = { headers: { cookie: `akb_admin=${createToken('someone@else.com', 60_000)}` } };
    assert.equal(currentAdmin(other), null);
  } finally {
    Object.assign(config.admin, saved);
  }
});

test('seed: every judgement is complete, with a PDF that starts with %PDF- where the files are present', () => {
  const rows = JSON.parse(fs.readFileSync('seed/data/judgements.json', 'utf8'));
  assert.equal(rows.length, 22);
  // The PDFs are kept out of the public repository (see .gitignore), so a fresh clone has none.
  const pdfs = fs.existsSync('seed/uploads/judgements');
  for (const j of rows) {
    const file = `seed/uploads/judgements/${j.document.split('/').pop()}`;
    if (pdfs) {
      assert.ok(fs.existsSync(file), file);
      assert.equal(fs.readFileSync(file).subarray(0, 5).toString(), '%PDF-', file);
    }
    assert.ok(j.title && j.court && j.caseNumber && j.judgementDate, j.slug);
  }
  assert.equal(new Set(rows.map((r) => r.slug)).size, rows.length, 'unique slugs');
  assert.equal(new Set(rows.map((r) => r.legacyFile)).size, 22, 'every original file mapped once');
});

test('content v3: the unverified writ petitions area becomes Gangster Act, published', () => {
  const writs = { id: 'writs', title: V3.was.title, description: V3.was.description, legalArea: '', note: 'Carried over from the previous website. Not yet verified — publish once confirmed.', published: false };
  const bail = { id: 'bail', title: 'Bail', description: 'B', legalArea: '', note: '', published: true };
  const v2 = { name: 'N', contentVersion: 2, practiceAreas: [bail, writs], hi: { practiceAreas: { writs: { title: 'रिट' }, bail: { title: 'ज़मानत' } } } };
  const v3 = migrateContent(v2);
  assert.equal(v3.contentVersion, 3);
  assert.deepEqual(v3.practiceAreas.map((a) => a.id), ['bail', 'gangster-act']); // in the old area's place
  assert.deepEqual(v3.practiceAreas[1], V3.area);
  assert.equal(v3.practiceAreas[1].published, true);
  assert.deepEqual(Object.keys(v3.hi.practiceAreas), ['bail']);
  assert.equal(migrateContent(v3), null); // runs once

  // an area the admin has edited (or removed) is left exactly as it is
  const edited = migrateContent({ ...v2, practiceAreas: [bail, { ...writs, title: 'Writs (edited)' }] });
  assert.deepEqual(edited.practiceAreas.map((a) => a.title), ['Bail', 'Writs (edited)']);
  assert.deepEqual(migrateContent({ ...v2, practiceAreas: [bail] }).practiceAreas, [bail]);
});

test('content v3: the seed carries the new area, and its Hindi is built in', () => {
  const seed = JSON.parse(fs.readFileSync(new URL('../seed/data/settings.json', import.meta.url), 'utf8'));
  assert.equal(seed.contentVersion, 3);
  assert.deepEqual(seed.practiceAreas.find((a) => a.id === 'gangster-act'), V3.area);
  assert.ok(!seed.practiceAreas.some((a) => a.id === 'writs'));
  for (const k of ['title', 'description']) assert.match(hindi(V3.area[k]), /[ऀ-ॿ]/);
});
