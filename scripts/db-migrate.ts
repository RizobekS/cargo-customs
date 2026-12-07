import {createDatabasePool} from '../lib/leads/database';
import {migrateDatabase} from '../lib/leads/migrations';
import {loadServerEnvironment} from './environment';

loadServerEnvironment();

if (!process.env.DATABASE_URL) {
  console.error('[database] Укажите DATABASE_URL в переменных окружения.');
  process.exitCode = 1;
} else {
  const pool = createDatabasePool();
  try {
    await migrateDatabase(pool);
    console.info('[database] Миграции применены.');
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    console.error('[database] Ошибка миграции', code ?? 'migration_failed');
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
