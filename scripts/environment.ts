import nextEnv from '@next/env';

export function loadServerEnvironment() {
  nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production');
}

export function telegramToken() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token || !/^\d+:[\w-]+$/.test(token)) throw new Error('Укажите TELEGRAM_BOT_TOKEN в переменных окружения.');
  return token;
}

export function shutdownSignal() {
  const controller = new AbortController();
  const stop = () => controller.abort();
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  return controller.signal;
}
