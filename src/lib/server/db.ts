import mysql from 'mysql2/promise';
import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';

export type SqlParam = string | number | boolean | Date | Buffer | null;

let pool: Pool | null = null;

function readEnv(key: string): string {
  const fromImportMeta = (import.meta.env as Record<string, string | undefined>)[key];
  return (fromImportMeta ?? process.env[key] ?? '').trim();
}

export function isDatabaseConfigured(): boolean {
  return Boolean(
    readEnv('TIDB_HOST') &&
      readEnv('TIDB_USER') &&
      readEnv('TIDB_PASSWORD') &&
      readEnv('TIDB_DATABASE'),
  );
}

export function getPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new Error('TiDB Cloud environment variables are not configured.');
  }

  if (!pool) {
    pool = mysql.createPool({
      host: readEnv('TIDB_HOST'),
      port: Number(readEnv('TIDB_PORT') || 4000),
      user: readEnv('TIDB_USER'),
      password: readEnv('TIDB_PASSWORD'),
      database: readEnv('TIDB_DATABASE'),
      ssl: {
        minVersion: 'TLSv1.2',
        rejectUnauthorized: true,
      },
      // Security hardening: explicitly disable stacked queries to neutralize multi-statement SQLi
      multipleStatements: false,
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 20,
      enableKeepAlive: true,
      connectTimeout: 10_000,
    });
  }

  return pool;
}

/**
 * Executes a strictly parameterized SELECT query against TiDB Cloud.
 * Never concatenate untrusted input into `sql`; always pass `?` placeholders in `params`.
 */
export async function dbQuery<T extends RowDataPacket>(
  sql: string,
  params: readonly SqlParam[] = [],
): Promise<T[]> {
  const [rows] = await getPool().execute<T[]>(sql, [...params]);
  return rows;
}

/**
 * Executes a strictly parameterized INSERT/UPDATE/DELETE statement against TiDB Cloud.
 */
export async function dbExecute(
  sql: string,
  params: readonly SqlParam[] = [],
): Promise<ResultSetHeader> {
  const [result] = await getPool().execute<ResultSetHeader>(sql, [...params]);
  return result;
}

/**
 * Runs multiple parameterized statements inside an atomic SQL transaction.
 */
export async function dbTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const res = await fn(conn);
    await conn.commit();
    return res;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
