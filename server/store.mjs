// Where leads are kept.
//   DATABASE_URL set  -> Postgres (for example a free Neon database). Permanent.
//   not set           -> a JSON file in DATA_DIR (default ./data). On Render's free plan this file is wiped whenever the
//                        server restarts or sleeps, so it is only for trying things out. The Telegram/email copy of each
//                        lead is still sent either way.
// Every record is one row: kind (contacts | orders | visitors | chats), id, created_at, data (JSON).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const KINDS = ['contacts', 'orders', 'visitors', 'chats'];
const LIST_LIMIT = 1000;

export const newId = () => crypto.randomBytes(9).toString('base64url');

export async function makeStore({ databaseUrl, dataDir, log = console.log }) {
  return databaseUrl ? pgStore(databaseUrl, log) : fileStore(dataDir || './data', log);
}

async function pgStore(url, log) {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: url, max: Number(process.env.PG_POOL_MAX || 3), idleTimeoutMillis: 30000, connectionTimeoutMillis: 15000 });
  pool.on('error', (e) => log('postgres pool error: ' + e.message));
  // Create the table on first use. If the database is unreachable, the server still starts (leads are still sent to
  // you) and the next request tries again.
  let ready;
  const q = async (sql, params) => {
    ready ??= (async () => {
      await pool.query(`CREATE TABLE IF NOT EXISTS mg_records (
        kind text NOT NULL,
        id text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        data jsonb NOT NULL,
        PRIMARY KEY (kind, id)
      )`);
      await pool.query('CREATE INDEX IF NOT EXISTS mg_records_kind_created ON mg_records (kind, created_at DESC)');
    })().catch((e) => { ready = undefined; throw e; });
    await ready;
    return pool.query(sql, params);
  };
  q('SELECT 1').then(() => log('storage: Postgres connected'), (e) => log('storage: Postgres not reachable yet: ' + e.message));
  const row = (r) => (r ? { ...r.data, id: r.id, created_at: r.created_at.toISOString() } : null);
  return {
    type: 'postgres',
    async add(kind, data) {
      const id = newId();
      const r = await q('INSERT INTO mg_records (kind, id, data) VALUES ($1, $2, $3::jsonb) RETURNING *', [kind, id, data]);
      return row(r.rows[0]);
    },
    async list(kind) {
      const r = await q('SELECT * FROM mg_records WHERE kind = $1 ORDER BY created_at DESC LIMIT $2', [kind, LIST_LIMIT]);
      return r.rows.map(row);
    },
    async get(kind, id) {
      const r = await q('SELECT * FROM mg_records WHERE kind = $1 AND id = $2', [kind, id]);
      return row(r.rows[0]);
    },
    async update(kind, id, patch) {
      const r = await q('UPDATE mg_records SET data = data || $3::jsonb WHERE kind = $1 AND id = $2 RETURNING *', [kind, id, patch]);
      return row(r.rows[0]);
    },
    async remove(kind, id) {
      const r = await q('DELETE FROM mg_records WHERE kind = $1 AND id = $2', [kind, id]);
      return r.rowCount > 0;
    },
    async ping() { await q('SELECT 1'); },
  };
}

function fileStore(dir, log) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'records.json');
  let db = {};
  try { db = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* first run */ }
  for (const k of KINDS) db[k] ??= [];
  let timer;
  const save = () => {                                      // write at most a few times a second, atomically
    clearTimeout(timer);
    timer = setTimeout(() => {
      try { fs.writeFileSync(file + '.tmp', JSON.stringify(db)); fs.renameSync(file + '.tmp', file); }
      catch (e) { log('could not save records.json: ' + e.message); }
    }, 200);
  };
  const copy = (r) => (r ? structuredClone(r) : null);
  log(`storage: ${file} (temporary on Render's free plan: set DATABASE_URL to keep leads)`);
  return {
    type: 'file',
    async add(kind, data) {
      const rec = { ...data, id: newId(), created_at: new Date().toISOString() };
      db[kind].unshift(rec);
      if (db[kind].length > LIST_LIMIT * 2) db[kind].length = LIST_LIMIT * 2;
      save();
      return copy(rec);
    },
    async list(kind) { return db[kind].slice(0, LIST_LIMIT).map(copy); },
    async get(kind, id) { return copy(db[kind].find((r) => r.id === id)); },
    async update(kind, id, patch) {
      const rec = db[kind].find((r) => r.id === id);
      if (!rec) return null;
      Object.assign(rec, patch, { id: rec.id, created_at: rec.created_at });
      save();
      return copy(rec);
    },
    async remove(kind, id) {
      const n = db[kind].length;
      db[kind] = db[kind].filter((r) => r.id !== id);
      save();
      return db[kind].length < n;
    },
    async ping() {},
  };
}
