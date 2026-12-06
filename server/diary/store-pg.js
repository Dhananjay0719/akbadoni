// Case diary storage in Postgres (Neon) — production.
// One row per entry. All changes run in a transaction holding an advisory lock, so two devices
// signed in at once can never interleave half-finished changes.

import crypto from 'node:crypto';
import { db, migrate } from '../store/pg.js';
import { RESOLVED, addDays, normaliseCaseNo } from '../../shared/diary.js';

const newId = () => crypto.randomBytes(8).toString('hex');
const LOCK = 7262026; // arbitrary constant identifying the diary lock

export const SCHEMA = `
  create table if not exists diary_entries (
    id text primary key,
    case_id text not null,
    date text not null,
    prev_date text not null default '',
    court text not null default '',
    case_no text not null default '',
    case_key text not null default '',
    party text not null default '',
    stage text not null,
    next_date text not null default '',
    auto boolean not null default false,
    position int not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (case_id, date)
  );
  alter table diary_entries add column if not exists section text not null default '';
  create index if not exists diary_entries_page on diary_entries (date, position);
  create table if not exists diary_meta (id int primary key, data jsonb not null);
`;

const COL = { caseId: 'case_id', date: 'date', prevDate: 'prev_date', court: 'court', caseNo: 'case_no', party: 'party', section: 'section', stage: 'stage', nextDate: 'next_date', auto: 'auto', position: 'position' };

const toRow = (r) =>
  r && {
    id: r.id,
    caseId: r.case_id,
    date: r.date,
    prevDate: r.prev_date,
    court: r.court,
    caseNo: r.case_no,
    party: r.party,
    section: r.section ?? '',
    stage: r.stage,
    nextDate: r.next_date,
    auto: r.auto,
    position: r.position,
    createdAt: r.created_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
    ...(r.first === undefined ? {} : { first: r.first }),
  };

const PAGE = 'position, created_at, id';
const FIRST = 'not exists (select 1 from diary_entries p where p.case_id = e.case_id and p.date < e.date) as first';

const reads = (query) => ({
  get: async (id) => toRow((await query('select * from diary_entries where id = $1', [id]))[0]) || null,
  chain: async (caseId) => (await query('select * from diary_entries where case_id = $1 order by date', [caseId])).map(toRow),
});

function txOver(query) {
  return {
    ...reads(query),
    nextPosition: async (date) => (await query('select coalesce(max(position), 0) + 1 as n from diary_entries where date = $1', [date]))[0].n,
    async findRunning(caseKey) {
      const [r] = await query(
        `select * from (select distinct on (case_id) * from diary_entries
           where case_id in (select case_id from diary_entries where case_key = $1) order by case_id, date desc) t
         where stage <> $2 and case_key = $1 limit 1`,
        [caseKey, RESOLVED],
      );
      return toRow(r) || null;
    },
    async insert(row) {
      const full = { prevDate: '', nextDate: '', section: '', auto: false, ...row, caseId: row.caseId || newId() };
      const keys = Object.keys(COL);
      const [r] = await query(
        `insert into diary_entries (id, case_key, ${keys.map((k) => COL[k]).join(', ')})
         values ($1, $2, ${keys.map((_, i) => `$${i + 3}`).join(', ')}) returning *`,
        [newId(), normaliseCaseNo(full.caseNo), ...keys.map((k) => full[k])],
      );
      return toRow(r);
    },
    async patch(id, fields) {
      const keys = Object.keys(fields).filter((k) => COL[k]);
      const set = keys.map((k, i) => `${COL[k]} = $${i + 2}`);
      const params = [id, ...keys.map((k) => fields[k])];
      if (keys.includes('caseNo')) {
        params.push(normaliseCaseNo(fields.caseNo));
        set.push(`case_key = $${params.length}`);
      }
      const [r] = await query(`update diary_entries set ${[...set, 'updated_at = now()'].join(', ')} where id = $1 returning *`, params);
      return toRow(r);
    },
    remove: (ids) => query('delete from diary_entries where id = any($1)', [ids]),
  };
}

