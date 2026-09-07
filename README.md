# Braw Bread

Astro site for Braw Bread - weekly sourdough deliveries, plus cookies and cinnamon rolls.

## Run locally

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` if you want to override local passwords. Dummy logins for development:

- Customer: [http://127.0.0.1:4325/login](http://127.0.0.1:4325/login) - username `1`, password `1234`
- Bakehouse admin: [http://127.0.0.1:4325/admin/login](http://127.0.0.1:4325/admin/login) - username `1`, password `1234`

## Edit the business details

Prices, email, delivery day and copy live in `src/data/site.ts`.

The official lockups live in `public/brand/` and are wired through `src/components/Logo.astro`.

## Accounts

Customer subscriptions and the weekly round are stored in SQLite (`data/braw-bread.db` locally). Passwords are hashed. Change `ADMIN_PASSWORD` and `SESSION_SECRET` before going live.

## Stack

Astro 7, Tailwind CSS 4, Netlify adapter, SQLite.
