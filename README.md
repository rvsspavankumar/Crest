# Crest

A zero-knowledge encrypted personal debt tracker. Climb over the debt mountain.

## Phase 3 — Full Debt Tracker UI

This phase delivers the complete user-facing application, built on top
of the encrypted foundation from Phase 2:

**Six pages:**
- `/dashboard` — Summary cards, utilization meter, Amex promo warnings, upcoming payments, quick links
- `/cards` — All credit cards in avalanche order with utilization bars
- `/loans` — All student loans in payoff priority
- `/calendar` — Monthly grid with due dates, payments, overdue indicators
- `/timeline` — Payoff simulation with avalanche/snowball toggle, projection chart, payoff dates
- `/history` — All payments with debt filter and summary stats

**Per-debt features:**
- Real-time interest accrual (auto-applies once per month, manual override available)
- Log payment with live breakdown (interest vs principal split)
- Quick payment buttons (Min, +$50, +$100, Full balance)
- Edit any field (balance, APR, due day, promo end date, etc.)
- Delete with confirmation
- Negative amortization warning when min < monthly interest

**Architecture wins:**
- Pure domain functions in `src/lib/domain/` (interest, payoff, utilization) — testable, reusable
- `useDebts()` hook hides all encryption from UI components
- Optimistic updates so payments feel instant despite network roundtrip
- All sensitive data encrypted AES-256-GCM before any HTTP request

**Import flow:**
- `/settings/import` lets you seed your account with Revanth's actual 9-debt portfolio in one click
- Optionally wipes existing debts first for a clean start

## Upgrading from Phase 2

```bash
# In your existing crest folder:
npm install
npx prisma migrate dev --name phase3_payments
npm test     # 7 crypto tests + 8 domain tests = 15 passing
npm run dev
```

Then:
1. Log in to your existing account
2. Visit `/settings/import` (or click "Import" in the header)
3. Click "Import" with "Revanth's debts" selected
4. Land back on `/dashboard` with your 9 debts already there

## File Structure

```
src/
├── app/
│   ├── (auth)/                  Unchanged from Phase 2
│   ├── (app)/
│   │   ├── dashboard/           NEW — overview page
│   │   ├── cards/               NEW — cards-only view
│   │   ├── loans/               NEW — loans-only view
│   │   ├── calendar/            NEW — monthly grid
│   │   ├── timeline/            NEW — payoff projection
│   │   ├── history/             NEW — payment log
│   │   └── settings/import/     NEW — sample data seeder
│   └── api/
│       ├── debts/               From Phase 2
│       ├── payments/            NEW — create, list, delete
│       └── keys/                From Phase 2
├── components/
│   ├── ui/
│   │   ├── TabNav.tsx           NEW — top tab navigation
│   │   └── States.tsx           NEW — loading, empty, error
│   ├── dashboard/
│   │   ├── SummaryStrip.tsx     NEW
│   │   ├── UtilizationCard.tsx  NEW
│   │   ├── PromoWarning.tsx     NEW
│   │   └── UpcomingStrip.tsx    NEW
│   ├── debt/
│   │   ├── DebtCard.tsx         NEW — the centerpiece
│   │   └── AddDebtForm.tsx      NEW — add-debt modal
│   ├── calendar/
│   │   └── CalendarView.tsx     NEW
│   ├── timeline/
│   │   └── TimelineView.tsx     NEW
│   └── history/
│       └── HistoryView.tsx      NEW
├── hooks/
│   ├── useUnlock.ts             From Phase 2
│   └── useDebts.ts              NEW — encryption-aware data layer
├── lib/
│   ├── crypto/                  From Phase 2 (unchanged)
│   ├── domain/                  NEW — pure business logic
│   │   ├── format.ts            (fmt, fmtShort, getDaySuffix)
│   │   ├── interest.ts          (monthlyInterest, monthsToPayoff)
│   │   ├── utilization.ts       (computeUtilization)
│   │   ├── payoff.ts            (simulatePayoff)
│   │   └── index.ts             (barrel)
│   ├── auth.ts                  From Phase 1
│   └── prisma.ts                From Phase 1
├── stores/
│   └── unlockStore.ts           From Phase 2
└── types/
    ├── debt.ts                  NEW — Debt + Payment types
    └── next-auth.d.ts           From Phase 1

tests/
├── crypto.test.ts               From Phase 2 (7 tests)
└── domain.test.ts               NEW (8 tests on pure logic)
```

## What's coming in Phase 4

- TOTP 2FA (Google Authenticator-compatible)
- Email verification
- Password change with DEK re-wrap
- Recovery key (24-word seed phrase)
- Rate limiting on auth routes
- CSP headers
- Custom domain on Vercel

## Run tests

```bash
npm test
```

Should pass 15 tests across crypto + domain logic.
