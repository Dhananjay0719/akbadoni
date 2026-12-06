// Case diary rules, run against a real store. By default that is the JSON file store in a
// temporary folder; with DATABASE_URL set, the same tests run against Postgres.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.STORAGE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'diary-test-'));
const { createDiary, DiaryError } = await import('../server/diary/model.js');
const { store } = process.env.DATABASE_URL ? await import('../server/diary/store-pg.js') : await import('../server/diary/store-json.js');
const { RESOLVED, addMonths, dayOfYear, isDate, monthGrid, orderStages, todayIST } = await import('../shared/diary.js');
const { DEFAULT_STAGES, canonicalStage } = await import('../shared/diary.js');
const { updateStages } = await import('../server/diary/index.js');

await store.init();
const diary = createDiary(store);
const TODAY = '2026-12-03';

const base = { court: 'ASJ Vikasnagar', caseNo: 'ST 118/2022', party: 'State v. A', stage: 'Prosecution Evidence' };
const add = async (o = {}) => (await diary.create({ date: TODAY, ...base, ...o })).entry;
const up = async (id, patch) => (await diary.update(id, patch, { today: TODAY })).entry;
const on = async (date) => (await diary.day(date)).map((r) => r.party);
const chain = async (caseId) => (await diary.history(caseId)).map((r) => [r.prevDate, r.date, r.nextDate, r.stage]);
const fails = (p, code) => assert.rejects(p, (e) => e instanceof DiaryError && (!code || e.code === code || assert.fail(`expected ${code}, got ${e.code}: ${e.message}`)));

beforeEach(async () => {
  const dates = Object.keys(await store.range('1900-01-01', '2199-12-31', false));
  const ids = (await Promise.all(dates.map((d) => store.day(d)))).flat().map((r) => r.id);
  await store.transaction((tx) => tx.remove(ids));
  await store.setMeta({});
});

test('a next date carries the case to that page, with the previous date filled in', async () => {
  const e = await add({ nextDate: '2026-12-18' });
  assert.equal(e.nextDate, '2026-12-18');
  const [next] = await diary.day('2026-12-18');
  assert.equal(next.prevDate, TODAY);
  assert.deepEqual([next.court, next.caseNo, next.party, next.stage, next.nextDate], [base.court, base.caseNo, base.party, 'Prosecution Evidence', '']);
  assert.equal(next.caseId, e.caseId);
});

test('the case keeps moving forward, even into the next year', async () => {
  const e = await add({ prevDate: '2026-11-12', nextDate: '2026-12-18' });
  const [b] = await diary.day('2026-12-18');
  await up(b.id, { stage: 'Argument', nextDate: '2027-01-06' });
  assert.deepEqual(await chain(e.caseId), [
    ['2026-11-12', TODAY, '2026-12-18', 'Prosecution Evidence'],
    [TODAY, '2026-12-18', '2027-01-06', 'Argument'],
    ['2026-12-18', '2027-01-06', '', 'Argument'],
  ]);
});

test('changing a next date moves the case; clearing it takes the case off that page', async () => {
  const e = await add({ nextDate: '2026-12-18' });
  await up(e.id, { nextDate: '2026-12-21' });
  assert.deepEqual(await on('2026-12-18'), []);
  assert.deepEqual(await on('2026-12-21'), ['State v. A']);
  await up(e.id, { nextDate: '' });
  assert.deepEqual(await on('2026-12-21'), []);
  assert.deepEqual(await chain(e.caseId), [['', TODAY, '', 'Prosecution Evidence']]);
});

test('a resolved case has no next date and leaves the page it had been carried to', async () => {
  const e = await add({ nextDate: '2026-12-18' });
  const r = await up(e.id, { stage: RESOLVED });
  assert.equal(r.nextDate, '');
  assert.deepEqual(await on('2026-12-18'), []);
  await fails(up(e.id, { nextDate: '2026-12-19' }), 'invalid');
  await fails(add({ caseNo: 'X 1', stage: RESOLVED, nextDate: '2026-12-19' }), 'invalid');
  // Re-opened by choosing another stage.
  const again = await up(e.id, { stage: 'Argument', nextDate: '2026-12-22' });
  assert.equal(again.nextDate, '2026-12-22');
});

