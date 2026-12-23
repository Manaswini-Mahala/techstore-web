# TechStore Web

Independent React / TypeScript / Vite storefront. Phase 3 connects the reusable
domain runtime; Gate 4B adds isolated product presentation foundations and Gate 4C
connects product discovery. **PDP, comparison views and commerce screens remain
explicitly pending**. No EDS or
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
routes exist. Only `/` and `/local` implement feature UI at this gate.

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

Local fonts and reusable icons retain source bytes. Design tokens retain the
upstream palette and scale with recorded presentation-only additions. EDS body
visibility, wrappers and block-status selectors remain excluded. Git attributes
preserve snapshot bytes.

## Shared presentation foundations (Gate 4B)

`src/components` owns independently styled ProductCard, ProductPrice,
ProductImage, Rating, Availability, SwatchGroup and native Dialog components,
alongside the existing Button. CSS Modules own internal layouts; global styles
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
its CSS Module, pure specification projection, unit tests and synthetic stories.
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
  context and pending interaction when query parameters change.
- `create-product-detail`: one injected domain context connected through the
  existing cached external-store bridge. Getters remain pure. Effect-owned
  connect/dispose supports Strict Mode replay without disposing the runtime.
- `ProductGallery`: shared effective-product media, bounded thumbnail/previous/
  next/keyboard selection, missing/broken media and a shared native Dialog viewer.
  Selection/viewer state resets when effective product identity changes.
- `ProductInformation`: supplied subtitle, highlights, metadata, description,
  purple rating, zero review count, availability and shared validated pricing.
  Reviews are explicitly deferred, not a simulated interaction.
- `ProductActions`: controlled shared SwatchGroups, validated quantity drafts,
  existing stock/capacity policies, controller-only Cart/Wishlist actions and
  supplied policy disclosures. Unknown stock is not displayed as zero or unlimited.
- `presentation.ts` and `ProductDetail.module.css`: pure supplied-content/status
  projection and feature-scoped layout. The heading is first in DOM order; layouts
  are stacked below 900px, gallery/information-actions columns at 900–1099px and
  Gallery/Information/Actions columns at 1100px and above.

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

**Approved limitation:** Buy Now is visibly disabled; no upstream Buy Now command
or purchase workflow exists, and its behavior is deferred pending approval.
New-format SKU purchases remain blocked by existing domain policy. Incomplete,
nonexistent, sold-out and unsupported configurations do not purchase a base
product fallback. Basic supplied legacy 8GB/16GB demonstration choices are retained.

Gallery, Information and Actions stories use synthetic data and controlled
callbacks only: normal/missing/broken media, discounts/loading/unavailable/zero/
long information, variants, stock/quantity boundaries, disabled/pending/selected
actions and narrow presentation. No runtime or external service is initialized.
Tabs, Reviews, Q&A, Support, Related Products and advanced matrix expansion remain
deferred to Gate 4F; Cart, Checkout and Payment pages are not implemented here.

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
database is changed. Next gate: deferred PDP content (Gate 4F); authentication/cart and the
checkout/payment recovery assembly remain separately deferred.
