import type {NotificationJob} from './repository';

export class LeadDeliveryError extends Error {
  constructor(
    public readonly code: string,
    public readonly status?: number,
    public readonly retryAfter?: number
  ) {
    super(code);
    this.name = 'LeadDeliveryError';
  }
}

export async function deliverToWebhook(
  lead: NotificationJob,
  webhookUrl: string,
  fetcher: typeof fetch = fetch
) {
  let response: Response;
  try {
    response = await fetcher(webhookUrl, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        source: lead.source,
        locale: lead.locale,
        phone: `+${lead.phone}`,
        ...(lead.source === 'modal'
          ? {fullName: lead.contact_name}
          : {
              company: lead.company,
              contactName: lead.contact_name,
              email: lead.email
            }),
        consent: lead.consent,
        pageUrl: lead.page_url,
        utm: lead.utm
      }),
      signal: AbortSignal.timeout(8_000)
    });
  } catch {
    throw new LeadDeliveryError('webhook_network_error');
  }

  if (!response.ok) {
    throw new LeadDeliveryError(`webhook_http_${response.status}`, response.status);
  }
}