test('resolving a case that already has history after it asks first', async () => {
  const e = await add({ date: '2026-11-01', nextDate: '2026-11-20' });
  const [b] = await diary.day('2026-11-20');
  await up(b.id, { nextDate: '2026-12-15' });
  await fails(up(e.id, { stage: RESOLVED }), 'confirm');
  assert.equal((await chain(e.caseId)).length, 3, 'nothing changed');
  await up(e.id, { stage: RESOLVED, force: true });
  assert.deepEqual(await chain(e.caseId), [['', '2026-11-01', '', RESOLVED]]);
});

test('next date must be later, and cannot jump past a later entry', async () => {
  const e = await add({ nextDate: '2026-12-18' });
  await fails(up(e.id, { nextDate: TODAY }), 'invalid');
  await fails(up(e.id, { nextDate: '2026-12-01' }), 'invalid');
  await fails(up(e.id, { nextDate: '2026-02-31' }), 'invalid');
  const [b] = await diary.day('2026-12-18');
  await up(b.id, { nextDate: '2027-01-10' });
  await fails(up(e.id, { nextDate: '2027-01-10' }), 'order');
  await fails(up(e.id, { nextDate: '2027-02-01' }), 'order');
  await up(e.id, { nextDate: '2026-12-20' }); // moving the middle date is fine
  assert.deepEqual((await chain(e.caseId)).map((r) => r[1]), [TODAY, '2026-12-20', '2027-01-10']);
  assert.deepEqual((await chain(e.caseId)).map((r) => r[0]), ['', TODAY, '2026-12-20']);
});

test('previous date is typed only on the first entry', async () => {
  const e = await add({ nextDate: '2026-12-18' });
  await up(e.id, { prevDate: '2026-11-05' });
  await fails(up(e.id, { prevDate: TODAY }), 'invalid');
  const [b] = await diary.day('2026-12-18');
  await fails(up(b.id, { prevDate: '2026-12-01' }), 'invalid');
  assert.equal((await diary.day(TODAY))[0].first, true);
  assert.equal((await diary.day('2026-12-18'))[0].first, false);
});

test('corrections carry forward; earlier pages keep what was written', async () => {
  const e = await add({ nextDate: '2026-12-18' });
  const [b] = await diary.day('2026-12-18');
  await up(b.id, { nextDate: '2027-01-06' });
  await up(b.id, { court: 'ASJ-IV Dehradun' }); // transferred
  assert.deepEqual((await diary.history(e.caseId)).map((r) => r.court), ['ASJ Vikasnagar', 'ASJ-IV Dehradun', 'ASJ-IV Dehradun']);
  await up(e.id, { party: 'State v. Aa' });
  assert.deepEqual((await diary.history(e.caseId)).map((r) => r.party), ['State v. Aa', 'State v. Aa', 'State v. Aa']);
});

test('a stage change carries to the next page only while that page is untouched', async () => {
  const e = await add({ nextDate: '2026-12-18' });
  await up(e.id, { stage: 'Argument' });
  assert.equal((await diary.day('2026-12-18'))[0].stage, 'Argument');
  await up((await diary.day('2026-12-18'))[0].id, { stage: 'Appearance' });
  await up(e.id, { stage: 'Prosecution Evidence' });
  assert.equal((await diary.day('2026-12-18'))[0].stage, 'Appearance');
});

test('removing one entry closes the chain; removing the case clears every page', async () => {
  const e = await add({ nextDate: '2026-12-18' });
  const [b] = await diary.day('2026-12-18');
  await up(b.id, { nextDate: '2027-01-06' });
  await diary.remove(b.id);
  assert.deepEqual(await chain(e.caseId), [['', TODAY, '2027-01-06', 'Prosecution Evidence'], [TODAY, '2027-01-06', '', 'Prosecution Evidence']]);
  await diary.remove(e.id, 'case');
  assert.deepEqual(await chain(e.caseId), []);
  await fails(diary.remove(e.id), 'missing');
});

test('duplicate running case numbers are caught, however they are typed', async () => {
  const e = await add();
  await fails(add({ caseNo: 's.t. 118 / 2022' }), 'duplicate');
  await fails(add({ caseNo: 'st-118/2022' }), 'duplicate');
  await add({ caseNo: 'ST 118/2022', allowDuplicate: true, party: 'Other' });
  // Once a case is resolved its number is free again.
  for (const r of await diary.day(TODAY)) await up(r.id, { stage: RESOLVED });
  assert.ok(await add());
  assert.ok(e.id);
});

