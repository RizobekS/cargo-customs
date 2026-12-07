import {expect, it, vi} from 'vitest';
import {pollChatId} from '@/lib/leads/chat-id';
import {createTelegramApi} from '@/lib/leads/telegram';

const token = '1234:test_token';
const telegramResponse = (result: unknown) => Response.json({ok: true, result});

it('reads group and supergroup IDs from Telegram updates and replies in the same chats', async () => {
  const controller = new AbortController();
  const update = (id: number, chatId: number, type: string, text: string, topic?: number) => ({
    update_id: id,
    message: {text, chat: {id: chatId, type}, is_topic_message: !!topic, message_thread_id: topic}
  });
  const fetcher = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(telegramResponse({url: ''}))
    .mockResolvedValueOnce(telegramResponse({username: 'CargoTestBot'}))
    .mockResolvedValueOnce(telegramResponse([
      update(1, 212, 'private', '/chatid@CargoTestBot'),
      update(2, -1234, 'group', '/chatid@CargoTestBot'),
      update(3, -1001111222233, 'supergroup', '/chatid@cargotestbot', 17),
      update(4, -321, 'group', '/chatid@SomeOtherBot')
    ]))
    .mockResolvedValueOnce(telegramResponse({message_id: 19}))
    .mockResolvedValueOnce(telegramResponse({message_id: 20}))
    .mockImplementationOnce(async () => {
      controller.abort();
      return telegramResponse([]);
    });

  const ready = vi.fn();
  await pollChatId(createTelegramApi(token, fetcher), controller.signal, ready);
  expect(ready).toHaveBeenCalledWith('CargoTestBot');
  const calls = fetcher.mock.calls.map(([url, request]) => ({
    method: String(url).split('/').at(-1), payload: JSON.parse(String(request?.body))
  }));
  expect(calls.map(({method}) => method)).toEqual(['getWebhookInfo', 'getMe', 'getUpdates', 'sendMessage', 'sendMessage', 'getUpdates']);
  expect(calls[2].payload).toEqual({timeout: 25, allowed_updates: ['message']});
  expect(calls[3].payload).toMatchObject({chat_id: -1234, text: 'TELEGRAM_CHAT_ID=-1234'});
  expect(calls[4].payload).toMatchObject({chat_id: -1001111222233, message_thread_id: 17, text: 'TELEGRAM_CHAT_ID=-1001111222233'});
  expect(calls[5].payload.offset).toBe(5);
});

it('reports a configured incoming Telegram webhook without polling or deleting it', async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(telegramResponse({url: 'https://example.test/bot'}));
  await expect(pollChatId(createTelegramApi(token, fetcher), new AbortController().signal, vi.fn()))
    .rejects.toThrow(/Настроен входящий Telegram webhook/);
  expect(fetcher).toHaveBeenCalledOnce();
});

it('reports a conflict that occurs after polling starts', async () => {
  const fetcher = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(telegramResponse({url: ''}))
    .mockResolvedValueOnce(telegramResponse({username: 'CargoTestBot'}))
    .mockResolvedValueOnce(Response.json({ok: false, error_code: 409}, {status: 409}));
  await expect(pollChatId(createTelegramApi(token, fetcher), new AbortController().signal, vi.fn()))
    .rejects.toThrow(/Конфликт Telegram polling \(409\)/);
});
