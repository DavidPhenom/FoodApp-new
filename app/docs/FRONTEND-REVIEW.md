# FoodVerse frontend review (12 Dec 2026)

Scope: the whole `app/src` tree (about 25,000 dense lines), the build, the hosting headers, the service worker and the test setup. Findings are measured, not guessed. "Fixed" means changed, built and passed the full regression in this release.

## What is already strong
- Money, logic and permissions are decided on the server; the frontend never decides them.
- Strict CSP with script hash, HSTS, frame-ancestors none, nosniff, referrer policy (`deploy-site/_headers`).
- One global store with a quota guard, cross-tab sync, offline banner, error boundaries on both the app and the admin console.
- Admin console is lazy-loaded; every screen was checked at 320, 360, 390 and 844 px, at XL text, in dark mode and with the keyboard.
- Roughly 180 automated UI and server tests run before every delivery.

## Findings, in order of weight

| # | Finding | Evidence | Status |
|---|---|---|---|
| 1 | The first visit downloaded 20 Google font families | one `<link>` with 20 families in `index.html` and in the artifact head | **Fixed**: only Nunito and Fredoka load first; any other font loads when chosen or when the font list is opened (`core/fontload.js`) |
| 2 | Scratch files shipped inside the package root | 10 `*.tmp.mjs` files, one of 1.2 MB, were in the zip | **Fixed**: removed; the new source check fails the build if any come back |
| 3 | Nothing stopped debugger lines, `console.log`, unreviewed `dangerouslySetInnerHTML` or a leaked `${pl(` placeholder from shipping | the leaked placeholder reached two screens earlier this year | **Fixed**: `scripts/check-src.mjs` runs first in `full-build.sh` |
| 4 | Screen-reader landmark `main` was added by a script after render, so it was missing on the first screen of each role | audit: 5 of 25 views had no main landmark | **Fixed**: now in the markup |
| 5 | Landscape phones (wider than 720 px, under 500 px high) got the desktop frame, with the page scrolling around a 390 px phone | measured at 844 x 390 | **Fixed**: touch devices use the full-screen layout; the tab bar is 48 px with icon and label side by side |
| 6 | Images of user photos had no lazy loading or async decode | 16 `<img>` tags, none with `loading` | **Fixed** on photos, art and delivery pictures |
| 7 | The hosted site was one 3.5 MB page (esbuild IIFE) | `build.mjs` | **Fixed**: the hosted site (`deploy-site/`) is now code-split: a 22 KB entry, each role app and the admin console as separate hashed files cached for a year, and the 480 KB recorded voice clips fetched on idle. First load is about 1.4 MB raw / 460 KB gzipped (was 3.5 MB / about 1 MB gzipped); the admin console (726 KB) and the role apps only download when used. The single-file page for the preview and tests is unchanged. `t_split_site` loads the split site over HTTP in the regression |
| 8 | About 3,170 inline `style={{}}` objects | grep | **Open**: new objects every render and no design tokens for spacing or radius. Move repeated ones to CSS classes gradually, starting with the 30 most repeated |
| 9 | 120 empty `catch` blocks | grep | **Open, mostly intentional** (storage, audio and camera calls that may be blocked). Add a tiny `swallow(tag)` helper that counts them in dev, so real failures are visible |
| 10 | 109 list items keyed by index | grep `key={i}` | **Open**: fine for static lists; fix the ones that can reorder (orders, cart, requests) |
| 11 | No lint, no type checking, no unit tests for components | `package.json` has no `lint` or `test` | **Open**: add ESLint with the react-hooks plugin and `eslint-plugin-jsx-a11y`; the network in this workspace blocks the package registry, so this could not be installed and checked here. The source check above covers the worst cases meanwhile |
| 12 | Large files that mix data, state and view | `chefkit.jsx` 732 lines, `hire.jsx` 644, `restaurant.jsx` 531 | **Open**: split by screen when each is next edited, not in one risky pass |
| 13 | Tiny text under 12 px remains in chart axes and captions | 46 spots | **Partly fixed**: pills, sidebar labels and search headings raised to 12 px; chart axes and tiny badges left as they are |

## Verification limits
- Real VoiceOver and TalkBack were not run (no device). An automated accessibility-tree audit was run instead over all five roles and every tab: names on controls, alt text, duplicate ids, broken label references, heading order, landmarks, live regions, dialog labels.
- axe-core could not be installed (registry blocked), so the audit is a purpose-built script, not the standard tool.
- Landscape was tested in a touch-emulated browser at 844 x 390, not on a real phone.