test('an existing case can be written on another date', async () => {
  const e = await add({ nextDate: '2026-12-18' });
  const r = await diary.create({ date: '2026-12-10', caseId: e.caseId, stage: 'Appearance' });
  assert.equal(r.entry.party, 'State v. A');
  assert.deepEqual((await chain(e.caseId)).map((x) => x.slice(0, 3)), [['', TODAY, '2026-12-10'], [TODAY, '2026-12-10', '2026-12-18'], ['2026-12-10', '2026-12-18', '']]);
  await fails(diary.create({ date: '2026-12-10', caseId: e.caseId, stage: 'Prosecution Evidence' }), 'exists');
  await fails(diary.create({ date: '2026-12-09', caseId: 'nope', stage: 'Prosecution Evidence' }), 'missing');
});

test('moving an entry to another page', async () => {
  const e = await add({ nextDate: '2026-12-18' });
  await up(e.id, { date: '2026-12-04' });
  assert.deepEqual((await chain(e.caseId)).map((x) => x.slice(0, 3)), [['', '2026-12-04', '2026-12-18'], ['2026-12-04', '2026-12-18', '']]);
  await fails(up(e.id, { date: '2026-12-18' }), 'invalid');
});

test('cases waiting for a next date are never lost', async () => {
  await add({ date: '2026-11-20' });
  await add({ date: '2026-11-25', caseNo: 'CC 5/2026', stage: RESOLVED, party: 'Done' });
  await add({ caseNo: 'CC 6/2026', party: 'Today' });
  assert.deepEqual((await diary.pending(TODAY)).map((r) => r.party), ['State v. A']);
  const o = await diary.overview(TODAY);
  assert.deepEqual([o.today, o.todayOpen, o.overdue, o.running, o.resolvedThisYear], [1, 1, 1, 2, 1]);
});

test('calendar counts and search', async () => {
  await add({ nextDate: '2026-12-18' });
  await add({ caseNo: 'CC 9/2026', party: 'राम कुमार बनाम राज्य', court: 'CJM', nextDate: '2026-12-18' });
  const r = await diary.range('2026-12-01', '2026-12-31', true);
  assert.deepEqual([r[TODAY].count, r['2026-12-18'].count, r['2026-12-18'].items.length], [2, 2, 2]);
  assert.equal(r['2026-12-19'], undefined);
  assert.deepEqual((await diary.search('राम', TODAY)).map((x) => [x.caseNo, x.upcoming]), [['CC 9/2026', TODAY]]);
  assert.deepEqual((await diary.search('st118', TODAY)).map((x) => [x.caseNo, x.entries]), [['ST 118/2022', 2]]);
  assert.deepEqual(await diary.search('%', TODAY), []);
  assert.deepEqual(await diary.search('', TODAY), []);
  assert.deepEqual((await diary.courts()).sort(), ['ASJ Vikasnagar', 'CJM']);
});

test('input is checked', async () => {
  await fails(diary.create({ ...base, date: 'tomorrow' }), 'invalid');
  await fails(diary.create({ date: TODAY, court: 'X', stage: 'Prosecution Evidence' }), 'invalid');
  await fails(add({ stage: 'Nonsense' }), 'invalid');
  await fails(add({ party: 'x'.repeat(300) }), 'invalid');
  await fails(add({ prevDate: '2026-12-03' }), 'invalid');
  const e = await add({ party: '  <b>State\u0007</b>   v.  B ' });
  assert.equal(e.party, '<b>State </b> v. B');
  await fails(up(e.id, { party: '', caseNo: '' }), 'invalid');
  await fails(up('missing', { party: 'x' }), 'missing');
});

test('stages: the standard ones in order, spelled correctly, Resolved last', async () => {
  const standard = ['Appearance', 'Charge', 'Prosecution Evidence', 'Statement under Section 313', 'Defence Evidence', 'Argument', 'Judgement', 'Objection', 'Written Statement', RESOLVED];
  assert.deepEqual(await diary.stages(), standard);
  assert.deepEqual(await diary.setStages(['cross examination', 'resolved', 'arguement', ' Judgement  Reserved ']), [...standard.slice(0, -1), 'Cross Examination', 'Judgement Reserved', RESOLVED]);
  const e = await add({ stage: 'cross examination' });
  assert.equal(e.stage, 'Cross Examination');
  assert.equal((await up(e.id, { stage: 'judgment' })).stage, 'Judgement'); // misspelling → the standard stage
  assert.equal((await up(e.id, { stage: 'statement under 313' })).stage, 'Statement under Section 313');
  await diary.setStages([]);
  await up(e.id, { stage: 'Cross Examination' }).catch(() => {}); // a retired stage cannot be picked again…
  assert.equal((await up(e.id, { court: 'New' })).stage, 'Statement under Section 313'); // …and a saved one stays
  for (const [from, to] of [['Evidence', 'Prosecution Evidence'], ['defense evidence', 'Defence Evidence'], ['written statement', 'Written Statement'], ['Objection', 'Objection']]) assert.equal(canonicalStage(from), to);
});

