import 'server-only';
import type {Lead} from '../validation';
import {createDatabasePool} from './database';
import {insertLead, type NotificationChannel} from './repository';

let pool: ReturnType<typeof createDatabasePool> | undefined;

export function saveLead(lead: Lead) {
  pool ??= createDatabasePool();
  const channels: NotificationChannel[] = ['telegram'];
  if (process.env.LEADS_WEBHOOK_URL?.trim()) channels.push('webhook');
  return insertLead(pool, lead, channels);
}
