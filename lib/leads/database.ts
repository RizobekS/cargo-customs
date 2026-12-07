import {Pool} from 'pg';

export function createDatabasePool(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error('DATABASE_URL is required');

  const pool = new Pool({connectionString, max: 5, connectionTimeoutMillis: 4_000});
  pool.on('error', () => console.error('[database] idle connection lost'));
  return pool;
}
