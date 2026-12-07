import {LeadDeliveryError} from './adapter';
import type {NotificationJob} from './repository';

type TelegramUpdate = {
  update_id: number;
  message?: {
    text?: string;
    chat: {id: number; type: string};
    is_topic_message?: boolean;
    message_thread_id?: number;
  };
};

type TelegramResponse<Result> =
  | {ok: true; result: Result}
  | {ok: false; error_code?: number; parameters?: {retry_after?: number}};

const tashkentDate = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Asia/Tashkent', dateStyle: 'short', timeStyle: 'medium'
});

export function formatTelegramLead(lead: NotificationJob) {
  const oneLine = (text: string) => text.replace(/\s+/gu, ' ').trim();
  return [
    `Заявка ${lead.lead_id}`,
    `Дата и время: ${tashkentDate.format(lead.created_at)} (Asia/Tashkent)`,
    `Источник: ${lead.source === 'calculation' ? 'Расчёт и аудит' : 'Обсудить задачу'}`,
    `Контактное лицо: ${oneLine(lead.contact_name)}`,
    `Телефон: +${lead.phone}`,
    lead.company && `Компания: ${oneLine(lead.company)}`,
    lead.email && `Email: ${oneLine(lead.email)}`
  ].filter(Boolean).join('\n');
}

export function createTelegramApi(token: string, fetcher: typeof fetch = fetch) {
  async function call<Result>(method: string, payload: object, signal?: AbortSignal, timeout = 10_000): Promise<Result> {
    let response: Response;
    const deadline = AbortSignal.timeout(timeout);
    try {
      response = await fetcher(`https://api.telegram.org/bot${token}/${method}`, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify(payload),
        signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
        redirect: 'error'
      });
    } catch {
      throw new LeadDeliveryError('telegram_network_error');
    }

    const data: TelegramResponse<Result> | null = await response.json().catch(() => null);
    if (response.ok && data?.ok === true && data.result !== undefined) return data.result;

    const status = !response.ok ? response.status : data?.ok === false ? data.error_code : undefined;
    const retryAfter = data?.ok === false ? data.parameters?.retry_after : undefined;
    throw new LeadDeliveryError(status ? `telegram_http_${status}` : 'telegram_invalid_response', status,
      typeof retryAfter === 'number' && Number.isSafeInteger(retryAfter) && retryAfter > 0 ? retryAfter : undefined);
  }

  return {
    getMe: (signal?: AbortSignal) => call<{username: string}>('getMe', {}, signal),
    getWebhookInfo: (signal?: AbortSignal) => call<{url: string}>('getWebhookInfo', {}, signal),
    getUpdates: (offset: number | undefined, signal: AbortSignal) => call<TelegramUpdate[]>('getUpdates', {
      offset, timeout: 25, allowed_updates: ['message']
    }, signal, 35_000),
    async sendMessage(chatId: number, text: string, threadId?: number, signal?: AbortSignal) {
      const result = await call<{message_id: number}>('sendMessage', {
        chat_id: chatId, text, link_preview_options: {is_disabled: true}, message_thread_id: threadId
      }, signal);
      if (!Number.isSafeInteger(result?.message_id)) throw new LeadDeliveryError('telegram_invalid_response');
      return result.message_id;
    }
  };
}

export type TelegramApi = ReturnType<typeof createTelegramApi>;
