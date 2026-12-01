import { AsyncLocalStorage } from 'node:async_hooks';
import { readFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import tls from 'node:tls';
import { fileURLToPath } from 'node:url';
import { log } from '../lib/log.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA = readFileSync(path.join(here, 'schema.sql'), 'utf8');
const SUPABASE_CA = readFileSync(path.join(here, 'supabase-ca.pem'), 'utf8');
const SCHEMA_VERSION = '3';
const TABLES = ['favorites', 'audit_log', 'sessions', 'order_items', 'orders', 'offers', 'stores', 'users', 'meta'];

const toNumber = (value) => (value === null ? null : Number(value));

function compile(sql) {
  const names = [];
  const text = sql.replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (_, name) => {
    let index = names.indexOf(name);
    if (index === -1) index = names.push(name) - 1;
    return `$${index + 1}`;
  });
  return { text, names };
}

function bindValues(names, params = {}) {
  return names.map((name) => {
    let value = params[name];
    if (value === undefined) throw new Error(`Parâmetro SQL ausente: $${name}`);
    if (typeof value === 'boolean') value = value ? 1 : 0;
    return value;
  });
}

async function connectRemote(url, { ssl, poolSize }) {
  const { default: pg } = await import('pg');
  pg.types.setTypeParser(20, toNumber);
  pg.types.setTypeParser(1700, toNumber);
  const target = new URL(url);
  for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'uselibpqcompat']) target.searchParams.delete(key);
  const pool = new pg.Pool({
    connectionString: target.toString(),
    max: poolSize,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: ssl ? { rejectUnauthorized: true, ca: [SUPABASE_CA, ...tls.rootCertificates] } : undefined,
    application_name: 'pratofeito',
  });
  pool.on('connect', (client) => {
    client.query(`SET search_path TO app, public; SET statement_timeout = '15s'`).catch(() => {});
  });
  pool.on('error', (err) => log.warn('Conexão com o banco caiu; outra será aberta', { error: err.message }));
  return {
    kind: 'postgres',
    query: (text, values) => pool.query(text, values),
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn((text, values) => client.query(text, values));
        await client.query('COMMIT');
        return result;
      } catch (err) {
        try { await client.query('ROLLBACK'); } catch {}
        throw err;
      } finally {
        client.release();
      }
    },
    exec: (sql) => pool.query(sql),
    close: () => pool.end(),
  };
}

async function connectLocal(dir, { reset }) {
  if (reset && dir && existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  if (dir) mkdirSync(path.dirname(dir), { recursive: true });
  const { PGlite, types } = await import('@electric-sql/pglite');
  const parsers = { [types.INT8]: toNumber, [types.NUMERIC]: toNumber };
  const lite = await PGlite.create(dir ? { dataDir: dir, parsers } : { parsers });
  const opts = { parsers };
  await lite.exec(SCHEMA);
  await lite.exec('SET search_path TO app, public');
  const wrap = (r) => ({ rows: r.rows, rowCount: r.affectedRows ?? r.rows.length });
  return {
    kind: 'local',
    query: async (text, values) => wrap(await lite.query(text, values, opts)),
    transaction: (fn) => lite.transaction((tx) => fn(async (text, values) => wrap(await tx.query(text, values, opts)))),
    exec: (sql) => lite.exec(sql),
    close: () => lite.close(),
  };
}

export async function openDatabase({ url = null, dir = null, reset = false, migrate = false, ssl = true, poolSize = 5 } = {}) {
  const driver = url ? await connectRemote(url, { ssl, poolSize }) : await connectLocal(dir, { reset });
  if (url && migrate) await driver.exec(SCHEMA);
  if (url && reset && process.env.DB_ALLOW_RESET !== '1') {
    await driver.close();
    throw new Error('Recusei apagar o banco remoto. Para isso, rode com DB_ALLOW_RESET=1.');
  }
  if (url && reset) await driver.exec(`TRUNCATE ${TABLES.map((t) => `app.${t}`).join(', ')} RESTART IDENTITY CASCADE`);

  const compiled = new Map();
  const scope = new AsyncLocalStorage();

  function prepare(sql) {
    let entry = compiled.get(sql);
    if (!entry) {
      entry = compile(sql);
      compiled.set(sql, entry);
    }
    return entry;
  }

  async function execute(sql, params) {
    const { text, names } = prepare(sql);
    const values = bindValues(names, params);
    const runner = scope.getStore() ?? driver.query;
    return runner(text, values);
  }

  const db = {
    kind: driver.kind,
    async get(sql, params) {
      const r = await execute(sql, params);
      return r.rows[0];
    },
    async all(sql, params) {
      const r = await execute(sql, params);
      return r.rows;
    },
    async run(sql, params) {
      const r = await execute(sql, params);
      return { changes: r.rowCount ?? 0 };
    },
    async value(sql, params) {
      const row = await db.get(sql, params);
      return row ? Object.values(row)[0] : undefined;
    },
    async transaction(fn) {
      if (scope.getStore()) return fn();
      return driver.transaction((runner) => scope.run(runner, fn));
    },
    close: () => driver.close(),
  };

  await db.run(
    `INSERT INTO meta (key, value) VALUES ('schema_version', $v)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    { v: SCHEMA_VERSION },
  );
  return db;
}
