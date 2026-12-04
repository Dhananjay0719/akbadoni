// Postgres content driver (Neon) — used whenever DATABASE_URL is set (production on Vercel).
//
// Records are stored as JSON documents (jsonb), one table for all collections, so the shape
// is identical to the JSON-file driver. Rate-limit counters live in Postgres too, so limits
// hold across serverless instances.

import pg from 'pg';
import { config } from '../config.js';
import { COLLECTIONS, newId } from './common.js';

let pool;
export function db() {
  if (!pool) {
    // TLS is configured explicitly (Neon uses publicly trusted certificates), so drop the
    // URL's sslmode/channel_binding parameters, which pg would otherwise reinterpret.
    const url = new URL(config.databaseUrl);
    for (const k of ['sslmode', 'channel_binding']) url.searchParams.delete(k);
    const local = ['localhost', '127.0.0.1'].includes(url.hostname);
    pool = new pg.Pool({ connectionString: url.toString(), max: 3, idleTimeoutMillis: 10_000, ssl: local ? false : true });
  }
  return pool;
}

export const SCHEMA = `
  create table if not exists content (
    seq bigserial,
    collection text not null,
    id text not null,
    data jsonb not null,
    primary key (collection, id)
  );
  create index if not exists content_collection_seq on content (collection, seq);
  create table if not exists settings (id int primary key, data jsonb not null);
  create table if not exists rate_limits (key text primary key, count int not null, reset_at timestamptz not null);
`;

/**
 * Runs schema statements while holding a lock, so two instances starting at the same moment
 * (common right after a deploy) cannot race to create the same table.
 */
export async function migrate(sql) {
  const client = await db().connect();
  try {
    await client.query('begin');
    await client.query('select pg_advisory_xact_lock($1)', [SCHEMA_LOCK]);
    await client.query(sql);
    await client.query('commit');
  } catch (e) {
    await client.query('rollback').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
const SCHEMA_LOCK = 7262025; // arbitrary constant identifying the schema lock

export async function init() {
  await migrate(SCHEMA);
}

const q = async (sql, params) => (await db().query(sql, params)).rows;

export function collection(name) {
  if (!COLLECTIONS.includes(name)) throw new Error(`unknown collection ${name}`);
  const all = async () => (await q('select data from content where collection = $1 order by seq', [name])).map((r) => r.data);
  return {
    all,
    async get(id) {
      const [r] = await q('select data from content where collection = $1 and id = $2', [name, id]);
      return r ? r.data : null;
    },
    find: async (fn) => (await all()).find(fn) || null,
    async insert(record) {
      const now = new Date().toISOString();
      const row = { id: record.id || newId(), ...record, createdAt: record.createdAt || now, updatedAt: record.updatedAt || now };
      await q('insert into content (collection, id, data) values ($1, $2, $3)', [name, row.id, row]);
      return row;
    },
    async update(id, patch) {
      const current = await this.get(id);
      if (!current) return null;
      const row = { ...current, ...patch, id, createdAt: current.createdAt, updatedAt: new Date().toISOString() };
      await q('update content set data = $3 where collection = $1 and id = $2', [name, id, row]);
      return row;
    },
    async remove(id) {
      const [r] = await q('delete from content where collection = $1 and id = $2 returning data', [name, id]);
      return r ? r.data : null;
    },
  };
}

export const settings = {
  async get() {
    const [r] = await q('select data from settings where id = 1');
    return r ? r.data : {};
  },
  async set(next) {
    await q('insert into settings (id, data) values (1, $1) on conflict (id) do update set data = excluded.data', [next]);
    return next;
  },
};

export async function rateHit(key, max, windowMs) {
  if (Math.random() < 0.1) q('delete from rate_limits where reset_at < now()').catch(() => {});
  const secs = Math.ceil(windowMs / 1000);
  const [r] = await q(
    `insert into rate_limits (key, count, reset_at) values ($1, 1, now() + make_interval(secs => $2))
     on conflict (key) do update set
       count = case when rate_limits.reset_at < now() then 1 else rate_limits.count + 1 end,
       reset_at = case when rate_limits.reset_at < now() then now() + make_interval(secs => $2) else rate_limits.reset_at end
     returning count, extract(epoch from (reset_at - now()))::int as retry`,
    [key, secs],
  );
  return { limited: r.count > max, retryAfter: Math.max(1, r.retry) };
}
