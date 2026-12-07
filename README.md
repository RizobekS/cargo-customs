# CARGO-CUSTOMS

Production-oriented multilingual corporate site built from the final light Figma frame. The application uses Next.js App Router, TypeScript, `next-intl`, React Hook Form, Zod, Motion, Vitest and Playwright.

## Local development

Requirements: Node.js 22+ and npm 10+. Use Docker Compose or a local PostgreSQL installation.

Copy `.env.example` to `.env.local` if the file does not already exist. For the default Compose database, set the local URL as follows.

```dotenv
DATABASE_URL=postgresql://cargo_customs:local_dev_password@127.0.0.1:5432/cargo_customs
```

```bash
npm install
docker compose up -d --wait db
npm run db:migrate
npm run dev
```

If `.env.local` already defines `DB_NAME`, `DB_USER`, `DB_PASSWORD` or `DP_PORT`, use `docker compose --env-file .env.local up -d --wait db` and match `DATABASE_URL` to those settings. URL-encode any special characters in the connection credentials. If an installed PostgreSQL already owns port 5432, use that instance or choose a different local port in both `DP_PORT` and `DATABASE_URL`. The named Compose volume retains the database across restarts.

Open `http://localhost:3000/ru`. Available locale routes are `/ru`, `/uz`, `/en` and `/zh`; the root route is redirected to Russian.

## Checks and production build

On a fresh checkout, generate the Next.js types before running the standalone type check or `npm run check`.

```bash
npx next typegen
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
```

`npm run check` runs lint, typecheck, Vitest and the production build in sequence. Create a separate PostgreSQL database for tests. The default Compose service can create it with `docker compose exec db createdb -U cargo_customs cargo_customs_test`.

```bash
export TEST_DATABASE_URL=postgresql://cargo_customs:local_dev_password@127.0.0.1:5432/cargo_customs_test
npm run check
npm run test:e2e
```

In PowerShell, set `$env:TEST_DATABASE_URL = 'postgresql://cargo_customs:local_dev_password@127.0.0.1:5432/cargo_customs_test'`. With `TEST_DATABASE_URL` set, Vitest exercises the queue and worker in an isolated schema with a mocked Telegram API. Playwright applies migrations to the test database and runs the production site on port 3100. It checks both forms and writes screenshots to `screenshots/`.

## Lead delivery

Both forms submit to `POST /api/leads`. The endpoint validates the payload and writes the lead and its notification jobs to PostgreSQL in one transaction. It acknowledges the form after the commit and returns `503` when storage is unavailable. PostgreSQL stores the phone as digits, for example `998971234567`.

### Set up Telegram

1. Message [@BotFather](https://t.me/BotFather), run `/newbot` and put the token in the server-side `TELEGRAM_BOT_TOKEN` variable.
2. Add the bot to the private work group and allow it to send messages.
3. Run `npm run bot:chat-id`. In the group, send `/chatid@your_bot_username`. The bot replies there with `TELEGRAM_CHAT_ID=…` for both groups and supergroups.
4. Copy the entire `TELEGRAM_CHAT_ID` line into `.env.local` or set the value in the host environment. Stop the polling script with Ctrl+C and start `npm run bot:worker` in a separate terminal or service.

The setup script uses Telegram long polling and reports a conflict with an incoming Telegram webhook or another polling process. The worker sends via `sendMessage` to the configured `TELEGRAM_CHAT_ID`. [Telegram Bot API](https://core.telegram.org/bots/api#getupdates)

The worker records each attempt and the Telegram message ID. It retries network errors and transient HTTP responses with backoff and honours Telegram’s `retry_after` for a 429 response. A definitive rejection, such as a bot forbidden to post, places the job in `failed` with the error code. After correcting the cause, an operator can set that job’s `status` to `pending` and `available_at` to `now()` in `lead_notification_jobs`. If a worker stops after Telegram accepts a message but before the delivery status is saved, a retry can produce a second message with the same lead ID.

### Optional webhook

Set `LEADS_WEBHOOK_URL` on both the Next.js service and the worker to queue a second notification for each new lead. The webhook keeps its original JSON fields and receives the phone in E.164 format, for example `+998971234567`. Its delivery status is tracked independently of Telegram.

## Deployment

Set `DATABASE_URL` and `NEXT_PUBLIC_SITE_URL` in `.env.production.local` on the server. Add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` for the notification worker.

```bash
npm ci --include=dev
npm run build
NODE_ENV=production npm run db:migrate
npm run start -- --hostname 127.0.0.1 --port 3000
```

Point Nginx at `http://127.0.0.1:3000` and run `NODE_ENV=production npm run bot:worker` as a separate service. The detailed server guide is available in the local project as `DEPLOYMENT.md`.

## Design notes

- Control frame: 1440×9462.18 px.
- Measured palette: `#FFFFFF`, `#F6F4EB`, `#2C302E`, `#4A5335`, footer `#363D27`.
- The 120 px desktop gutters and section heights are checked against the supplied 2× PNG references. Typography is self-hosted using Montserrat Semibold for headings, Inter Regular for body text, Inter Medium for navigation and IBM Plex Mono Medium for machine labels.
- Layer geometry and Russian copy come from the local Figma handoff for `78:32`, `78:874` and `78:1751`. The 22 rendered SVGs in `public/figma` are byte-for-byte copies of the named handoff assets. The two reference map compositions with baked-in Russian lettering are excluded. The map labels in the site are translated HTML.
- The two phone numbers and footer legal line are transcribed from their respective Figma layers. The Figma export does not establish that the numbers or bank details are current.
- The source file contains no dedicated mobile frames; responsive behaviour follows the same visual system and the technical specification.
- The modal overlays approximate Figma’s progressive blur with layered CSS backdrop filters over the live page. The calculation form starts with consent checked and the discussion form asks the user to select it. The footer wordmark is decorative.

## Verification notes

- The checks cover all four locales, both modal states and storage from both forms through the production API. The queue tests cover Telegram delivery, retry, storage outage and the optional webhook adapter.
- The previous mobile Lighthouse report is a local verification artifact and predates the typography update. It measured Performance 69, Accessibility 96, Best Practices 100 and SEO 92, with LCP of 1.04 seconds and CLS of 0.
- The desktop screenshots are captured from Chromium at 1440 × 900 CSS px and compared to the supplied PNGs rescaled to the same pixel grid. Desktop, tablet, mobile and both modal captures are in `screenshots/`.

## Project structure

```text
app/[locale]        Localised App Router pages and metadata
app/api/leads       Server endpoint for lead acceptance
components/layout   Header and footer
components/sections Page sections
components/forms    Validated forms
components/modal    Accessible modal states
lib                 Validation, phone, persistence, notification and rate limiting
db/migrations       PostgreSQL schema changes
scripts             Migration, chat ID polling and delivery worker commands
messages            Complete RU/UZ/EN/ZH dictionaries
tests               Unit tests
e2e                 Interaction and visual tests
```
