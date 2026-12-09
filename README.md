# Braw Bread

Astro site for Braw Bread - weekly sourdough deliveries, plus cookies and cinnamon rolls.

## Run locally

```bash
npm install
npm run db:migrate:local
npm run dev
```

Dummy logins for development (seeded automatically in dev, never in production):

- Customer: [http://127.0.0.1:4325/login](http://127.0.0.1:4325/login) - username `1`, password `1234`
- Bakehouse admin: [http://127.0.0.1:4325/admin/login](http://127.0.0.1:4325/admin/login) - username `1`, password `1234`

## Edit the business details

Prices, email, delivery day and copy live in `src/data/site.ts`.

The official lockups live in `public/brand/` and are wired through `src/components/Logo.astro`.

## Accounts

Customers, subscriptions, the weekly round and contact-form messages are stored in Cloudflare D1 (`braw-bread`). Schema changes go in `migrations/` as a new numbered file, then run `npm run db:migrate:local` and `npm run db:migrate:remote`.

## Deploy

Hosted on Cloudflare Workers (`braw-bread`) on `brawbread.co.uk`. A second tiny Worker in `redirect-www/` (`braw-bread-www`) owns `www.brawbread.co.uk` and 301s everything to the apex. DNS for the domain is on Cloudflare; GoDaddy is only the registrar.

```bash
npm run deploy        # the site
npm run deploy:www    # the www redirect, rarely needed
```

Production secrets are set with `npx wrangler secret put <NAME>`: `ADMIN_USERNAME`, `ADMIN_PASSWORD` and `SESSION_SECRET`.

## Stack

Astro 7, Tailwind CSS 4, Cloudflare Workers + D1.
