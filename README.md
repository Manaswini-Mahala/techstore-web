# TechStore Web

Independent React / TypeScript / Vite storefront with product discovery,
comparison and a complete Product Detail Page, including variants, tabs,
device-local reviews, related products and centrally managed demonstration
enrichment, authentication, Cart/Saved for Later and a protected Wishlist.
Customer APIs default off; hosted operations and real payments remain disabled.
Phase 6 adds localhost-only checkout and simulated payments, manually accepted
with all subsequent refinements on 2026-12-26. Phase 7 verification, local commit
and normal push of `feature/phase-7-account` are approved on 2026-12-27.
Merging into main, deployment and hosted API activation are not authorized.
No EDS or DA.live resources are required.

## Phase 7: Account, Orders and Returns

`feature/phase-7-account` starts at accepted Phase 6 commit `0814b36`.
My Account restores the responsive EDS sidebar, Profile, Saved Addresses,
Order History/Details and Returns layouts with shared purple controls, skeletons,
toasts and touched-field validation. Profile email is immutable; saved mobile
does not prove ownership. Existing password reset and COD mobile verification
remain separate controller-owned workflows.

Checkout can select saved addresses without updating the address book. A default
fills only an empty eligible draft; restored/user-entered drafts are preserved.
Explicit replacements require confirmation. Order Confirmation now enables
View Order Details. Historical names, products, payment details, prices and
totals remain owned backend snapshots; Buy Again is deliberately excluded.

Returns reuse the existing eligibility, partial-unit reservation, five-step
request, preview, status and refund contracts. Delivery eligibility requires
actual recorded delivery within the backend's 30-day window. Estimated, approved
and simulated-completed refunds are distinct; shipping is not refunded and no
real money moves. Unknown submission outcomes require explicit GET-only recovery,
never automatic POST replay. Authentication, ownership, CSRF and idempotency
remain backend/controller owned.

Run `npm run dev:phase7` for focused localhost desktop/mobile acceptance, or
`node scripts/manual-acceptance.mjs --phase7 --verify-only` for automatic shutdown.
Wait for `MANUAL_ACCEPTANCE_READY`. This profile avoids the old full-commerce
regression and pauses between bounded phases to retain unchanged rate limits.
The launcher's private terminal accepts `deliver <orderId>`,
`return-advance <returnId>` and `return-reject <returnId>` for operator-only
simulations; no customer HTTP simulation endpoint exists.
Accounts/password and server lifetime match the manual launcher described below.

The standalone ProductCard audit uses existing isolated full/grid/list/summary,
long-name and interactive stories plus Related Products and Wishlist at 375/1280px.
Run `node scripts/local-checkout/productcard-audit.mjs` after building Storybook.
It serves built fixtures through a private browser interception without another
server or external services. Cards own styling/tokens and independent row fallback;
Listing owns collection alignment only. No duplicate card renderer or new
abstraction is needed.

Local commit and normal feature-branch push are authorized. Do not merge into
main, force-push, deploy, activate hosted APIs, perform real payments/refunds,
change original repositories or initiate Phase 8.

## Phase 6: checkout and isolated test payments

The React checkout uses owned contact/address schemas, shared FormFields,
CheckoutProgress, OrderSummary/coupons and the existing authoritative state.
The framework-independent checkout controller coordinates section readiness,
draft persistence, source-aware navigation, price refresh, payment preparation,
idempotent dispatch and explicit GET-only recovery. Components do not own finance
rules or mirror business stores.

Checkout owns editable customer/address/billing forms and delivery options.
Payment contains only payment selection/fields, a compact read-only delivery/contact
summary with Edit, and the shared Order Summary. Back returns to Checkout without
losing the source or Buy Now product/quantity intent; Checkout returns to the cart
or selected product as appropriate. Required-field markers and responsive field
arrangement come from existing schemas. Compact progress, shipping/payment icons
and selected states reuse shared components and Gate 4H purple design tokens.

Payment uses equal-sized Card, UPI and Cash on Delivery choices, an outlined
Edit button and one full-width action displaying the authoritative payable amount.
The test-only Payment simulation panel starts collapsed with Success selected;
the test disclosure remains visible separately. Shared progress spans the available
width on Cart, Checkout and Payment.

All forms follow the permanent touched-field standard: errors appear on blur,
update immediately for touched fields, and all applicable errors appear with
first-invalid focus on submission. Payment-method changes clear irrelevant
validation state. Existing schemas and server validation remain authoritative;
future Account forms must use the same shared lifecycle.

Order Confirmation follows the pinned EDS four-stage progress, centered green
success/confetti, horizontal reference card and responsive 3:2 details/delivery
layout. Recorded thumbnails, unit prices, line totals and historical totals come
only from the confirmed snapshot. No delivery estimate is invented; unavailable
estimates are explicit. Phase 7 enables source-preserving View Order Details.
Copy uses shared Toast feedback; real reconciliation warnings remain contextual.

Confirmed account-cart orders automatically refresh the server cart, including
reloads after their recovery journal has been acknowledged. Duplicate confirmation
loads are coalesced. Buy Now never clears matching or unrelated cart items.
There is no normal synchronization panel or retry button: genuine refresh failures
show only a compact notification, and reloading performs GET-only recovery.

Regular checkout purchases the complete authenticated account cart. Independent
Buy Now carries a validated product/quantity intent in source-aware checkout and
payment URLs. Its separately owned localhost backend contract never rewrites or
clears the cart, including matching products. Both flows retain server-authoritative
stock, pricing, shipping, tax and discounts. Local products without numeric stock
remain ineligible; no inventory is invented.

Run `npm run dev:manual` for full-catalogue acceptance, or
`node scripts/manual-acceptance.mjs --verify-only` for the same bounded browser
journeys with automatic shutdown. Wait for `MANUAL_ACCEPTANCE_READY`.
Payment simulation is
explicitly enabled by that test launcher only; the default isolated backend still
rejects payment-provider calls. Card inputs accept only the documented fictional
values and are never transported or stored. UPI uses a non-payable demo.
COD requires a synthetic profile mobile and private test OTP verification, never
real SMS. The launcher's private terminal operator handles provider outcomes and
COD verification without displaying OTPs; no HTTP OTP endpoint is exposed.
Automated acceptance uses the in-process private harness channel.
Pending or uncertain operations retain recovery references and disable
new submissions; contextual **Check payment status** performs reads only.
Normal payment actions contain no Cancel or status-check buttons.
Confirmed orders come from owned backend
snapshots, not URL claims or optimistic UI.

