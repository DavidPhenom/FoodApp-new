# FoodVerse backend review

Reviewer stance: strict backend lead reading the server end to end. Written section by section; every section lists what was read, what was found, what was fixed and what is still open. Status words: **Fixed**, **Open**, **Fine as is**.

Size of the thing: `server/src` is 643 KB in 34 files; `server.mjs` alone is 1,954 lines / 342 KB with 317 routes. 167 server tests. Zero runtime dependencies.

---

# Section B1: randomness, passwords, request handling (12 Dec 2026)

Read: sign-in and password code, how codes and ids are made, the request pipeline (headers, body limits, rate limits, CORS, errors), shutdown.

| # | Finding | Status |
|---|---|---|
| B1.1 | Delivery PINs, pickup and collection codes, table-booking PINs and last-call claim codes were made with `Math.random`, which is predictable | **Fixed**: new `rint()` in `util.mjs` uses `crypto.randomInt`; all 7 uses replaced (including order and contract ids) |
| B1.2 | Sign-in hashed the password with `scryptSync` on the main thread, so a burst of attempts froze every other request | **Fixed**: `checkPasswordAsync` runs scrypt off the main thread and is used by sign-in; the other calls are signed-in and rate-limited, and stay as they are |
| B1.3 | A failure could not be traced: the log line had no id and the phone saw only "Something went wrong" | **Fixed**: every answer carries `X-Request-Id`; the 500 body returns `ref`, and the log line starts with the same id |
| B1.4 | Handled-webhook records (`processed`) were never removed, so the database file grew forever (and the whole file is rewritten on each save) | **Fixed**: the minute sweep drops records older than 90 days |
| B1.5 | Sign-in already has per-address and per-account limits, a dummy hash against account guessing, `__proto__` stripping, body size caps per route, HSTS, nosniff, no-referrer, frame deny, request and header timeouts, graceful shutdown | **Fine as is** |
| B1.6 | Webhook: signature checked on the raw body before anything is read; a retry finishes an unconfirmed charge | **Fine as is** |
| B1.7 | Routes are found by testing 317 regular expressions in order on every request | **Open, low**: index by method and first path segment when traffic needs it |
| B1.8 | `server.mjs` is one 342 KB file | **Open**: split by area (auth, food, chef, catering, admin) when each is next changed; no behaviour defects found from size alone |
| B1.9 | No idempotency on order and wallet POSTs: a double tap that reaches the server twice could create two orders or two withdrawals | **Fixed**: an `Idempotency-Key` header (10 minutes) is honoured on any signed-in POST and the first answer is returned. (Matching on identical bodies without a key was tried and dropped: two genuine withdrawals of the same amount, and the order-replay refusal, must still behave as separate requests.) The phone does not send the header yet: **Open, small** |
| B1.10 | Logs are free text, not structured | **Open, low**: print one JSON line per event once a log service is used |

---

# Section B2: storage, rate limits, access control (13 Dec 2026)

Read: `db.mjs`, `pgdb.mjs`, the limiter, all 315 routes for missing sign-in checks, backup and file paths.

| # | Finding | Status |
|---|---|---|
| B2.1 | File store wrote and swapped the file without forcing it to disk, so a power cut could leave a truncated file | **Fixed**: data is flushed to disk before the swap |
| B2.2 | The rate limiter erased every counter once 5,000 different callers had been seen, so a flood of fake callers reset sign-in and code limits | **Fixed**: only finished windows are forgotten; a hard cap of 20,000 trims the oldest; new test |
| B2.3 | Postgres text helper escaped quotes but not null bytes | **Fixed**: null bytes stripped (with `standard_conforming_strings` on, nothing else needs escaping) |
| B2.4 | Route check: of 315 routes, 45 have no sign-in check inside them; each is on the intended open list (health, register, reset, partner application, public catalog, webhook) or is token-guarded (`backup-pull`, share links) or is rate limited (`bank/resolve`) | **Fine as is** |
| B2.5 | Backup names from the URL are matched against `db-<id>.json` before any file is opened (no path tricks) | **Fine as is** |
| B2.6 | Postgres store: versioned writes, single active server lease, partial saves, written before the answer is sent | **Fine as is** |
| B2.7 | Every save writes the whole collection that changed, and each transaction copies the whole data first for rollback; fine for a pilot, slow at tens of thousands of orders | **Open**: move orders and ledger to their own tables (the code is shaped for it) before real volume |
| B2.8 | Money is stored as plain numbers of naira with two decimals and checked by `isMoney` | **Fine as is** for the pilot; **Open**: move to whole kobo if the provider ever needs it |

---

# Section B3: configuration, secrets, health, logs (13 Dec 2026)

| # | Finding | Status |
|---|---|---|
| B3.1 | Start-up refuses a missing, short (under 16) or obvious placeholder `FV_SECRET`; admin password is checked for strength | **Fine as is** |
| B3.2 | Secrets are not written to the log (searched every `log(` call for password, token, secret) | **Fine as is** |
| B3.3 | `/health` shows version, payment provider and storage kind to anyone | **Fine as is** for a pilot (needed by uptime checks); **Open, low**: trim to `ok` when the server goes public |
| B3.4 | `/health` does not prove the database answers | **Open, low**: add a cheap read check |
| B3.5 | Error answers never include stack traces; 500s now carry only the request id | **Fine as is** |

