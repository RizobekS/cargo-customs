CREATE TABLE leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL CHECK (source IN ('calculation', 'modal')),
  locale text NOT NULL CHECK (locale IN ('ru', 'uz', 'en', 'zh')),
  contact_name text NOT NULL,
  phone text NOT NULL CHECK (phone ~ '^998[0-9]{9}$'),
  company text,
  email text,
  consent boolean NOT NULL CHECK (consent),
  page_url text NOT NULL,
  utm jsonb NOT NULL DEFAULT '{}'::jsonb,
  CHECK ((source = 'calculation' AND company IS NOT NULL AND email IS NOT NULL)
    OR (source = 'modal' AND company IS NULL AND email IS NULL))
);

CREATE TABLE lead_notification_jobs (
  lead_id uuid NOT NULL REFERENCES leads (id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('telegram', 'webhook')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'sent', 'failed')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  available_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  telegram_message_id bigint,
  last_error text,
  PRIMARY KEY (lead_id, channel)
);

CREATE INDEX lead_notification_jobs_ready_idx
  ON lead_notification_jobs (available_at, lead_id, channel)
  WHERE status IN ('pending', 'processing');
