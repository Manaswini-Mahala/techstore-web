# Phase 5 isolated localhost proof

From `techstore-web` in PowerShell:

```powershell
.\node_modules\.bin\playwright.cmd test --config playwright.localhost.config.ts
npm.cmd run test:localhost
.\node_modules\.bin\eslint.cmd scripts\isolated-backend.mjs tests\localhost\compatibility.spec.mjs playwright.localhost.config.ts --max-warnings 0
```

The five compatibility cases establish **Chromium domain-service compatibility**.
Three application cases additionally establish positive integration through the
actual App/React Router/createRuntime with existing transports/controllers/Pub/Sub.
Tests navigate an inert real Vite JavaScript document at
`http://localhost:4191`, replace its content with a blank document, and import the
existing authentication/commerce services. Compatibility cases never import the
app runtime; application cases use the test-only `mount-app.ts` injection boundary
with explicit approved localhost configuration and synthetic catalogue/rates.
The original API-off Vite listener is neither restarted nor reconfigured.
A fulfilled synthetic navigation incorrectly has public address-space ownership
in current Chromium; the real navigation preserves native Local Network Access
checks without disabling permissions, CORS or cookie security.

An existing 4191 listener is reused only after its process command line is
verified against this checkout's Vite executable. Its configuration is not
changed. Otherwise Playwright starts an owned default/API-off Vite server.
There is no Storybook, preview, hosted traffic or payment execution.
Backend 3003 must be free on both IPv4 and IPv6; existing processes are never
stopped. Each test gets a fresh backend and database, preserving rate limits and
allowing individual selectors/reruns.

The harness archives only explicit pinned `src`/`package.json` and
`scripts`/`package.json` trees, with Git newline conversion disabled. It verifies
every extracted file against its Git blob ID before loading anything. Reproducible
archive SHA-256 values:

| Snapshot | Commit | Archive SHA-256 |
| --- | --- | --- |
| Backend (87 blobs) | `6ed4836a476140473c19622fe065da50dd8f29cd` | `52ff3f962d4cd036a7ad7473bf6cdf69939983ad0969fcbd94d67aacd9bcc5a3` |
| Frontend shared modules (153 blobs) | `7d28ce0da1da3f8dc92ff6d4891d452414bc510f` | `97c92447a03dbf4218c280110b5403bec1372dadb5132772ba0818b1e99ce629` |

A generated `scripts/package.json` supplies only a Node ESM boundary, without
changing archived source bytes. A junction reuses installed backend dependencies;
no dependency folders are copied or written. All runtime configuration is literal
and synthetic, including the explicit `customers-synthetic-demo.sqlite` filename,
INR rate authority, TECH10 coupon and both source catalogues. No original
environment, secrets, databases or default/private-home runtime are opened.
The injected payment provider rejects every call and injected outbound fetch
rejects every URL. Account-cart payment enforcement remains on.

Proof includes native Secure/HttpOnly/SameSite=None/Partitioned cookies,
registration/login/session/rotation/logout, private single-use reset, missing and
replayed CSRF, browser-generated opaque-origin preflight rejection, Cart and
Wishlist revisions/CRUD, live foreign-owner and cross-source rejection, and
legacy payment admission rejection. CORS-hidden 403/404 statuses are checked using
Chromium network metadata, without reading/logging cookies, headers or bodies.
The private reset delivery is consumed only in process; no inbox route,
capability, frontend environment variable, trace, screenshot or video exposes it.

Temporary archives, the dependency junction and SQLite files live under one exact
`tests\localhost\.isolated-*` directory per test and are removed after shutdown.
Browser reports live under `tests\localhost\.results` and contain no traces.

Application cases cover both-source register/login/logout, Cart quantity/save/
restore, validated coupons/exact totals, protected Wishlist, responsive containment
and a lost committed response recovered by GET with exactly one mutation dispatch.
Reset delivery is consumed privately through the actual React reset form, with
scrubbing/retirement and new-password login. Optional `PHASE5_VISUAL_DIR` writes
only synthetic Cart/Wishlist images and fixture snapshots outside the repository;
reset/credential screens are never captured. Trace/video/failure screenshots stay off.

The controlled document cold-imports authentication and commerce services
directly. A configuration initialization cycle exposed during development was
repaired in application-owned source; no preloading workaround remains here.
This does not establish Firefox/Safari, hosted cookie compatibility, real email
delivery or actual customer data. Phase 5 manual visual acceptance was separately
approved on 2026-12-25; repetitive full regression remains deferred to final
migration closure. Do not stop the existing manual backend merely to run this suite.
