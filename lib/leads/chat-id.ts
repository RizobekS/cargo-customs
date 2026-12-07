import {setTimeout as sleep} from 'node:timers/promises';
import {LeadDeliveryError} from './adapter';
import type {TelegramApi} from './telegram';

export async function pollChatId(telegram: TelegramApi, signal: AbortSignal, onReady: (username: string) => void) {
  const webhook = await telegram.getWebhookInfo(signal);
  if (webhook.url) throw new Error('Настроен входящий Telegram webhook. getUpdates и webhook нельзя использовать одновременно.');

  const {username} = await telegram.getMe(signal);
  onReady(username);
  let offset: number | undefined;

  while (!signal.aborted) {
    try {
      const updates = await telegram.getUpdates(offset, signal);
      for (const {update_id, message} of updates) {
        const chat = message?.chat;
        const command = message?.text?.match(/^\/chatid(?:@([a-z\d_]+))?\s*$/i);
        if (chat && (chat.type === 'group' || chat.type === 'supergroup') && chat.id < 0 && Number.isSafeInteger(chat.id)
          && command && (!command[1] || command[1].toLowerCase() === username.toLowerCase())) {
          const threadId = message?.is_topic_message ? message.message_thread_id : undefined;
          await telegram.sendMessage(chat.id, `TELEGRAM_CHAT_ID=${chat.id}`, threadId, signal);
        }
        offset = update_id + 1;
      }
    } catch (error) {
      if (signal.aborted) return;
      if (!(error instanceof LeadDeliveryError)) throw error;
      if (error.status === 409) {
        throw new Error('Конфликт Telegram polling (409). Проверьте входящий webhook и другие процессы getUpdates для этого бота.');
      }
      if (error.status && error.status < 500 && ![408, 429].includes(error.status)) throw error;
      await sleep((error.retryAfter ?? 3) * 1_000, undefined, {signal});
    }
  }
}
