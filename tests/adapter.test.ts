import {describe, expect, it, vi} from 'vitest';
import {deliverToWebhook} from '@/lib/leads/adapter';
import type {NotificationJob} from '@/lib/leads/repository';

const lead: NotificationJob = {
  lead_id: '54769957-290b-4938-a00f-199be29c7202',
  channel: 'webhook',
  attempts: 1,
  created_at: new Date('2026-12-04T10:00:00Z'),
  source: 'modal',
  locale: 'en',
  contact_name: 'John Smith',
  phone: '998901234567',
  company: null,
  email: null,
  consent: true,
  page_url: 'https://www.cargo-customs.com/en',
  utm: {utm_source: 'test'}
};

describe('lead webhook adapter', () => {
  it('reports a rejected webhook with its status', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, {status: 503}));
    await expect(deliverToWebhook(lead, 'https://example.test/lead', fetcher))
      .rejects.toMatchObject({code: 'webhook_http_503', status: 503});
  });

  it('posts the validated payload to the recipient', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, {status: 204}));
    await deliverToWebhook(lead, 'https://example.test/lead', fetcher);
    expect(fetcher).toHaveBeenCalledOnce();
    const request = fetcher.mock.calls[0];
    expect(request[0]).toBe('https://example.test/lead');
    expect(JSON.parse(String(request[1]?.body))).toEqual({
      source: 'modal', locale: 'en', phone: '+998901234567', fullName: 'John Smith', consent: true,
      pageUrl: 'https://www.cargo-customs.com/en', utm: {utm_source: 'test'}
    });
  });
});