const q = async (sql, params) => (await db().query(sql, params)).rows;
const like = (s) => `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export const store = {
  init: () => migrate(SCHEMA),
  ...reads(q),

  async transaction(fn) {
    const client = await db().connect();
    const query = async (sql, params) => (await client.query(sql, params)).rows;
    try {
      await client.query('begin');
      await client.query('select pg_advisory_xact_lock($1)', [LOCK]);
      const result = await fn(txOver(query));
      await client.query('commit');
      return result;
    } catch (e) {
      await client.query('rollback').catch(() => {});
      throw e;
    } finally {
      client.release();
    }
  },

  day: async (date) => (await q(`select e.*, ${FIRST} from diary_entries e where e.date = $1 order by ${PAGE}`, [date])).map(toRow),

  async range(from, to, detail) {
    const counts = await q(
      `select date, count(*)::int as count,
              count(*) filter (where stage = $3)::int as resolved,
              count(*) filter (where stage <> $3 and next_date = '')::int as open
       from diary_entries where date between $1 and $2 group by date`,
      [from, to, RESOLVED],
    );
    const days = Object.fromEntries(counts.map((c) => [c.date, { count: c.count, resolved: c.resolved, open: c.open, ...(detail ? { items: [] } : {}) }]));
    if (detail) {
      const items = await q(
        `select id, date, party, case_no, stage from (
           select *, row_number() over (partition by date order by ${PAGE}) as n from diary_entries where date between $1 and $2) t
         where n <= 4 order by date, n`,
        [from, to],
      );
      for (const i of items) days[i.date].items.push({ id: i.id, party: i.party, caseNo: i.case_no, stage: i.stage });
    }
    return days;
  },

  pending: async (today) =>
    (await q(`select e.*, ${FIRST} from diary_entries e where next_date = '' and stage <> $2 and date < $1 order by date, ${PAGE}`, [today, RESOLVED])).map(toRow),

  async overview(today) {
    const [a] = await q(
      `select count(*) filter (where date = $1)::int as today,
              count(*) filter (where date = $1 and next_date = '' and stage <> $4)::int as today_open,
              count(*) filter (where date = $2)::int as tomorrow,
              count(*) filter (where date > $1 and date <= $3)::int as week,
              count(*) filter (where date < $1 and next_date = '' and stage <> $4)::int as overdue
       from diary_entries`,
      [today, addDays(today, 1), addDays(today, 7), RESOLVED],
    );
    const [b] = await q(
      `select count(*) filter (where stage <> $1)::int as running,
              count(*) filter (where stage = $1 and left(date, 4) = $2)::int as resolved
       from (select distinct on (case_id) stage, date from diary_entries order by case_id, date desc) t`,
      [RESOLVED, today.slice(0, 4)],
    );
    return { today: a.today, todayOpen: a.today_open, tomorrow: a.tomorrow, week: a.week, overdue: a.overdue, running: b.running, resolvedThisYear: b.resolved };
  },

  async search(text, today, limit = 40) {
    if (!text) return [];
    const key = normaliseCaseNo(text);
    const rows = await q(
      `select * from (
         select distinct on (e.case_id) e.*,
                count(*) over (partition by e.case_id)::int as entries,
                coalesce(min(e.date) filter (where e.date >= $2) over (partition by e.case_id), '') as upcoming
         from diary_entries e
         where e.case_id in (
           select case_id from diary_entries
           where party ilike $1 or case_no ilike $1 or court ilike $1 or section ilike $1 or ($3 <> '' and case_key like $3))
         order by e.case_id, e.date desc) t
       order by date desc limit $4`,
      [like(text), today, key.length > 1 ? like(key) : '', limit],
    );
    return rows.map((r) => ({ ...toRow(r), entries: r.entries, upcoming: r.upcoming }));
  },

  caseRows: (caseId) => reads(q).chain(caseId),

  stagesInUse: async () => (await q('select distinct stage from diary_entries')).map((r) => r.stage),
  renameStage: (from, to) => q('update diary_entries set stage = $2 where stage = $1', [from, to]),

  courts: async () => (await q(`select court from diary_entries where court <> '' group by court order by count(*) desc, court limit 100`)).map((r) => r.court),

  async getMeta() {
    const [r] = await q('select data from diary_meta where id = 1');
    return r ? r.data : {};
  },
  async setMeta(meta) {
    await q('insert into diary_meta (id, data) values (1, $1) on conflict (id) do update set data = excluded.data', [meta]);
    return meta;
  },
};