---

# Section 2: state, data and security (12 Dec 2026)

Read: `store/core.js`, `store/server.js`, `store/account.js`, `core/config.js`, `core/live.js` and every use of storage, randomness, `innerHTML`, `eval` and `target="_blank"` across `src`.

## Already sound
- Sign-in tokens live in `sessionStorage` (gone when the tab closes), never in `localStorage`.
- Server addresses from the link are ignored in production, and every server address must be https (or localhost) before use.
- No `innerHTML`, `document.write`, `eval` or `new Function` anywhere; `dangerouslySetInnerHTML` is not used at all, and the source check blocks any new use without a written reason.
- All external links use `rel="noreferrer"` (which also blocks `window.opener`).
- Saving is debounced, falls back from IndexedDB to localStorage, tidies on a full quota, and flushes on `pagehide`.

| # | Finding | Status |
|---|---|---|
| S1 | Device id, temporary fleet passwords and kitchen device tokens used `Math.random`, which is predictable | **Fixed**: new `store/rand.js` uses `crypto.getRandomValues`; the three call sites use it |
| S2 | `useStore()` hands every component the whole state, so 195 components re-render on any change anywhere | **Started**: new `useSel(pick)` re-renders only when the picked slice changes; `NetBanner` uses it. **Open**: move the always-mounted watchers and the list screens over, one file at a time |
| S3 | A server sign-in also saves `sha256('fv:' + password)`, unsalted, in the phone's saved data so local screens keep working | **Fixed**: in a production build the phone saves a random placeholder, never a password-derived value (testing builds keep the old behaviour so local screens work) |
| S4 | `learnServers()` accepts any https address the server lists as a failover server, and sign-in tokens may then be sent there | **Fixed**: only https/localhost addresses on the same domain as the configured server are kept |
| S5 | A debug detector writes `FV-MONEY-LOCAL` lines and a global array whenever money changes on the phone while a server is live | **Fixed**: the detector is off whenever `production: true` |

## Sections not yet reviewed
None. All eight sections and the per-role pass are done; open items are listed in each table.

---

# Section 3: forms and validation (12 Dec 2026)

Read: the shared `Field`, `TextInput` and `PasswordInput` in `core/ui.jsx`, the sign-up and sign-in screens, and counts across all 282 inputs.

| # | Finding | Status |
|---|---|---|
| F1 | A field in error was shown only by a red border and a line of text: no `aria-invalid`, no link from the input to its message (0 uses of `aria-invalid` or `aria-describedby` in the whole app) | **Fixed** in the shared components: an input in error is marked invalid and points at its error text |
| F2 | Only 24 of 375 `Field` labels were tied to their input with `htmlFor`, so most labels did not name their field for assistive tech or give a bigger tap target | **Fixed**: `Field` now generates an id and the input inside picks it up (an explicit `id` still wins). New test `t_forms_a11y` checks label links, duplicate ids, and error wiring on the real sign-up form |
| F3 | 84 of 282 inputs have neither `type` nor `inputMode`, so phones show the wrong keyboard | **Partly fixed**: phone, email and plate fields now ask for the right keyboard; the rest are real text fields |
| F4 | Only 11 `<form>` elements for 282 inputs, so Enter-to-submit and password-manager save/fill work on few screens | **Open**: wrap sign-in, sign-up, reset and checkout in real forms with `onSubmit` |
| F5 | Number parsing is rewritten ad hoc (`const num` appears in four files with different rules) | **Open**: one shared `parseMoney` / `parseQty` that handles commas and spaces, used everywhere |
| F6 | Double-tap protection on money actions relies on each screen's own `busy` flag (98 uses) | **Open**: audit pay, place order, wallet top-up and payout buttons for one shared guard |

---

# Section 4: navigation and deep links (12 Dec 2026)

Read: `core/nav.jsx` (the screen stack), `core/ui.jsx` (`Sheet`, `Page`, back buttons), `core/access.jsx` (screen announcements), `public/sw.js` (notification taps), and every use of `history`, `popstate` and `location`.