Address dropdowns use same-origin validated CountriesNow coverage for India and
the United States: 87 states with explicit city results. The committed bundle
records provenance and preparation time. `npm run prepare:geography` refreshes it
using public geography reads and validates every supported state; provider failures
fail explicitly without sample fallback. Storefront/backend acceptance makes no
geography-provider calls. No new CSP origin or runtime dependency is required.

This phase is not a hosted release. Production API activation remains rejected,
and neither original repository is modified. Final full migration regression is
deferred; focused validation and manual visual/functional acceptance govern this
checkpoint.

## Run and validate

Use Node 24.15 or a newer Node 24 release and `npm ci`. On restricted Windows
PowerShell use `npm.cmd` instead of `npm`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | App at http://localhost:4191, strict port |
| `npm run dev:manual` | Full-catalogue localhost customer/commerce acceptance; synthetic accounts only |
| `npm run dev:phase7` | Focused Account/Orders/Returns localhost acceptance; leaves both servers running |
| `npm run storybook` | Isolated stories at http://127.0.0.1:6006, strict port |
| `npm run lint` | ESLint for owned code |
| `npm run typecheck` | TS, declarations and integration-test consumers |
| `npm test` | Provenance, native domain regressions and Vitest |
| `npm run build` | Typecheck and production app build |
| `npm run build-storybook` | Static isolated Storybook build |
| `npx playwright install chromium` | Install Chromium if unavailable |
| `npm run test:e2e` | App, production preview and Storybook browser smoke |
| `npm run test:localhost` | Archived synthetic backend, native-cookie services and actual React UI at exact localhost origins |
| `npm run validate` | Complete validation gate |

Build before `test:e2e`, which also checks production on localhost:4173. Tests
refuse occupied ports by default. To preserve already-running servers, first
verify that their processes belong to this checkout and customer APIs are off;
then explicitly set `$env:PLAYWRIGHT_REUSE_SERVER = '1'` for that validation run.
Playwright leaves reused servers running. Remove the flag afterward with
`Remove-Item Env:\PLAYWRIGHT_REUSE_SERVER`.

Unit tests forbid fetch/XHR. Browser tests fulfill the public DummyJSON and
Frankfurter providers with synthetic responses and reject every other nonlocal
request, including local customer APIs. The separate `test:localhost` suite
explicitly permits only the approved synthetic backend. It refuses occupied
backend ports, verifies frontend ownership, disables secret-bearing attachments
and removes its temporary archives/database after shutdown. Storybook cannot
initialize runtime providers and has its own same-origin connection policy.

Production hosting must serve `index.html` for SPA routes while preserving real
static-file errors. Development permits Vite's inline refresh preamble; production
scripts remain same-origin. The public static deployment is recorded below;
hosted customer APIs remain disabled.
App and Storybook builds currently emit non-blocking large-chunk warnings.

### Full-catalogue manual acceptance

From this checkout, run `npm run dev:manual` (`npm.cmd` in Windows PowerShell).
Ports 4191 and 3003 must be free; the launcher never stops existing processes.
It enables customer APIs only for localhost:4191 -> localhost:3003 in its own
process, starts the archived pinned backend with a temporary synthetic-account
database, and serves the real React application. Neither original repository
is modified. Stop with Ctrl+C to close both servers and remove the temporary
database. Accounts and commerce data belong to that launcher lifetime.

Preparation reads the complete owned Local catalogue (currently eight products),
the owned missing-only enrichment and coupon definitions, and the complete public
DummyJSON catalogue (`limit=0&skip=0`). Existing normalizers validate catalogue
completeness, identities and fields. Existing Frankfurter/rate-cache loaders
validate the exchange rates. Both frontend and backend receive identical frozen
catalogue/rate/coupon snapshots; counts and SHA-256 hashes are printed at readiness.
The backend never trusts catalogue data supplied by a customer browser.
The frontend's coupon URL serves the same frozen definitions, including caps,
minimum subtotals and expiry; editing files during acceptance does not change them.

Public catalogue/FX reads occur during preparation only. Backend outbound fetch
and payment providers remain blocked; the browser uses localhost data and the
existing exact DummyJSON image CDN allowance. Rates retain their original expiry:
restart the launcher to refresh snapshots, rather than extending stale quotes.
Missing/invalid preparation data fails startup; there is no synthetic fallback.
Local products have no numeric stock, so existing `STOCK_UNVERIFIED` behaviour
is preserved without invented inventory. Unsupported SKU purchasing and
checkout/payment submission remain disabled.

ProductCard, PDP and Related Products use the same existing commerce controllers,
eligibility/stock selectors and scoped pending/confirmed/error presentation.
Header Cart counts total units; Wishlist counts confirmed saved products.
Guest Cart changes persist locally and merge through the existing controller
after confirmed login. Guest Wishlist actions require login. Overlapping runtime
initialization joins the pending commerce activation rather than competing for
its own guest writer lock. A genuine competing guest tab still blocks mutations:
close that tab and use **Retry commerce access**. Recovery of uncertain account
operations remains explicit and GET-only, never an automatic mutation replay.

Wait for `MANUAL_ACCEPTANCE_READY`: startup verifies native-cookie registration,
login, Cart/Wishlist mutations and reload synchronization for both sources.
Use `manual.shopper@example.test` at
http://localhost:4191/login?source=local or `manual.other@example.test` at
http://localhost:4191/login?source=dummyjson; both use the synthetic password
`TechStoreDemo2026!`. Refresh old tabs after switching from an API-off or synthetic
fixture server. Automated tests/Storybook retain their deterministic synthetic
fixtures; `startIsolatedBackend()` without explicit inputs is unchanged.

Backend authentication and commerce rate limits remain active. Repeated rapid
acceptance requests can return HTTP 429: honor `Retry-After` and reuse the seeded
accounts instead of relaxing security policies.

### Commerce visual refinement

Shared Buttons keep centered labels and stable pending/confirmed dimensions;
confirmed Add to Cart turns green briefly before returning to purple. ProductCard
hearts use transparent 44px targets and retain purple outline/filled states.
Cart uses a controlled QuantityStepper: no optimistic quantity, with minimum,
stock/capacity and pending guards supplied by existing selectors/controllers.
CheckoutProgress is presentation-only; completed steps must be supplied explicitly
from confirmed state, and unavailable Checkout/Payment stages are not links.