test('stages: the one-time update turns "Evidence" into "Prosecution Evidence" and fixes spellings', async () => {
  await store.transaction(async (tx) => {
    await tx.insert({ date: TODAY, court: 'X', caseNo: '1', party: 'Old evidence', stage: 'Evidence', position: 1 });
    await tx.insert({ date: TODAY, court: 'X', caseNo: '2', party: 'Old typo', stage: 'arguement', position: 2 });
  });
  await store.setMeta({ stages: ['Appearance', 'Evidence', 'Argument', 'arguement', 'Bail hearing', RESOLVED] });
  assert.equal(await updateStages(store), true);
  assert.deepEqual((await diary.day(TODAY)).map((r) => r.stage), ['Prosecution Evidence', 'Argument']);
  assert.deepEqual(await diary.stages(), [...DEFAULT_STAGES.slice(0, -1), 'Bail Hearing', RESOLVED]);
  assert.equal(await updateStages(store), false); // once only
});

test('a failed change leaves nothing behind', async () => {
  const before = JSON.stringify(await diary.range('2026-01-01', '2027-12-31', true));
  await assert.rejects(store.transaction(async (tx) => {
    await tx.insert({ date: TODAY, court: 'X', caseNo: '1', party: 'P', stage: 'Prosecution Evidence', position: 1 });
    throw new Error('boom');
  }));
  assert.equal(JSON.stringify(await diary.range('2026-01-01', '2027-12-31', true)), before);
});

test('simultaneous edits do not corrupt a chain', async () => {
  const e = await add();
  await Promise.all(['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'].map((d) => up(e.id, { nextDate: d })));
  const c = await chain(e.caseId);
  assert.equal(c.length, 2);
  assert.equal(c[0][2], c[1][1]);
});

test('dates', () => {
  assert.equal(isDate('2026-02-29'), false);
  assert.equal(isDate('2028-02-29'), true);
  assert.equal(isDate('2026-13-01'), false);
  assert.equal(dayOfYear('2026-12-03'), 337);
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(monthGrid(2026, 12)[0], '2026-11-30');
  assert.equal(monthGrid(2026, 12)[41], '2027-01-10');
  assert.equal(todayIST(new Date('2026-12-02T19:00:00Z')), '2026-12-03'); // already tomorrow in India
  assert.deepEqual(orderStages(null), DEFAULT_STAGES);
});

test('pdf: a page in English and Hindi', async () => {
  const { diaryPdf } = await import('../server/diary/pdf.js');
  await add({ party: 'श्रीमती क्षमा बनाम राज्य' });
  for (const lang of ['en', 'hi']) {
    const pdf = await diaryPdf({ date: TODAY, rows: await diary.day(TODAY), settings: { name: 'Ajay Kumar Badoni' }, lang });
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  }
});

test.after(async () => {
  if (process.env.DATABASE_URL) await (await import('../server/store/pg.js')).db().end();
});

test('the section is kept, carried to the next date, corrected forward and searchable', async () => {
  const e = await add({ section: '302, 307 IPC', nextDate: '2026-12-18' });
  assert.equal(e.section, '302, 307 IPC');
  const [next] = await diary.day('2026-12-18');
  assert.equal(next.section, '302, 307 IPC');
  await up(e.id, { section: '304 IPC' });
  assert.equal((await diary.day('2026-12-18'))[0].section, '304 IPC'); // correction carries forward
  assert.deepEqual((await diary.search('304', TODAY)).map((x) => x.caseNo), [base.caseNo]);
  await fails(up(e.id, { section: 'x'.repeat(201) }), 'invalid');
  assert.equal((await add({ caseNo: 'CC 1/2026', party: 'No section' })).section, '');
});