| # | Finding | Status |
|---|---|---|
| N1 | **The phone's Back did not go back.** The app keeps its own screen stack and never told the browser history about it, so the Android Back button, the iPhone swipe-back and the browser Back button left the app (or closed the installed app) from any screen, and left an open sheet's screen behind | **Fixed**: new `core/backstack.js`. Every pushed screen and every sheet is a history layer; Back closes the top layer. Using the on-screen back button leaves a spare history entry, which is skipped silently on the way back. If the browser refuses history changes (a sandboxed frame), the old behaviour remains. New test `t_backbutton` checks: pushed screen, own back button then browser Back, a sheet over a pushed screen |
| N2 | A reload or an app restart always returns to the first screen of the role | **Open**: remember the current screen and its parameters in `sessionStorage`, restore only when the screen still exists and the person is signed in |
| N3 | Tapping a push notification only focuses the app; the link inside the notification is ignored whenever a window is already open | **Open, recommended**: the service worker should post `{screen, params}` to the open window and the app should call `nav.go`, with the order id in the payload the server already sends |
| N4 | After a screen change, the cursor moves to the new heading and the page title updates only in screen-reader mode or after a 120 ms timer | **Fine as is** (the title always updates; focus moves only when it should) |
| N5 | There is no way to open the admin console or the app at a specific screen from a link | **Open, low**: only `/admin` is routed; acceptable for a phone-first app until N2 and N3 exist |

---

# Section 5: PWA and offline (12 Dec 2026)

Read: `public/sw.js`, `public/manifest.webmanifest`, `core/pwa.js`, `core/pwaui.jsx`, `core/netbanner.jsx`, the server's push senders.

| # | Finding | Status |
|---|---|---|
| P1 | The manifest locked the installed app to portrait, which blocks landscape use (and fails the WCAG orientation rule) | **Fixed**: lock removed |
| P2 | With the split build, the service worker saved only the page, not the script and style files, so the first offline start after installing could show an empty page until each file had been fetched once | **Fixed**: the build lists the first-screen files in the service worker (8 scripts and the stylesheet, about 1.4 MB). Role apps and the admin console are saved the first time they are used. `t_split_site` checks every listed file exists |
| P3 | `controllerchange` reloaded the page even on the very first install, interrupting a new visitor a second after the app opened | **Fixed**: the reload only happens when a service worker was already running (an update the person approved) |
| P4 | Every push notification uses `requireInteraction`, so each one stays on screen until dismissed | **Fixed**: only offers, recalls and slot alerts stay on screen until dismissed; the rest time out (decided from the notification tag) |
| P5 | All server pushes carry `url: '/'`, so tapping one never opens the order, booking or offer it is about (see N3) | **Open, recommended**: send `{screen, params}` with each push and have the app open it |
| P6 | Nothing is queued while offline: a button pressed with no signal fails with a message and must be pressed again | **Open, recommended** for courier status updates only (safe to repeat); money actions must stay online-only |
| P7 | Updates already wait for the person to tap Reload; the update check runs every 30 minutes and on return to the app | **Fine as is** |

---

# Section 6: styling system (12 Dec 2026)

Measured over `styles/app.css` (68 KB source, 63 KB built) and every inline style in `apps` and `core`.

| # | Finding | Status |
|---|---|---|
| C1 | The installed app reloaded itself when the page was pulled down at the top (Android Chrome pull-to-refresh), losing the screen and any typed text | **Fixed**: `overscroll-behavior` set on the page and on scrolling panes |
| C2 | Tapping a button flashed a grey box on phones, and a quick double tap could zoom or delay the tap | **Fixed**: tap highlight off, `touch-action: manipulation` on buttons, tab bar, chips |
| C3 | Text on the tab bar and buttons could be selected or show the long-press menu | **Fixed**: `user-select: none` on controls only (text in cards stays selectable) |
| C4 | No support for Windows high-contrast / forced colours: borders and focus rings could vanish | **Fixed**: forced-colours rules keep edges, selected state and focus visible |
| C5 | No support for "Increase contrast" | **Fixed**: muted and faint text become full contrast, thin lines become solid |
| C6 | The "ask for text" dialog (used for reasons and notes) had no Back-button support and did not return the cursor to the button that opened it | **Fixed** (it now uses the same layer system as sheets) |
| C7 | Spacing, corner and type sizes are not on a scale: 8 corner radii (2 to 16) and 10 font sizes (11 to 30) appear as raw numbers across about 3,170 inline styles | **Open, deliberately**: moving to `--r-*` / `--fs-*` / `--sp-*` tokens changes how screens look and needs a visual sign-off on each; best done with item 8 of section 1 |
| C8 | z-index values are scattered (22 different values, with 300, 9999 and 99999 as outliers) | **Open, low**: write down the stack (page 1, sheet 50, toast 60, dialogs 99999) in the CSS header and move the numbers into named variables when touched |
| C9 | 191 colour codes sit in JSX; checked: most are fallbacks inside `var(--x, #hex)` and are fine, a few (greys in charts) are fixed | **Open, low** |
| C10 | `!important` appears 9 times, `prefers-reduced-motion` is handled (two rules), dark mode goes through variables, safe-area insets are used | **Fine as is** |
| C11 | No print styles | **Not needed now**: the app never calls print |

