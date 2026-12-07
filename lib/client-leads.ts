export function readUtm(): Record<string, string> | undefined {
  if (typeof window === 'undefined') return undefined;
  const params = new URLSearchParams(window.location.search);
  const entries = [...params.entries()].filter(([key]) => key.startsWith('utm_')).slice(0, 12);
  return entries.length ? Object.fromEntries(entries) : undefined;
}

export async function submitLead(payload: Record<string, unknown>) {
  const response = await fetch('/api/leads', {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error('lead_submission_failed');
  return response.json() as Promise<{ok: true}>;
}
