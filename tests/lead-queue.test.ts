import {randomUUID} from 'node:crypto';
import type {Pool} from 'pg';
import {afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi} from 'vitest';
import {createDatabasePool} from '@/lib/leads/database';
import {migrateDatabase} from '@/lib/leads/migrations';
import {insertLead, type NotificationChannel} from '@/lib/leads/repository';
import {createTelegramApi} from '@/lib/leads/telegram';
import {processNextNotification} from '@/lib/leads/worker';
import type {CalculationLead, ModalLead} from '@/lib/validation';

vi.mock('server-only', () => ({}));

const common = {
  locale: 'uz', phone: '+998971234567', consent: true, pageUrl: 'https://example.test/uz',
  utm: {utm_source: 'test'}, website: ''
} as const;
const calculation: CalculationLead = {
  ...common, source: 'calculation', contactName: 'Ali Valiyev', company: 'Test Cargo', email: 'test@example.test'
};
const modal: ModalLead = {...common, source: 'modal', fullName: 'Ali Valiyev'};
const chatId = -1001111222233;
const token = '1234:test_token';
const success = (messageId: number) => Response.json({ok: true, result: {message_id: messageId}});

describe.skipIf(!process.env.TEST_DATABASE_URL)('PostgreSQL lead queue', () => {
  const schema = `cargo_test_${randomUUID().replaceAll('-', '')}`;
  let root: Pool;
  let pool: Pool;

  beforeAll(async () => {
    const url = new URL(process.env.TEST_DATABASE_URL!);
    root = createDatabasePool(url.href);
    await root.query(`CREATE SCHEMA ${schema}`);
    url.searchParams.set('options', `-c search_path=${schema}`);
    pool = createDatabasePool(url.href);
    await migrateDatabase(pool);
    await migrateDatabase(pool);
  });

  beforeEach(() => pool.query('TRUNCATE lead_notification_jobs, leads'));

  afterAll(async () => {
    await pool?.end();
    if (root) {
      await root.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
      await root.end();
    }
  });

  it('rolls back the lead if the outbox write fails', async () => {
    await expect(insertLead(pool, calculation, ['telegram', 'invalid' as NotificationChannel])).rejects.toMatchObject({code: '23514'});
    expect((await pool.query('SELECT id FROM leads')).rowCount).toBe(0);
    expect((await pool.query('SELECT lead_id FROM lead_notification_jobs')).rowCount).toBe(0);
  });

  it('delivers both lead types and records Telegram message IDs without double claiming', async () => {
    const first = await insertLead(pool, calculation, ['telegram']);
    const second = await insertLead(pool, modal, ['telegram']);
    await pool.query("UPDATE leads SET created_at = '2026-12-04 10:04:05+00'");
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(success(501)).mockResolvedValueOnce(success(502));
    const options = {telegram: createTelegramApi(token, fetcher), chatId};
    await Promise.all([processNextNotification(pool, options), processNextNotification(pool, options)]);
    expect(await processNextNotification(pool, options)).toBe(false);

    const calls = fetcher.mock.calls.map(([url, request]) => {
      expect(String(url)).toBe(`https://api.telegram.org/bot${token}/sendMessage`);
      const body = JSON.parse(String(request?.body));
      expect(body.chat_id).toBe(chatId);
      expect(body.text).toContain('Контактное лицо: Ali Valiyev\nТелефон: +998971234567');
      expect(body.text).toMatch(/04\.12\.2026.*15:04:05 \(Asia\/Tashkent\)/);
      return body.text as string;
    });
    expect(calls.find((message) => message.includes(first))).toContain('Источник: Расчёт и аудит');
    expect(calls.find((message) => message.includes(first))).toContain('Компания: Test Cargo\nEmail: test@example.test');
    expect(calls.find((message) => message.includes(second))).toContain('Источник: Обсудить задачу');
    expect(calls.find((message) => message.includes(second))).not.toMatch(/Компания:|Email:/);
    const {rows} = await pool.query('SELECT status, attempts, telegram_message_id FROM lead_notification_jobs ORDER BY telegram_message_id');
    expect(rows).toEqual([
      {status: 'sent', attempts: 1, telegram_message_id: '501'},
      {status: 'sent', attempts: 1, telegram_message_id: '502'}
    ]);
  });

  it('retains a lead and retries network failures and 429 after the Telegram delay', async () => {
    const id = await insertLead(pool, calculation, ['telegram']);
    const fetcher = vi.fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('network down'))
      .mockResolvedValueOnce(Response.json({ok: false, error_code: 429, parameters: {retry_after: 120}}, {status: 429}))
      .mockResolvedValueOnce(success(27));
    const options = {telegram: createTelegramApi(token, fetcher), chatId};
    const job = () => pool.query(`
      SELECT status, attempts, last_error, telegram_message_id,
             extract(epoch FROM (available_at - now()))::int AS remaining
      FROM lead_notification_jobs WHERE lead_id = $1
    `, [id]).then(({rows}) => rows[0]);
    const advance = () => pool.query('UPDATE lead_notification_jobs SET available_at = now() WHERE lead_id = $1', [id]);

    expect(await processNextNotification(pool, options)).toBe(true);
    expect(await job()).toMatchObject({status: 'pending', attempts: 1, last_error: 'telegram_network_error'});
    expect(await processNextNotification(pool, options)).toBe(false);
    await advance();
    expect(await processNextNotification(pool, options)).toBe(true);
    const retry = await job();
    expect(retry).toMatchObject({status: 'pending', attempts: 2, last_error: 'telegram_http_429'});
    expect(retry.remaining).toBeGreaterThanOrEqual(119);
    expect(await processNextNotification(pool, options)).toBe(false);
    expect((await pool.query('SELECT phone, locale, consent, company, email FROM leads WHERE id = $1', [id])).rows[0])
      .toEqual({phone: '998971234567', locale: 'uz', consent: true, company: 'Test Cargo', email: 'test@example.test'});
    await advance();
    expect(await processNextNotification(pool, options)).toBe(true);
    expect(await job()).toMatchObject({status: 'sent', attempts: 3, last_error: null, telegram_message_id: '27'});
  });

  it('delivers the optional webhook independently with the existing E.164 payload', async () => {
    const id = await insertLead(pool, calculation, ['telegram', 'webhook']);
    const telegramFetch = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('network down'));
    const webhookFetch = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, {status: 204}));
    const options = {telegram: createTelegramApi(token, telegramFetch), chatId, webhookUrl: 'https://example.test/leads', webhookFetch};
    await processNextNotification(pool, options);
    await processNextNotification(pool, options);
    expect(JSON.parse(String(webhookFetch.mock.calls[0][1]?.body))).toMatchObject({
      source: 'calculation', phone: '+998971234567', contactName: 'Ali Valiyev', company: 'Test Cargo', email: 'test@example.test'
    });
    const {rows} = await pool.query('SELECT channel, status FROM lead_notification_jobs WHERE lead_id = $1 ORDER BY channel', [id]);
    expect(rows).toEqual([{channel: 'telegram', status: 'pending'}, {channel: 'webhook', status: 'sent'}]);
  });
});

afterEach(() => vi.unstubAllEnvs());

it('rejects an otherwise valid POST /api/leads when PostgreSQL is unreachable', async () => {
  vi.stubEnv('DATABASE_URL', 'postgresql://postgres@127.0.0.1:1/cargo_customs_test');
  const {POST} = await import('@/app/api/leads/route');
  const response = await POST(new Request('http://localhost/api/leads', {
    method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(modal)
  }));
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ok: false, error: 'storage_unavailable'});
});