---

# Section 7: text, language, dates and money (12 Dec 2026)

Read: `core/i18n.js`, `core/format.js`, `data/money.js`, and every place that formats a date, time or naira amount.

| # | Finding | Status |
|---|---|---|
| L1 | Language choice swapped only 9 exact words (tab names), so choosing Pidgin changed almost nothing | **Fixed for Pidgin**: 52 more labels from the customer app (home, hiring, cart, orders, profile, settings, help). Mined from the live screens, not guessed. Allergy, safety, health and account-deletion wording is deliberately left in English so it can never be misread |
| L2 | The screen language was never declared, so a screen reader read Pidgin, Hausa, Yoruba or Igbo text with the English voice rules | **Fixed**: the phone carries a `lang` attribute for the chosen language |
| L3 | A label with no translation could come back empty for the three draft languages | **Fixed**: any missing entry falls back to the English text |
| L4 | Hausa, Yoruba and Igbo have only the 9 draft words | **Open, needs a person**: a native speaker should check and extend them before they are shown as finished; they are still marked draft in the list |
| L5 | Seven dates and times in the chef and admin screens used the phone's own locale, so a US phone would show month/day/year | **Fixed**: they use the Nigerian format |
| L6 | Money is formatted in one place (`fmtM`), with the same rule everywhere | **Fine as is** (three short-form helpers for charts, `short` in chef and meal plan, follow the same rule) |
| L7 | Only visible text is translated: button labels read by screen readers (`aria-label`), placeholders and images' alt text stay English | **Open**: needs the labels moved into the same dictionary |
| L8 | Times use the phone's own time zone, so a customer travelling abroad sees Lagos orders in local time | **Open, by design for now**: decide whether the app should always show Lagos time |

---

# Section 8: error handling and reporting (12 Dec 2026)

Read: the two error boundaries (`main.jsx`, `apps/admin/ui.jsx`), the global handlers, the server's error replies, and what happens to a crash after it is caught.

| # | Finding | Status |
|---|---|---|
| E1 | A crashed screen showed "Something went wrong" with a way back, but nobody was told: the only record was the phone's own console | **Fixed**: crashes, script errors and unhandled promise failures are sent to the server (`POST /client-error`). Message and top of the stack only; emails and numbers of 6 or more digits are removed; at most 5 per visit, the same problem once; sent with `sendBeacon` so closing the page does not lose it |
| E2 | The server would accept a flood of such reports | **Fixed**: 20 per address per hour, newest 200 kept, all fields length-limited; reading them is admin-only. Tests: `crash reports` in the server suite, and `t_crashreport` for the phone side |
| E3 | Admins had nowhere to see them | **Fixed**: a "Phone crashes" card at the bottom of the Exception centre when the console is linked to the server |
| E4 | Reports are kept in the server's memory, so a restart clears them | **Open, by design for the testing stage**: move to the database when a paid host is used |
| E5 | Network and server failures are already handled one way (banner, "waking the server", retry text) and every error shown to people is a plain sentence | **Fine as is** |
| E6 | The error boundary wraps each screen, so one broken screen never takes down the tab bar | **Fine as is** |

# Section 9: per-role screen code (12 Dec 2026)

Read by measurement across the five role apps and admin (about 150 screens): repeated code, largest components, listener leaks, duplicated helpers.

| # | Finding | Status |
|---|---|---|
| R1 | Four admin files each carried their own copy of the naira formatter (`partners`, `server`, `recon`, `assistant`) | **Fixed**: one `nairaExact` in `core/format.js`, imported by all four |
| R2 | Event listeners: only one per-session listener exists (admin idle timer) and it is cleaned up; the rest are added once at load | **Fine as is** |
| R3 | Repeated long expressions (4 spots, 3 to 4 times each) such as the chef Active/Past tabs and sign-out confirm | **Open, low**: harmless; extract when those files are next changed |
| R4 | Large components: `admin/server.jsx` 25 KB, `hire.jsx` 24 KB, `auth.jsx` Partner 16 KB, `courier.jsx` 16 KB, `customer2.jsx` 16 KB | **Open**: split into smaller parts when each is next changed; no defects found |
| R5 | Heavy list screens still use `useStore` (whole state) | **Open**: move to `useSel` screen by screen (see S2) |
