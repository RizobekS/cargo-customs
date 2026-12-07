import type {Pool} from 'pg';
import type {Lead} from '../validation';

export type NotificationChannel = 'telegram' | 'webhook';

export type NotificationJob = {
  lead_id: string;
  channel: NotificationChannel;
  attempts: number;
  created_at: Date;
  contact_name: string;
  phone: string;
  locale: Lead['locale'];
  consent: true;
  page_url: string;
  utm: Record<string, string>;
} & (
  | {source: 'calculation'; company: string; email: string}
  | {source: 'modal'; company: null; email: null}
);

export async function insertLead(pool: Pool, lead: Lead, channels: NotificationChannel[]) {
  const calculation = lead.source === 'calculation';
  // A single PostgreSQL statement commits both writes atomically.
  const {rows} = await pool.query<{id: string}>(`
    WITH saved AS (
      INSERT INTO leads (source, locale, contact_name, phone, company, email, consent, page_url, utm)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id
    ), queued AS (
      INSERT INTO lead_notification_jobs (lead_id, channel)
      SELECT id, unnest($10::text[]) FROM saved
    )
    SELECT id FROM saved
  `, [lead.source, lead.locale, calculation ? lead.contactName : lead.fullName, lead.phone.replace(/\D/g, ''),
    calculation ? lead.company : null, calculation ? lead.email : null, lead.consent, lead.pageUrl, lead.utm ?? {}, channels]);
  return rows[0].id;
}

export async function claimNotification(pool: Pool, channels: NotificationChannel[]) {
  // For processing jobs, available_at doubles as the lease expiry after a worker crash.
  const {rows: [job]} = await pool.query<NotificationJob>(`
    WITH next_job AS (
      SELECT lead_id, channel FROM lead_notification_jobs
      WHERE channel = ANY($1::text[]) AND status IN ('pending', 'processing') AND available_at <= now()
      ORDER BY available_at, lead_id, channel
      LIMIT 1 FOR UPDATE SKIP LOCKED
    ), claimed AS (
      UPDATE lead_notification_jobs AS job
      SET status = 'processing', attempts = job.attempts + 1, available_at = now() + interval '60 seconds'
      FROM next_job
      WHERE job.lead_id = next_job.lead_id AND job.channel = next_job.channel
      RETURNING job.lead_id, job.channel, job.attempts
    )
    SELECT claimed.*, leads.created_at, leads.source, leads.locale, leads.contact_name, leads.phone,
           leads.company, leads.email, leads.consent, leads.page_url, leads.utm
    FROM claimed JOIN leads ON leads.id = claimed.lead_id
  `, [channels]);
  return job;
}

type Outcome =
  | {status: 'sent'; messageId: number | null}
  | {status: 'pending' | 'failed'; error: string; delaySeconds: number};

export async function recordNotificationOutcome(pool: Pool, job: NotificationJob, outcome: Outcome) {
  const sent = outcome.status === 'sent';
  // attempts fences off a worker whose lease expired before it could record its result.
  await pool.query(`
    UPDATE lead_notification_jobs
    SET status = $4, telegram_message_id = $5, last_error = $6,
        available_at = now() + ($7::double precision * interval '1 second'),
        sent_at = CASE WHEN $4 = 'sent' THEN now() ELSE NULL END
    WHERE lead_id = $1 AND channel = $2 AND attempts = $3 AND status = 'processing'
  `, [job.lead_id, job.channel, job.attempts, outcome.status, sent ? outcome.messageId : null,
    sent ? null : outcome.error, sent ? 0 : outcome.delaySeconds]);
}
