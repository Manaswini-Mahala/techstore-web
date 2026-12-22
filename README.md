# TechStore Web

Independent React / TypeScript / Vite storefront. Phase 3 connects the reusable
domain runtime; **business feature screens remain explicitly pending**. No EDS or
DA.live resources are required. Hosted customer API activation is disabled.

## Run and validate

Use Node 24.15 or a newer Node 24 release and `npm ci`. On restricted Windows
PowerShell use `npm.cmd` instead of `npm`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | App at http://localhost:4191, strict port |
| `npm run storybook` | Isolated stories at http://127.0.0.1:6006, strict port |
| `npm run lint` | ESLint for owned code |
| `npm run typecheck` | TS, declarations and integration-test consumers |
| `npm test` | Provenance, native domain regressions and Vitest |
| `npm run build` | Typecheck and production app build |
| `npm run build-storybook` | Static isolated Storybook build |
| `npx playwright install chromium` | Install Chromium if unavailable |
| `npm run test:e2e` | App, production preview and Storybook browser smoke |
| `npm run validate` | Complete validation gate |

Build before `test:e2e`, which also checks production on localhost:4173. Tests
refuse occupied ports by default. To preserve already-running servers, first
verify that their processes belong to this checkout and customer APIs are off;
then explicitly set `$env:PLAYWRIGHT_REUSE_SERVER = '1'` for that validation run.
Playwright leaves reused servers running. Remove the flag afterward with
`Remove-Item Env:\PLAYWRIGHT_REUSE_SERVER`.

Unit tests forbid fetch/XHR. Browser tests fulfill the public DummyJSON and
Frankfurter providers with synthetic responses and reject every other nonlocal
request, including local customer APIs. Storybook cannot initialize those public
providers either and has its own same-origin connection policy.

Production hosting must serve `index.html` for SPA routes while preserving real
static-file errors. Development permits Vite's inline refresh preamble; production
scripts remain same-origin. Deployment is not configured or authorized here.
App and Storybook builds currently emit non-blocking large-chunk warnings.

## Architecture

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
tests/{domain,integration,e2e}/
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
routes exist, but none claims its feature UI is implemented.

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

Native regressions preserve their assertions; only import/fixture paths and the
approved frontend origin change. Original suites requiring EDS DOM contexts or
VM platform harnesses are not represented as migrated: focused standalone
runtime/configuration/navigation/checkout tests cover the replaced seams.
`allowJs` is enabled without claiming a new strict-JS audit (`checkJs: false`).

Design tokens, local fonts and reusable icons retain source bytes. EDS body
visibility, wrappers and block-status selectors remain excluded. Git attributes
preserve snapshot bytes.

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
database is changed. Next phase: discovery/PDP React UI and isolated stories;
then authentication/cart and the checkout/payment recovery assembly.
