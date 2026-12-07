import type {Pool} from 'pg';
import {deliverToWebhook, LeadDeliveryError} from './adapter';
import {claimNotification, recordNotificationOutcome, type NotificationChannel} from './repository';
import {formatTelegramLead, type TelegramApi} from './telegram';

export async function processNextNotification(pool: Pool, options: {
  telegram: TelegramApi;
  chatId: number;
  webhookUrl?: string;
  webhookFetch?: typeof fetch;
}) {
  const channels: NotificationChannel[] = ['telegram'];
  if (options.webhookUrl) channels.push('webhook');
  const job = await claimNotification(pool, channels);
  if (!job) return false;

  let messageId: number | null = null;
  try {
    if (job.channel === 'telegram') {
      messageId = await options.telegram.sendMessage(options.chatId, formatTelegramLead(job));
    } else {
      await deliverToWebhook(job, options.webhookUrl!, options.webhookFetch);
    }
  } catch (error) {
    if (!(error instanceof LeadDeliveryError)) throw error;
    const retryable = !error.status || error.status >= 500 || [408, 429].includes(error.status);
    const delaySeconds = Math.max(error.retryAfter ?? 0, Math.min(900, 5 * 2 ** (job.attempts - 1)));
    await recordNotificationOutcome(pool, job, {
      status: retryable ? 'pending' : 'failed', error: error.code, delaySeconds: retryable ? delaySeconds : 0
    });
    console.warn('[worker] delivery failed', {channel: job.channel, leadId: job.lead_id, code: error.code, retryable});
    return true;
  }

  await recordNotificationOutcome(pool, job, {status: 'sent', messageId});
  return true;
}
