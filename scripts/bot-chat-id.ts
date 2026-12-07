import {pollChatId} from '../lib/leads/chat-id';
import {createTelegramApi} from '../lib/leads/telegram';
import {loadServerEnvironment, shutdownSignal, telegramToken} from './environment';

loadServerEnvironment();
const signal = shutdownSignal();

try {
  await pollChatId(createTelegramApi(telegramToken()), signal, (username) => {
    console.info(`Отправьте /chatid@${username} в рабочей группе.`);
  });
} catch (error) {
  if (!signal.aborted) {
    console.error('[telegram]', (error as Error).message);
    process.exitCode = 1;
  }
}
