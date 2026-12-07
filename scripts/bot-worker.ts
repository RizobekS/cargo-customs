import {setTimeout as sleep} from 'node:timers/promises';
import {createDatabasePool} from '../lib/leads/database';
import {createTelegramApi} from '../lib/leads/telegram';
import {processNextNotification} from '../lib/leads/worker';
import {loadServerEnvironment, shutdownSignal, telegramToken} from './environment';

loadServerEnvironment();
const signal = shutdownSignal();

async function run() {
  const token = telegramToken();
  const chatIdValue = process.env.TELEGRAM_CHAT_ID?.trim();
  const chatId = Number(chatIdValue);
  if (!chatIdValue || !/^-[1-9]\d*$/.test(chatIdValue) || !Number.isSafeInteger(chatId)) {
    throw new Error('Укажите ID рабочей группы в TELEGRAM_CHAT_ID.');
  }

  const telegram = createTelegramApi(token);
  const webhookUrl = process.env.LEADS_WEBHOOK_URL?.trim();
  const pool = createDatabasePool();
  console.info('[worker] Запущена обработка уведомлений.');
  try {
    while (!signal.aborted) {
      try {
        const processed = await processNextNotification(pool, {telegram, chatId, webhookUrl});
        if (processed) continue;
      } catch {
        console.error('[worker] Ошибка обработки очереди, повтор через 2 секунды.');
      }
      await sleep(2_000, undefined, {signal});
    }
  } finally {
    await pool.end();
  }
}

try {
  await run();
} catch (error) {
  if (!signal.aborted) {
    console.error('[worker]', (error as Error).message);
    process.exitCode = 1;
  }
}