The shared toast provider reports confirmed commerce and coupon operations,
failures and uncertain outcomes without another commerce store. Notifications
stack, suppress active duplicates, retire with their owner/source, and dismiss
after 5 seconds (success) or 10 seconds (error/warning). Hover or keyboard focus
pauses dismissal; each notification has an accessible close button. Inline
operation/coupon announcements are suppressed when the provider is present.
Toast, QuantityStepper and CheckoutProgress have isolated synthetic Storybook
coverage. Manual visual acceptance was approved on 2026-12-25.
Focused component/commerce tests, lint, TypeScript and the production build pass.
Short real-backend journeys cover both full catalogues at 375/1280px with reduced
motion, confirming quantity reconciliation, notifications and coupon behaviour
without changing existing account items. Full regression remains reserved for
final migration closure.

Deployment settings and publication guardrails are documented in
[Cloudflare Pages deployment](docs/DEPLOYMENT.md), including exact build settings,
directory-scoped asset errors and publication checks. Static builds reject customer
API activation in every Vite mode; the local development opt-in is unchanged.
Font, icon and runtime dependency notices ship at `/THIRD-PARTY-NOTICES.txt`.
The initial deployment smoke test and Gate 5A assessment were read-only.
The separately approved responsive publication is recorded below.

## Cloudflare Pages deployment

The user confirmed the initial successful deployment at
**https://techstore-web.pages.dev/** on **2026-12-24**. The local deployment
preparation baseline is `8d891206c980736578daaa7e5761bf94511c5a9b`.
The initial hosted smoke confirmed that the index matched the prepared production build byte-for-byte; the
Cloudflare deployment ID and deployed Git SHA were not independently queried.

Read-only live Chromium smoke tests passed for Local and DummyJSON at 375px and
1280px: four journeys covering 16 page checkpoints plus back/forward navigation.
Listing-to-PDP links, direct PDP entry, refresh, consistent INR prices, live
currency responses, decoded product images and local fonts passed. Cart,
Wishlist and Buy Now remained disabled. There were no page errors, CSP
violations, WebSockets or customer API requests. Three missing-asset requests
returned real Cloudflare 404s; third-party notices returned 200.

