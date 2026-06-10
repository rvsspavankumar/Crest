# Crest Security Architecture

This document describes how Crest protects your financial data using
zero-knowledge encryption. It's written so you can both understand the
guarantees the system provides AND explain them in a portfolio/interview
setting.

## Threat Model

We're protecting against three primary threats:

1. **Database breach.** An attacker exfiltrates the production database.
2. **Malicious server insider.** Someone with read access to the database
   (employee, contractor, host provider engineer) tries to view user data.
3. **Server compromise (read-only).** Logs, backups, or storage are exposed.

We are explicitly **not** protecting against:

- **Compromised browser/device.** If the user's machine is owned, the
  attacker can read memory and intercept the password as it's typed.
- **Targeted XSS injection.** Maliciously injected JavaScript could steal
  the password. Mitigations: strict CSP, no third-party scripts, no
  user-generated HTML.
- **Forgotten passwords.** No recovery mechanism exists. This is a
  feature, not a bug: any recovery path would be a backdoor.

## Cryptographic Primitives

| Purpose | Primitive | Parameters |
|---|---|---|
| Password storage | bcrypt | cost = 12 |
| Key derivation | PBKDF2-HMAC-SHA256 | 210,000 iterations, 16-byte salt |
| Symmetric encryption | AES-256-GCM | 256-bit key, 96-bit IV, 128-bit tag |
| Random generation | `crypto.getRandomValues` | CSPRNG |
| Session tokens | JWT in HTTP-only cookie | HS256, AUTH_SECRET |

## Key Hierarchy

```
User Password
     │
     ▼ PBKDF2 (210k iter, salt)
   KEK (Key Encryption Key)
     │
     ▼ AES-GCM encrypt
  Wrapped DEK ──────────► stored on server
     │
     ▼ AES-GCM decrypt (in browser, after unlock)
   DEK (Data Encryption Key)
     │
     ▼ AES-GCM encrypt
  Wrapped Debt Data ─────► stored on server
```

The DEK is generated once per user at signup. It's a 256-bit random key
used to encrypt all of the user's actual data (debts, payments, settings).

The KEK is *derived* from the password every time, never persisted. It's
used only to encrypt/decrypt the DEK itself.

This two-layer design means a password change requires only re-wrapping
the DEK (a few bytes), not re-encrypting potentially thousands of records.

## What the Server Sees

For a typical user, the server's view of their account looks like:

```
User {
  id: "cm5x...",
  email: "user@example.com",
  hashedPassword: "$2b$12$...",       ← bcrypt, one-way
  encryptedDek: "AcQE9...AlVxXg==",   ← AES-GCM ciphertext
  kdfSalt: "lJv2RkQ3...",             ← random salt (not secret)
  name: "Pavan",
  createdAt: "2026-06-09T...",
}

Debt {
  id: "cm5y...",
  userId: "cm5x...",
  encryptedPayload: "AfX8...wQ==",    ← all debt fields, AES-GCM
  sortOrder: 0,
  createdAt: "...",
}
```

Notice what's *not* there:
- The user's password (never sent in any form except for bcrypt comparison)
- The user's KEK (never sent, ever)
- The cleartext DEK (only ciphertext is stored)
- The cleartext debt fields (balance, APR, name, etc.)

## Full Roundtrip: Saving a Debt

```
Browser                                Server
───────                                ──────
1. User enters debt fields
2. Browser has DEK in memory (Zustand)
3. const ct = AES-GCM(DEK, JSON(debt))
4. POST /api/debts {encryptedPayload: ct} ──► 5. Auth check: valid session?
                                              6. INSERT INTO debts ...
                                              7. Return {id, encryptedPayload}
9. Receive {debt}                        ◄────
10. Add to local state
```

The server never sees the debt name, balance, APR, or anything else
sensitive. From its perspective, `encryptedPayload` is just an opaque
string.

## Full Roundtrip: Loading Debts

```
Browser                                Server
───────                                ──────
1. GET /api/debts ─────────────────────► 2. Auth check
                                         3. SELECT * FROM debts WHERE userId = ?
                                         4. Return [{id, encryptedPayload}, ...]
5. For each row:
   const debt = JSON(AES-GCM-decrypt(DEK, encryptedPayload))
6. Render decrypted debts in UI
```

Decryption happens entirely in the browser. The DEK never leaves memory.

## Wrong-Password Detection

AES-GCM is an *authenticated* encryption mode. Each ciphertext includes
a 16-byte authentication tag. If decryption is attempted with the wrong
key, the auth tag check fails and decryption throws an exception.

This means a wrong password at unlock time produces a clean error
("Wrong password") rather than garbage data. There's no ambiguity.

## Why Not localStorage for the DEK?

We considered persisting the unwrapped DEK in localStorage so the user
wouldn't need to re-unlock on every browser session. We chose not to:

- localStorage is readable by any JavaScript on the page (XSS bypass)
- Stealing the browser profile (e.g. via local malware) would yield the DEK
- Multi-device users would have a stale DEK on disk that the password
  rotation can't reach

Instead, the DEK lives in memory only. The user enters their password
once per browser session.

## Why bcrypt AND PBKDF2 (isn't that redundant)?

They protect different things:

- **bcrypt** is used by the server to verify the user's password without
  storing it. The hash is one-way and slow.
- **PBKDF2** is used by the browser to derive an *encryption key* from
  the password. The output is a key, not a hash.

You can't use bcrypt for key derivation (it's not designed to produce
fixed-size cryptographic keys), and you can't use PBKDF2 for password
verification without re-deriving the key on every login (wasteful).

Both run on the *same input* (the password) but produce different outputs
for different purposes.

## What's Still TODO

These items are tracked for Phase 4 hardening:

- [ ] **TOTP 2FA** — second factor via Google Authenticator
- [ ] **Email verification** — confirm users own their emails
- [ ] **Password change** — re-wrap DEK (requires keeping raw DEK around in memory during the operation)
- [ ] **Recovery key** — optional opt-in 24-word seed that can also unwrap the DEK
- [ ] **Rate limiting** — throttle login + signup attempts
- [ ] **CSP headers** — Content-Security-Policy to lock down XSS surface
- [ ] **Audit log** — track signins, password changes, data exports

## Auditing the Crypto

Because this is a portfolio project, transparency matters. The entire
encryption layer is in `src/lib/crypto/` — about 400 lines of TypeScript.

Key files to review:
- `kdf.ts` — PBKDF2 key derivation
- `aes.ts` — AES-GCM encrypt/decrypt
- `keys.ts` — DEK generation and wrapping
- `index.ts` — `provisionNewUser`, `unlockUser` orchestration

All cryptographic primitives come from the browser's `crypto.subtle`
API (Web Crypto), which is implemented natively (not in JS) and audited
by the browser vendors.

## Vocabulary

- **Plaintext** — the original, readable data
- **Ciphertext** — the encrypted, unreadable data
- **DEK (Data Encryption Key)** — symmetric key that encrypts user data
- **KEK (Key Encryption Key)** — symmetric key that encrypts the DEK
- **Salt** — random per-user value mixed into key derivation
- **IV (Initialization Vector)** — random per-message value mixed into encryption
- **Auth tag** — integrity check appended by AES-GCM
- **PBKDF2** — Password-Based Key Derivation Function, version 2
- **Zero-knowledge** — server has no knowledge of plaintext data
