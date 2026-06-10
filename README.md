# Crest

A zero-knowledge encrypted personal debt tracker. Climb over the debt mountain.

## Phase 1 — Authentication Scaffold

This phase delivers:
- Next.js 15 + TypeScript + Tailwind setup
- PostgreSQL database with Prisma ORM
- Email + password authentication (NextAuth v5)
- Protected dashboard route
- Sign up, log in, log out flows
- Bcrypt-hashed passwords (12 rounds)
- Multi-user ready (each user has their own data — added in Phase 2)

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Set up a free PostgreSQL database

Pick one (both free):
- **Neon** (recommended): https://neon.tech — sign in with GitHub → create project → copy connection string
- **Vercel Postgres**: https://vercel.com/dashboard/stores → create → copy connection string

### 3. Configure environment

Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Edit `.env.local`:
```
DATABASE_URL="postgresql://..."   # from step 2
AUTH_SECRET="..."                  # generate with: openssl rand -base64 32
AUTH_URL="http://localhost:3000"   # change to your domain in production
```

### 4. Initialize the database
```bash
npx prisma generate
npx prisma migrate dev --name init
```

### 5. Run it
```bash
npm run dev
```

Open http://localhost:3000

### 6. Try it
- Visit `/signup` — create an account
- You'll be redirected to `/dashboard`
- Click "Log out" — you'll be sent to `/login`
- Try visiting `/dashboard` directly while logged out — you'll be redirected to login

## Deploy to Vercel

```bash
# Push to GitHub first
git init
git add .
git commit -m "Crest Phase 1"
git remote add origin git@github.com:YOUR_USERNAME/crest.git
git push -u origin main

# Then on vercel.com:
# 1. Import the repo
# 2. Add the same env vars (DATABASE_URL, AUTH_SECRET, AUTH_URL=https://YOUR_DOMAIN)
# 3. Deploy
```

## Coming in later phases

- **Phase 2**: AES-256-GCM client-side encryption layer
- **Phase 3**: Full debt tracker UI (dashboard, calendar, timeline, history)
- **Phase 4**: TOTP 2FA, email verification, data export

## Architecture

```
src/
├── app/                   Next.js App Router
│   ├── (auth)/           Public auth pages
│   ├── (app)/            Protected pages
│   └── api/              API endpoints
├── components/           React components
├── lib/                  Shared utilities (auth, db)
└── types/                TypeScript types
```

---

Built with ❤️ as a portfolio project.