Backend items still open across all sections: B1.7 route lookup, B1.8 split `server.mjs`, B1.10 structured logs, B2.7 orders and ledger tables, B3.3, B3.4, phone does not yet send `Idempotency-Key`.

---

# Section B4: money logic, read line by line (13 Dec 2026)

Read: `wallet.mjs`, `escrow.mjs`, `providers.mjs`, `orders.mjs` (pricing, discounts, refunds, settlement), `contracts.mjs` (every escrow movement), the top-up and webhook routes.

| # | Finding | Status |
|---|---|---|
| B4.1 | Payout reference sent to Paystack was our short upper-case id (for example `W1A2B3C4D5`). Paystack wants 16 or more lower-case characters, so live payouts would likely have been refused. This was never run against the live API | **Fixed**: provider copy is `fv-payout-` + the id in lower case, and webhook events are mapped back to our id; test added. Still **to confirm in Paystack test mode** |
| B4.2 | If a payout call failed in an unclear way (timeout, network, provider 5xx) five times, the payout was marked failed and the money went back to the provider's balance, although the bank may already have sent it (double payout) | **Fixed**: an unclear failure now ends as `needs_review` (money stays held until the provider's webhook or an admin settles it); a clear refusal still returns the money; later errors after an unclear try also count as unclear; 3 test cases; admin page explains the new state |
| B4.3 | Provider calls to Paystack, email, push and FCM had no timeout, so a hung provider would hang the request or the payout runner | **Fixed**: 10 to 20 second limits on all five; the other calls already had them |
| B4.4 | A provider balance, top-up limits, deposit settlement and escrow integrity used plain `+`/`-` on naira with kobo, so rounding drift could wrongly block a withdrawal or flag a healthy contract | **Fixed**: all go through the kobo helpers (`addM`, `subM`, `sameM`) |
| B4.5 | An order refund could be issued twice if two paths reached it (for example cancel then reject) | **Fixed**: one refund per order (`refundedAt`) |
| B4.6 | Item prices, extras, fees, tips, discounts and promo use are checked against the server's own menu and rules; the total cannot be sent by the phone | **Fine as is** |
| B4.7 | Top-up credits the requested amount once (`done` flag) and rejects an under-payment; webhooks are signed and recorded | **Fine as is** |
| B4.8 | Escrow already rounds every figure to the kobo and checks ledger against held money | **Fine as is** |
| B4.9 | A refund that fails five times is shown as failed in the outbox; nothing pages an admin | **Open, medium**: raise an admin alert for failed refunds and for `needs_review` payouts |

# Section B5: authorization, per route (13 Dec 2026)

Read: the 74 routes that take an id, and the full text of 13 of the most sensitive ones (crew threads and contacts, contract passport and cook camera, chat, calls, fleet rider status, offers, branches, bookings, last-call refunds, tickets, order calls).

| # | Finding | Status |
|---|---|---|
| B5.1 | Every one of those checks that the signed-in person belongs to the record (party to the order, member of the crew event, owner of the ticket, same fleet, same restaurant) before reading or changing it | **Fine as is** |
| B5.2 | A wrong id answers "not found" in the sensitive routes, so ids cannot be probed for existence | **Fine as is** |
| B5.3 | Wrong delivery or pickup codes are counted and stop after 5 tries | **Fine as is** |
| B5.4 | Group order codes are `FV` plus 4 hex characters (65,000 possibilities), so a determined person could guess one and join someone's group | **Open, low**: lengthen to 8 characters (needs a small app change, because codes are typed by hand) |
| B5.5 | Voice notes (up to 12 MB per chat) are stored inside the main database, which is rewritten on every save | **Open, medium**: keep audio as separate files and store only the file name |

# Section B6 to B8: input limits, outside services, concurrency (13 Dec 2026)

| # | Finding | Status |
|---|---|---|
| B6.1 | Request bodies are size-limited per route (200 KB default, larger only for chat, files and desk); strings and numbers are checked with `isStr`/`int`/`isMoney` before use; extras, items, promo lists and menus are capped | **Fine as is** |
| B6.2 | Menu prices and extras cannot be negative (checked on publish) | **Fine as is** |
| B7.1 | Outside calls: see B4.3. Payment, payout and refund retries use fixed references so the provider can recognise a repeat | **Fine as is** after B4.1 |
| B7.2 | Email, SMS and push failures never block an order; they are logged and retried or skipped | **Fine as is** (read, not provoked live) |
| B8.1 | All writes run one at a time through `db.tx`, with rollback on error, so two taps cannot interleave inside one change | **Fine as is** |
| B8.2 | Webhook handling reads the "already handled" note outside the save, but the payment confirmation itself is repeat-safe inside the save | **Fine as is** |

Still open overall: B1.7, B1.8, B1.10, B2.7, B3.3, B3.4, B4.9, B5.4, B5.5, phone sending `Idempotency-Key`, Paystack test-mode payout run (B4.1).
