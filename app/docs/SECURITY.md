# FoodVerse backend: security rules and checklist

**Principle: the server decides.** The app only asks. Prices, fees, discounts, balances, who may do what, and every state change (paid, accepted, delivered, released, refunded) are worked out and checked on the server from the server's own data. Anything the app sends about money is treated as a claim to be compared with the server's own numbers, never as a fact. A modified app, a script or a hand-made request gets the same answers as the real app, so it cannot gain anything.

## What is enforced (all covered by tests in `server/test/security.test.mjs` and `api.test.mjs`)
* **Money**: amounts must be real numbers within limits and in whole kobo; totals are recomputed from the published menu; a replayed order id is refused; two orders at the same instant cannot spend one balance twice (writes are serialised and guarded by a version number); a payment counts only after the provider itself says it succeeded for at least the right amount; each payment is credited once however many times it is confirmed; fake references credit nothing; webhooks need a valid signature and are remembered only after they succeed.
* **Fake payments** exist only if you type `FV_ALLOW_MOCK_PAYMENTS=1`. Without a Paystack key and without that, the server will not start.
* **Sign-in**: passwords stored with scrypt and a salt; sign-in tokens signed with `FV_SECRET`, 12-hour life, rejected if altered, expired, half-finished (two-step) or issued before a password change; a switched-off account stops at once; the same message is shown whether or not an email exists; guessing is slowed (429); optional two-step sign-in for admins (`FV_REQUIRE_2FA=1`).
* **Roles**: the role comes from the stored account, never from the request; extra fields on sign-up are ignored; admin routes check the admin's permissions on every call.
* **Input**: JSON objects only, size limits per route, `__proto__`/`constructor` keys removed, no file paths or stack traces in errors, no unknown HTTP methods.
* **Abuse**: per-visitor request limit (`FV_RATE_LIMIT`, default 1500 a minute: phones on one mobile network often share an address, so it is not set tighter) counted by the real visitor address behind a proxy (`FV_TRUST_PROXY`), forged address headers do not help; request timeouts against slow-connection attacks.
* **Outgoing requests**: phone-push addresses must be on the real browser push services (Google, Mozilla, Apple, Microsoft), so the server cannot be aimed at internal addresses.
* **Browser**: no cross-site access unless the app's address is set in `FV_CORS`; HSTS, no-sniff, no-framing, no caching of API answers.
* **Data**: database copies are encrypted (AES-256-GCM) before they leave the server; the pull token can fetch encrypted copies only; the audit log is hash-chained.

## Before real customers (not done by code alone)
1. Use a paid always-on server and a paid database plan with point-in-time recovery; keep the three backup places running and **do a restore test** once a month.
2. Live Paystack keys only after Paystack approves the business; set the live webhook address; use a restricted key where Paystack offers it.
3. Set `FV_REQUIRE_2FA=1`; give every admin their own account; no shared passwords.
4. Keep `FV_SECRET`, `FV_BACKUP_KEY`, database address and API keys only in the host's environment settings, never in the code or the repository.
5. Rotate `FV_SECRET` if it ever leaks (everyone signs in again).
6. Get an independent penetration test and a legal review (payments, data protection, food safety) before launch. These tests are written by the developer and cannot replace one.
7. Turn on host and database alerts (downtime, errors, disk) and read Admin → Outside services after each deploy.

## Round 155 hardening
- **Content Security Policy** on the hosted site (`deploy-site/_headers`, rebuilt every build): only this site's own code and the exact inline scripts of that build (by hash) may run. Injected script cannot execute. Also frame-ancestors none, HSTS, same-origin opener.
- **Server address cannot be swapped by a link.** Once `config.js` names a server, `?api=` is ignored.
- **Stricter by default on a real run** (any run without `FV_ALLOW_MOCK_PAYMENTS=1`): staff must use two-step sign-in (`FV_REQUIRE_2FA=0` turns it off on purpose) and passwords must be 10+ characters, not common, not containing the email name (`FV_STRICT_PASSWORDS=0` relaxes). A weak `FV_ADMIN_PASSWORD` is refused with a clear log line.
- **Sign-in**: wrong-email and wrong-password take the same time (no account guessing); after 15 wrong passwords for one account in 15 minutes it waits, whatever address the guesses come from.
- **Payment return address** is forced to your `FV_APP_URL`; a request cannot name another site.
- **Call settings (`/calls/config`)** need a sign-in; a call on an unknown order now answers 404, not an error.
- **Route scanner** `tools/pen_scan.py`: calls every route with no sign-in and with each role, with hostile bodies, and flags errors and open staff routes. Last run: 0 findings over every route and 5 roles.
- Dependabot weekly checks are on (`.github/dependabot.yml`).