At that deployment milestone Phase 5 was paused. An archived, isolated backend
passed 65 existing synthetic auth/reset/commerce contract tests with temporary
SQLite, loopback-only traffic and no hosted customer access. These HTTP tests do
not establish browser cookie compatibility. See the [Gate 5A findings and approval
decisions](docs/MIGRATION.md#gate-5a-assessment-and-approval-decisions).
The subsequent approved Phase 5 implementation and current results follow.

## Phase 5 implementation

Phase 5 and its four recorded integration decisions were approved on 2026-12-24.
Work is on `feature/phase-5-commerce`, based on local main `65ebc9d`; local main
matches the cached remote reference, but a denied fetch means remote freshness
was not independently verified. No push or deployment is authorized.

Authentication now has controlled Sign In, Registration, Forgot Password and
Reset Password views with shared fields and pinned validation. Existing controllers
own session confirmation, uncertainty and reset operations. Shared source-aware
links preserve catalogue context through account/authentication navigation and
refresh. Customer-API-off mode remains explicit and disabled.

The runtime, not a Strict Mode component initializer, captures the scrubbed reset
capability in memory and retires it on departure, pagehide or disposal. Storybook
uses controlled synthetic states only. Internal authentication links use Router
navigation, preserving the document runtime and retiring route-local drafts.

Cart supports selector-derived quantities, reservations, remove/save/restore,
guest price acknowledgment, freshness and explicit persistence/recovery controls.
Order Summary and non-navigable progress are separate; existing coupon validation,
totals and preference persistence remain domain owned. Wishlist reuses ProductCard,
the pinned search/sort/share selectors/helpers and controller mutations. Owner
retirement clears private rows and local interaction ownership.

| Phase 5 migration baseline validation | Result |
| --- | --- |
| Native domain / React-integration | 780 / 165 passed |
| Complete serial API-off browser / isolated localhost browser | 168 / 8 passed |
| ESLint / TypeScript / production / Storybook builds | Passed; 174 isolated stories |
| Provenance | 273 snapshots: 137 unchanged, 136 adapted |
| External visual review evidence | 143 images: 64 matched pairs and 15 controlled edge-state images |

Before the visual refinement, the commerce-action follow-up passed 784 native and 168 React tests, including
44 focused presentation/integration and 19 lifecycle/coordination cases.
Native Chromium journeys verify both complete catalogues, guest persistence,
exclusive-writer retry, one confirmed account merge, all three product-action
surfaces, Wishlist removal and Header synchronization. They use the running
full-catalogue frontend and a disposable archived backend with identical snapshots
and unchanged security limits, covering 375/1280px and reduced motion.
ESLint, TypeScript, production and Storybook builds pass; Storybook now has
180 isolated stories in that follow-up build; the visual refinement adds the
isolated stories described above.

The localhost suite mounts the actual App with approved injected synthetic inputs
and real existing transports; it does not change the reused API-off Vite server.
Both sources cover native-cookie authentication, Cart/Wishlist synchronization,
coupons, logout and deliberate GET-only uncertain-operation recovery. Private reset
delivery is tested without exposing/persisting its capability.

**Phase 5 visually accepted on 2026-12-25; local review and commit approved.**
Repetitive full regression is deferred to final migration closure. Phase 5 is
not published, and final migration closure has not been claimed.
Evidence is Chromium/synthetic only, not hosted/cross-browser/real-email validation.
Existing large-chunk warnings remain: JS 678.58 kB / 205.81 kB gzip, CSS
78.23 kB / 13.26 kB gzip. See [the migration tracker](docs/MIGRATION.md).
Hosted customer operations, Buy Now, unsupported SKU commerce, checkout/payment
submission and Phase 6 remain disabled or out of scope. No push or deployment is authorized.

## Gate 4H: TechStore visual and interaction foundation

Gates 4H-B through 4H-E are **complete, manually accepted and live** as of
**2026-12-24**. The approved release, including the pending content improvements,
was committed as [`0bd689c`](https://github.com/Manaswini-Mahala/techstore-web/commit/0bd689cee5d5d798c85a0341f1f9a3b69d8fbb9e)
and pushed to `main`. Cloudflare's GitHub check confirms that commit deployed
successfully; the production JavaScript/CSS match the validated build exactly.
The approved TechStore
design language intentionally evolves beyond strict EDS visual parity while
retaining the purple brand and all existing domain/accessibility contracts.
This publication approval does not authorize Phase 5 or customer APIs.

- Shared visual/motion tokens and Sass mixins standardize restrained hover,
  press, reveal and content-handoff feedback without runtime dependencies.
- Existing Button and Dialog own operation states and native overlay lifecycle.
  Shared Tabs/SegmentedControl, Skeleton and StateIcon supply reusable presentation.
- Listing/PDP/related/image loading use layout-matched skeletons with immediate
  ready-content handoff. Grid/List and PDP tabs share the active-indicator pattern.
- Desktop facet popovers overlap their section, retain a stationary header and
  compact search, and use an accessible X. Mobile filters and equal-width actions
  retain their established behavior.
- Review checkmarks follow confirmed browser-only storage, never simulated
  pending or unconfirmed success. Commerce operations remain disabled.

| Final automated validation | Result |
| --- | --- |
| Native / React-integration / serial Playwright | 780 / 141 / 167 passed |
| ESLint / TypeScript / production / Storybook builds | Passed; 129 isolated stories |
| Migration snapshots | 269: 135 unchanged, 134 adapted |
| Responsive screenshots | Both catalogues, all 13 established widths; no horizontal overflow |
| Delayed loading handoff | 12 synthetic cases; CLS 0 to 0.0021, below the 0.1 budget |

The browser run reused the verified checkout-owned, customer-API-disabled dev
server and started its own production-preview/Storybook servers. Evidence is
Chromium-based with synthetic catalogue/FX responses, not cross-browser or
real-customer acceptance. The external review package preserves 56 before and
56 after screenshots, 12 loading captures, and three short interaction videos
with complete scripts. Stories/recordings explicitly distinguish controlled
synthetic operation outcomes from actual browser-only review storage.
The 27-file pre-existing working-tree diff was retained separately from the
Gate 4H-only patch; no original repository or domain/data source was changed.
Production JS is 636.12 kB (193.24 kB gzip), CSS 62.98 kB (10.99 kB gzip).
Existing large-chunk warnings remain unsuppressed.

Read-only hosted Chromium checks passed 52 Listing/PDP responsive states across
both catalogues and all 13 widths, with direct PDP refresh at 375/1280px,
keyboard/reduced-motion interactions, decoded fonts/icons and real static 404s.
No unexpected requests, page errors, CSP violations or WebSockets occurred.
Protected-route diagnostics remain explicit and commerce stays disabled.
See the [release and hosted closure record](docs/MIGRATION.md#release-and-hosted-closure-2026-12-24).

Future phases must inherit the mandatory interaction standards and usage limits
in [AGENTS.md](AGENTS.md) and [ARCHITECTURE.md](docs/ARCHITECTURE.md), rather than
reimplementing independent motion or control systems.

## Gate 4G closure (historical)

Manual visual acceptance was approved on **2026-12-24**. Phase 4 product discovery,
comparison and PDP integration is complete. The approved closure includes the
gallery loaded-image fix, source-aware comparison links, field-scoped comparison
disclosures, EDS visual corrections and the complete SCSS migration.

| Approved implementation validation | Result |
| --- | --- |
| Native domain suite | 780 passed |
| React/integration suite | 125 passed across 20 files |
| Serial Playwright, fresh servers | 154 passed |
| Additional source/viewport journeys | 26 passed |
| ESLint / TypeScript | Passed |
| Production / Storybook builds | Passed; 103 stories |

The full suites ran against the approved implementation before this documentation
closure; documentation-only updates do not imply another full browser run.
All 264 provenance entries and 275 pinned references retain the original 260/263
baseline. Both original repositories remain unchanged at their pins.
Matched synthetic EDS/React captures cover Listing, PDP, Comparison, Filters,
Specifications and the image viewer. All 42 comparable horizontal geometry checks
matched within 0.02 CSS px. This is measured layout evidence, not a claim that
entire pages are pixel-identical.

Remaining limitations: customer APIs, Buy Now, unsupported SKU purchasing and
payment submission stay disabled; commerce/account feature screens are pending.
Automated browser evidence is Chromium-based and uses synthetic provider data.
Owned page copy, required disclosures, factual missing-data messages and approved
arrow controls intentionally differ where applicable. The production JS bundle
is 627.10 kB (190.75 kB gzip), CSS 50.77 kB (9.14 kB gzip); existing large-chunk
warnings remain unsuppressed.

See the [migration tracker and proposed next phase](docs/MIGRATION.md) and
[architecture and mandatory acceptance rules](docs/ARCHITECTURE.md).
The approved TechStore design system, SCSS Modules, accessibility, regression
testing and explicit manual visual acceptance are mandatory for future gates.
Gate 4H supersedes strict EDS visual parity, not migrated behavior or contracts.
Phase 5 was planning-only at that closure; its later implementation approval
does not change publication boundaries. The completed static deployment does not
authorize hosted customer APIs, further push/deployment or payment submission.

## Architecture

### Styling and visual reference

Component styles use Sass CSS Modules (`*.module.scss`); tokens, local fonts and
the base reset remain global SCSS entry points. Sass is build-only and uses
Vite's existing integration in both the application and Storybook. Keep design
tokens as CSS custom properties, and import shared breakpoint/icon mixins with
`@use '../../styles' as ds`. The shared entry point uses `@forward` and emits no
CSS, so consuming it does not duplicate global styles.

The pinned EDS blocks remain migration/provenance and behavioral references;
Gate 4H's approved TechStore language now governs shared visual refinement. Preserve shared
pricing, selectors, immutable snapshots and disabled purchasing when adjusting
presentation. ProductCard owns its own grid/list/summary styling; Listing supplies
only layout tracks. Runtime diagnostics are excluded from storefront routes and
are available as the isolated `Development/RuntimeStatus` Storybook story, which
never starts runtime providers. The CSP permits product images only from self,
data URLs and the exact trusted `https://cdn.dummyjson.com` origin.

The responsive follow-up uses an EDS-referenced `StoreHeader`, with desktop
navigation from 900px and an accessible native-dialog hamburger menu below it.
Below the unchanged 1065px discovery breakpoint, equal-width Sort/Filter icon
actions open the shared sort sheet/existing filter dialog. Comparison stacks
above the fixed safe-area-aware bar; desktop sorting/filtering remains unchanged.
The [follow-up validation record](docs/MIGRATION.md#responsive-presentation-follow-up)
documents 780 native, 137 React and 160 browser passes, plus screenshot evidence.
Manual visual acceptance was approved on 2026-12-24 and the responsive release was
pushed to `main` as `c1904ef3b9eb72f6db1a73d6739ed0c70460daf5`.
Cloudflare serves the matching production build. Read-only hosted smoke passed
four Local/DummyJSON journeys, 26 functional checkpoints and 26 responsive checks.
Menu/sort/filter/comparison, PDP navigation/refresh/new tabs, INR and images passed;
customer APIs and commerce remain disabled. The tracker records build fingerprints,
the expected protected-route diagnostic and verification limitations.
That historical responsive release did not include Phase 5 implementation.

The subsequent storefront-copy follow-up received manual approval with Gate 4H
on 2026-12-24 and is included in the authorized publication.
Desktop/mobile navigation no longer advertises the internal catalogue, but
`/local/` and its source-aware PDP routes remain available for testing. Both
catalogues use consistent customer-facing copy and concise, field-scoped sample
disclosures. Reviews explicitly remain browser-only, unpublished and excluded
from product ratings. See the [copy acceptance record](docs/MIGRATION.md#storefront-copy-follow-up).
Hosted release verification is recorded with Gate 4H in the migration tracker.

```text
src/
  app/{layouts,runtime}/
  components/
  features/{discovery,product,authentication,cart,wishlist,checkout,payments,account,orders,returns}/
  hooks/
  domain/{controllers,services,state,selectors,events,models,forms,checkout,config,constants,utils}/
  data/configuration/
  content/
  styles/
public/{icons,fonts}/
tests/{domain,integration,e2e,localhost}/
.storybook/
```

UI renders immutable snapshots and issues commands. Controllers coordinate
workflows, services own transport/storage, selectors own derived calculations,
and state remains authoritative. JavaScript and declarations coexist with strict
new TypeScript; no state library or full-language migration is introduced.
Reserved feature folders do not imply implemented features.

### Initialization and React

1. The early reset bootstrap captures valid reset fragments in memory and scrubs
   the URL before application initialization. It never persists reset tokens.
2. `main.tsx` validates owned configuration and creates one runtime outside React
   Strict Mode. HMR unmounts React and disposes that runtime.
3. `create-runtime.ts` assembles an owned Event Bus, identity/account stores,
   app-state factory, catalogue, shared pricing, controllers and commerce lifecycle.
   Startup coalesces catalogue/session/commerce initialization.
4. React Router supplies validated current locations and navigation without
   recreating the runtime. Source changes require a document reload.
5. Disposal releases subscriptions, transports, pricing leases, checkout schema
   capabilities and expiry timers. It does not erase persisted owner drafts.

`useAppState`, `useAuthState`, `useCommerceState` and `usePricingState` use the
existing `useSyncExternalStore` bridge. The pricing/access adapters cache
publication snapshots, so legacy expiry checks never mutate state during render.
For example, a future search control can use the actual shared state command:

```tsx
const app = useAppState()
const runtime = useRuntime()
return <input aria-label="Search products" value={app.searchQuery}
  onChange={(event) => runtime.state.applyFilters({ searchQuery: event.target.value })} />
```

Do not mirror domain state in React `useState`; reserve it for temporary UI.
Event Bus notifications remain separate from authoritative snapshots.

## Owned configuration and network policy

`src/app/runtime/configuration.ts` owns and validates catalogue source, currency,
navigation, page copy, contact/address/billing schemas, shipping presentation,
account navigation and feature flags. `src/domain/config/platform.js` owns the
approved local origins. Authoring fixtures in `src/data/configuration` are
schema-validated repository fixtures, **not verified snapshots of current
published content**.

- Both `local` and `dummyjson` catalogues are retained. The source is selected once
  per document, including validated product-query routes.
- Initial display currency is **INR**, pending backend authority confirmation.
  Canonical product values remain USD. Failed INR rates produce unavailable
  pricing and empty display amounts, never a successful USD fallback.
- Default runtime connections are same-origin assets and the public DummyJSON /
  Frankfurter providers. No EDS, DA.live or Railway endpoints are configured.
- Customer API access is disabled by default, yielding explicit unavailable auth
  and blocked commerce rather than inventing an anonymous session.
- Optional synthetic-local development activation is
  `$env:VITE_CUSTOMER_API_ENABLED = 'true'; npm.cmd run dev`, only from
  **http://localhost:4191**, against **http://localhost:3003**.
  `127.0.0.1:4191`, arbitrary origins and hosted APIs are not approved.
  Remove the flag afterward with `Remove-Item Env:\VITE_CUSTOMER_API_ENABLED`.
  This does not start or configure the backend.
- Credentialed HTTP, CSRF, cancellation, ownership/revision guards, idempotency
  and GET-only uncertain-operation recovery retain their original contracts.
  Account-cart payment enforcement stays on; SKU commerce and payment UI stay off.

Existing product ID/source/SKU checks, safe `returnTo`, protected-route restoration
and anonymous redirects are connected. Invalid/missing products fail explicitly;
unverified sessions cannot render protected pending screens. `/`, `/local`,
`/product`, root/local cart-checkout-payment-confirmation and authentication/account
routes exist. Product discovery (`/` and `/local`) and product detail (`/product`)
implement feature UI, as do authentication, Cart and protected Wishlist.

## Reuse provenance

Upstream: `Manaswini-Mahala/EDS-block-product`, commit
**7d28ce0da1da3f8dc92ff6d4891d452414bc510f**.
`reuse-manifest.json` distinguishes unchanged and adapted snapshots with upstream
and destination SHA-256 values and explicit reasons. Unchanged bytes match the
pinned Git blobs, not checkout-dependent CRLF; Phase 2 snapshots were reconciled
to those canonical bytes. `npm run verify:reuse` needs no sibling checkout or
network. Preserve the upstream Apache license.

The bounded dependency closure includes models/constants/validators, application
events, auth/account/app state and private commands, catalogue adapters/selectors,
currency/pricing, auth/account/commerce/payment services, controllers and
persistence/recovery. No whole EDS scripts directory, block lifecycle, fragment
loader, decoration helper or RUM is imported.

Main adaptations are the injectable app-state factory and Event Bus, owned
source/currency/customer policy, explicit controller/router lifetime, cached
access snapshots, checkout disposal and owned payment-entry schemas. Original
commands, business algorithms and compatibility singleton exports remain.
New runtime, hooks and configuration files are standalone-owned code.

Native regressions preserve business assertions; source-route expectations reflect
the narrowly approved Phase 5 contract with invalid-query rejection retained.
Original suites requiring EDS DOM contexts or
VM platform harnesses are not represented as migrated: focused standalone
runtime/configuration/navigation/checkout tests cover the replaced seams.
`allowJs` is enabled without claiming a new strict-JS audit (`checkJs: false`).

Local fonts and reusable icons retain source bytes. Design tokens retain the
upstream palette and scale with recorded presentation-only additions. EDS body
visibility, wrappers and block-status selectors remain excluded. Git attributes
preserve snapshot bytes.

## Shared presentation foundations (Gate 4B)

`src/components` owns independently styled ProductCard, ProductPrice,
ProductImage, Rating, Availability, SwatchGroup and native Dialog components,
alongside the existing Button. SCSS Modules own internal layouts; global styles
only provide tokens, typography, base controls and accessibility utilities.
Collection pages must not reach into card descendants to style them.

ProductCard accepts readonly normalized product data, a validated root-relative
product destination, prepared price/availability presentation and optional
controlled actions. It supports `full` and `summary` presets in grid/list layouts.
It requires a React Router provider, but never the application runtime. Callers
own source-lock navigation policy, commerce permission, pricing and state:

```tsx
<ProductCard
  product={product}
  destination={{ to: buildProductUrl(product.id, source), reloadDocument: source !== documentSource }}
  price={preparedPrice}
  availability={preparedAvailability}
  actions={{
    add: { disabled: !canAdd, pending: adding, onActivate: onAdd },
    compare: { selected: compared, onChange: onCompare },
  }}
/>
```

`PricePresentation` is `ready` with formatted `text` and optional validated
`comparison`, or `loading` / `unavailable` with an optional message. The component
does not convert money, calculate savings or infer an original price from a
discount. Only pass comparisons permitted by the existing pricing/disclosure
policy. Availability is likewise supplied, never guessed from quantity.

SwatchGroup takes the existing variant-axis model, controlled selected option ID
and optional per-option disabled/unavailable states. Unavailable does not mean
disabled. Text labels always remain available if decorative media fails.

Dialog uses native `showModal`, controlled `open`/`onClose`, optional initial-focus
ref, exclusive modal ownership and exact scroll/focus cleanup. Its DOM event only
coordinates modal UI lifecycles; it is not an application-state Event Bus.

Stories use local icons and synthetic fixtures under `src/components/fixtures`.
No runtime or backend is mounted. Card stories cover both presets/layouts,
missing/long content, broken media, unavailable/loading/discounted/zero prices,
disabled/selected/pending controls and controlled interaction. Other public
presentation components have focused stories; private helpers do not.
Browser regressions validate those stories, keyboard/focus behavior, responsive
containment, reduced motion, forced colors and native-dialog cleanup/Strict Mode.
The documented project `beforeEach` hook publishes a per-story preparation marker
and clears it on cleanup. Browser setup waits for it within the existing test
deadline, then asserts rendering separately. Initialization/render failures still
fail validation; no private Storybook globals, catch-and-continue or longer
assertion timeouts are used.

Wishlist/recommendation-specific presets remain deferred. PDP context migration
is implemented in Gate 4E.

## Product discovery (Gate 4C)

`/` uses DummyJSON and `/local` uses the owned local catalogue. Navigation between
sources reloads the document; the route boundary also rejects client-side scope
mismatches. The foundation showcase has been retired. Unrelated pending screens
and access policies remain intact.

`src/features/discovery` owns:

- `DiscoveryPage`: runtime composition, media lifecycle, grid/list choice and result
  windows. Desktop uses six products per page; mobile starts with eight and appends
  eight. Criteria, catalogue or 1065px mode changes reset the window. An
  IntersectionObserver progressively appends; Load More is always available as a
  keyboard-accessible fallback. Observers/media listeners are released on cleanup.
- `ProductResults`: status presentation and the existing independently styled
  ProductCard. No discovery CSS reaches into card internals.
- `DiscoveryToolbar` / `Pagination`: controlled presentation. Mobile reuses the
  sort control in a sticky sort/filter action bar.
- `SearchFilters`: debounced search and invalid numeric drafts, desktop sidebar,
  mobile full-screen native Dialog and filter-group navigation. Valid edits call
  domain commands immediately. Apply only closes the dialog; invalid prices keep
  the last valid domain criteria and focus their inline error on Apply.
- `FacetOptions` / `FilterSummary`: full-catalogue alphabetical facet choices,
  prefix-only option search, anchored native View All popovers, removable chips
  and Clear All. Native popovers dismiss on Escape/outside interaction and restore
  focus. Removing a focused chip focuses the next chip or Clear All.
- `presentation.ts`: pure catalogue facets and window identity.
  Shared price presentation lives in `src/components/ProductPrice/presentation.ts`.
  Price amounts/comparisons come only from the shared validated pricing snapshot.
  The runtime exposes its existing pure `formatMoney` function so React never
  calls legacy expiry-checking pricing getters during rendering.

`useAppState` and `usePricingState` remain the authoritative subscriptions.
`selectProducts(snapshot)` retains title-only all-term search, canonical USD
filter thresholds and existing sorting. Components call `applyFilters`,
`clearFilters`, `setSort` and `setComparisonSelected`; there is no second filter
store or Event Bus listener. Comparison selection retains the existing ordered
three-item limit; comparison presentation is implemented in Gate 4D.

Search debounces for the existing 300ms. Clearing search/Clear All and unmounting
cancel pending work. Sort/comparison/pricing publications do not replace drafts.
Price fields/chips explicitly say USD even while card prices use authoritative
INR. Invalid/missing pricing fails closed, without USD display fallback; discount
and demonstration-content policies stay in the shared service. Cart/wishlist
controls use runtime commerce readiness and the existing controller commands,
never direct guest-state mutations. They remain disabled under the default
customer-API-off runtime. No customer or payment activation is introduced.

New discovery stories use synthetic fixtures only. Filter stories use an isolated,
uninitialized command instance solely for validation; no application runtime,
catalogue initialization, FX or customer service is started.

## Product comparison (Gate 4D)

`src/features/comparison` owns the independently renderable `ProductComparison`,
its SCSS Module, pure specification projection, unit tests and synthetic stories.
Discovery resolves selected IDs against the complete catalogue in insertion
order. Existing `setComparisonSelected` and `clearComparison` commands remain
the only selection writers. Filtering, sorting, result windows and layout changes
cannot replace comparison selection. There is no comparison store, controller,
fetch path, singleton access or Event Bus subscription.

The semantic table has product-only columns, spanning specification groups and
labels, and explicit product/group/label header associations on every value cell.
The projection preserves upstream section order, supplied labels and key insertion
order, omits wholly absent rows and uses `Not available` for individual gaps.
Numeric zero and boolean false remain meaningful. Runtime catalogue validation
still requires string specifications; the presentation boundary also supports
scalar fixtures without relaxing domain validation.

The same table renders outside the desktop sidebar or in a mobile bottom sheet.
The shared native Dialog adds opt-in `sheet` sizing; regular/fullscreen behavior
is unchanged. One UI-local overlay choice coordinates Filters and Comparison.
The mobile action bar exposes selected count, sorting and Filters. Removing the
last product closes the sheet and returns focus to the discovery heading; ordinary
closure restores its trigger. Responsive transition restores focus to the desktop
comparison region. Focused removal advances to the next removal control.

Cards and comparison share the existing pure price projection. Only validated
INR snapshots reach presentation; pricing expiry, resume refresh, discount policy
and fail-closed behavior remain owned by the unchanged runtime/service lifecycle.
No customer or payment functionality is activated. Comparison stories do not
initialize runtime or make external requests.

## Product detail and basic variants (Gate 4E)

`/product?productId=...&source=local|dummyjson&skuId=...` now renders a real PDP.
The existing navigation validator owns accepted IDs, source and optional SKU
semantics. Missing/invalid links, missing products, invalid configurations,
catalogue loading/failure and retry remain explicit; invalid parameters never
select a default product or SKU. Cross-source navigation still requires a full
document reload. Direct entry, refresh and new tabs use the same contract.

`src/features/product` contains:

- `ProductDetailPage`: route ownership, one semantic H1, composition and
  commerce feedback/pending presentation. A route-identity key retires the old
  context and pending interaction when query parameters change. The H1 precedes
  Gallery below 900px and belongs to Information at/above 900px, as in EDS.
- `create-product-detail`: one injected domain context connected through the
  existing cached external-store bridge. Getters remain pure. Effect-owned
  connect/dispose supports Strict Mode replay without disposing the runtime.
- `ProductGallery`: shared effective-product media, bounded thumbnail/previous/
  next/keyboard selection, missing/broken media and a shared native Dialog viewer.
  Selection/viewer state resets when effective product identity changes.
- `ProductInformation`: supplied subtitle, highlights, metadata, description,
  purple rating, zero review count and shared validated pricing.
  The review action opens the local review form through Tabs. Controlled
  `ProductVariants` renders shared SwatchGroups inside Information, including
  incomplete configurations; it owns no variant resolution or state.
- `ProductActions`: validated quantity drafts,
  existing stock/capacity policies, controller-only Cart/Wishlist actions and
  supplied policy disclosures. Unknown stock is not displayed as zero or unlimited.
- `presentation.ts` and `ProductDetail.module.scss`: pure supplied-content/status
  projection and feature-scoped layout. Layouts are stacked below 900px,
  gallery/information-actions columns at 900–1099px and a 12-track
  Gallery/Information/Actions layout at 1100px and above.

The adapted injectable `src/domain/controllers/product-detail-context.js` retains
upstream statuses, source locking, default/explicit SKU resolution, conflict
clearing, stable effective products and variant revision. Gallery, Information
and Actions consume the same snapshot; none owns variant state. There is no EDS
document singleton, DOM coordinator, compatibility subscription layer, separate
variant store or new commerce controller.

Pricing uses `src/components/ProductPrice/presentation.ts`, the existing validated
INR snapshot, normalized cart variant keys and pure runtime money formatter.
Validated original/current prices, discount percentage and savings use existing
service calculations. The unchanged runtime owns expiry, refresh and fail-closed
invalidation; no publishing pricing getter runs during React rendering.

The adapted `src/domain/utils/commerce-interaction.js` retains pending/result
semantics while injected ownership also checks effective product and variant
revision. Retired completions cannot publish feedback or pending updates.
Default customer APIs remain off, so production Cart/Wishlist operations stay
disabled. Positive tests use injected synthetic services and the existing domain
controller, never a production guest fallback.

**Gate 4E limitation, superseded by Phase 6:** Buy Now was disabled pending approval.
Phase 6 uses a separately owned localhost purchase contract instead of rewriting
the existing cart or inventing an upstream command.
New-format SKU purchases remain blocked by existing domain policy. Incomplete,
nonexistent, sold-out and unsupported configurations do not purchase a base
product fallback. Basic supplied legacy 8GB/16GB demonstration choices are retained.

Gallery, Information and Actions stories use synthetic data and controlled
callbacks only: normal/missing/broken media, discounts/loading/unavailable/zero/
long information, variants, stock/quantity boundaries, disabled/pending/selected
actions and narrow presentation. No runtime or external service is initialized.
Tabs, Reviews, Q&A, Support and Related Products are completed in Gate 4F below.
Cart was subsequently implemented in Phase 5. Checkout and Payment are implemented
in approved localhost Phase 6 and received manual acceptance on 2026-12-26.

## Complete PDP and centralized enrichment (Gate 4F)

The route still owns one Product Detail Context and one external-store bridge.
`ProductTabs`, `ProductReviews` and `RelatedProducts` consume its normalized
effective product and existing catalogue/pricing snapshots. No new product store,
controller, catalogue fetch or additional catalogue/pricing subscription is introduced.

- Tabs use linked tab/panel IDs, manual activation and roving keyboard focus.
  Left/Right/Home/End move focus; Enter/Space activate. Selection survives variant
  resolution gaps. Write a Review uses an explicit presentation ref to activate
  Reviews and focus its form heading, not an EDS document registry.
- Reviews reuse the original validation/storage utility, including source/product
  keys, text/rating limits, the 200-review cap and fail-with-draft-kept behavior.
  Supplied demonstration reviews remain excluded. Local submissions are escaped
  text, persist only on this device and never update catalogue ratings/counts.
  The cross-tab storage listener is released on unmount and Strict Mode replay.
- Related products use the existing exact-category selector with limit six,
  preserve catalogue order and exclude the current ID. Cards are the shared,
  independently styled ProductCard summary, not copied Discovery markup.
  As upstream, related summaries navigate only; no new purchase controls are
  introduced. Shared validated INR prices fail closed when unavailable.
  The carousel shows one product below 600px and two at/above 600px, preserves
  focus on resize, makes off-window slides inert and supports buttons, scrolling
  and Left/Right/Home/End keys. Listeners, timers and its resize observer clean up.
- The upper PDP breakpoints retain one responsively placed H1. The
  lower region stacks below 1100px and uses the original 8/4 (2:1) Tabs/Related
  arrangement at/above 1100px.
- Sparse multi-group variants continue to use existing conflict-clearing,
  compatibility, availability and effective-product selectors. Incomplete,
  nonexistent and sold-out states cannot purchase a base-product fallback.

### Enrichment schema and precedence

`src/data/product-enrichment.json` retains the envelope
`{ "local": { "<opaque-id>": { ... } }, "dummyjson": { "<string-id>": { ... } } }`.
Both existing adapters load the same cached owned configuration. The normalizer
validates matched entries before use, normalizes URLs, detaches nested values,
resolves variants and freezes the result. Unavailable enrichment retains source
data with the existing explicit warning; malformed owned content remains an error.
Local now makes one intentional owned enrichment-asset request per document,
just as DummyJSON already did. React never reads this file or branches on source.

The additive content fields are `description`, `specifications` (string values),
`qAndA` (question, optional answer/demonstration) and `support` (optional text and
validated links). Include `contentProvenance: { kind, source }` for new curated
content; `kind` is `demonstration` or `provider`. Existing enrichment fields,
including curated legacy variants, remain compatible.

Source values win. Only absent normalized fields are filled: null/undefined
source values already omitted by normalization may be supplemented, but present
empty strings/arrays, zero and false are not replaced. Specification keys match
exactly: existing order/values remain, and missing keys append in JSON order.
Q&A is a whole-collection fallback, never an unsolicited merge of answers.
Support text and links are filled independently; a supplied empty link array is
preserved. Neither enrichment nor missing-data presentation creates products.

`Product.pdpContentOrigins` records only actually applied description, Q&A,
individual specification keys and Support text/links. Sample disclosures appear
with the relevant content. This lightweight metadata is separate from legacy
`pdpContentProvenance`: adding a sample answer does not retag authoritative pricing
or reviews, change discount eligibility or alter commerce policies. Variant
overrides remove inherited description/specification attribution, including the
resolved SKU key; resolving another SKU restores the appropriate captured base.

To supplement another product, add an entry under its source and exact ID, e.g.:

```json
{
  "dummyjson": {
    "83": {
      "qAndA": [
        {
          "question": "Can I connect a wired mouse?",
          "answer": "The sample configuration includes USB-A for a compatible wired mouse.",
          "demonstration": true
        }
      ],
      "support": {
        "text": "For sample peripheral setup assistance, note the accessory model and operating-system version."
      },
      "contentProvenance": {
        "kind": "demonstration",
        "source": "TechStore curated peripheral setup example"
      }
    }
  }
}
```

Merge this entry into the existing envelope; retain both source maps and existing
records. The example is illustrative content, not a verified claim about product
83. Actual content should fit the selected product and clearly disclose samples.
A future backend adapter can provide the same normalized Product/service contract;
this gate adds no API, content-management framework or customer dependency.

All eight existing Local products and curated DummyJSON IDs 1, 78-82 have realistic
product-specific supplementary content in the central JSON. Inspection on
2026-12-23 found no explicit-empty source content blocking these additions.
All fourteen source descriptions are nonempty and therefore remain authoritative;
the curated fallback overviews are intentionally not substituted. Local P001's
empty brand is outside this enrichment scope and remains unchanged. DummyJSON
currently supplies none of the new Q&A/Support/structured-specification fields.
If source or enrichment changes to an explicitly empty field, it remains empty;
factual missing-data messages apply rather than silently changing merge policy.

Stories use synthetic products, isolated in-memory review storage and formatted
price fixtures. They cover populated/empty/missing/long/error states, disclosures,
unavailable pricing, odd carousel pages and narrow layouts, without a runtime or
external requests. Tests include source isolation, storage rejection, keyboard
semantics, responsive boundaries, route cleanup and unchanged price/review/variant
contracts. Customer APIs, payment submission and Buy Now remain disabled.

## Checkout boundary and remaining work

Checkout and payment share the same validated owned schemas. An explicit
owner-scoped registration contract replaces contact/address/shipping/summary/
billing DOM pairing. Existing order totals, validators, draft readiness, quantity
and stock rules are reused. Schema preparation coalesces and rejects retired
owners; disposal cancels its location waiter.

**Submission is intentionally unavailable (`canSubmit: false`).** Still required:

1. Assemble the full React-compatible order context and connect payment workflow,
   owner/route transitions, pricing freshness, idempotency and GET-only recovery.
2. Register real feature sections and connect address geography loading with an
   explicitly approved provider/CSP or owned data. Current smoke never invokes it.
3. Connect fulfillment/coupon changes, payment preparation and uncertain-outcome
   presentation through the preserved controllers; do not bypass readiness.
4. Confirm hosted currency authority, reset destinations/private inbox policy,
   secure cookie deployment and simultaneous storefront compatibility before any
   separately approved hosted activation.

Backend EDS currency fetching and pinned frontend-module packaging remain
separate, unchanged backend dependencies. No backend/server configuration or
database is changed. Gate 4G is closed after integration, regression validation
and manual visual acceptance. Authentication/cart and checkout/payment recovery
assembly remain deferred as described in the [migration tracker](docs/MIGRATION.md).
No next-phase implementation or deployment is included.
