# TechStore Web

Independent React / TypeScript / Vite frontend foundation. **No business screen
is implemented yet.** The home page demonstrates the design foundation; intended
storefront routes explicitly report migration pending. No customer API is active.

## Run

Use Node 24.15 or a newer Node 24 release. Install with `npm ci`.
On Windows PowerShell with script execution restricted, use `npm.cmd`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | App at http://127.0.0.1:4191 (strict port) |
| `npm run storybook` | Isolated stories at http://127.0.0.1:6006 (strict port) |
| `npm run lint` | ESLint for new code |
| `npm run typecheck` | Strict TS and declaration consumer checks |
| `npm test` | Provenance, native domain tests and Vitest |
| `npm run build` | Typecheck and production app build |
| `npm run build-storybook` | Static Storybook build |
| `npx playwright install chromium` | Install the browser once if unavailable |
| `npm run test:e2e` | Start temporary app/preview/Storybook servers and smoke test |
| `npm run validate` | Complete foundation validation |

Build before running `test:e2e`; it also checks the production preview. Stop manually
started servers first: smoke tests deliberately refuse to reuse occupied ports.
All browser requests must stay on the three local test origins. Unit tests reject
fetch/XHR. Storybook disables telemetry and permits only same-origin connections
plus its local HMR websocket. Adding real services requires an approved replacement
for these foundation network policies, not removal of the protections.

Production hosting must serve `index.html` for SPA routes and preserve real static
file errors. The app CSP permits the Vite inline React refresh preamble only in
development; production scripts are same-origin. A production deployment/CSP
configuration is not supplied or authorized by this phase.

## Structure and boundaries

```text
src/
  app/{layouts,runtime}/
  components/
  features/{discovery,product,authentication,cart,wishlist,checkout,payments,account,orders,returns}/
  hooks/
  domain/{controllers,services,state,selectors,events,models,forms,checkout,config,constants,utils}/
  data/
  content/
  styles/
public/{icons,fonts}/
tests/{domain,integration,e2e}/
.storybook/
```

Reserved directories contain no fake controllers or business implementations.
UI uses CSS Modules; tokens, typography and base field classes are global.
`useExternalStore` bridges existing stable immutable snapshots without a new
state library. Its test fixture is synthetic, not an alternative business store.

The original `local` and `dummyjson` source identities and route prefixes are
reused. `/` currently shows foundation status, not a functioning DummyJSON listing.
`/product` will retain its source/product/SKU query contract. Cart, checkout,
payment and confirmation have both root and `/local` routes. Account, authentication
and return routes are reserved explicitly. Domain access checks are not yet wired;
pending screens do not make reads or mutations and are not protection substitutes.

## Reuse provenance

Source: `Manaswini-Mahala/EDS-block-product`,
commit **7d28ce0da1da3f8dc92ff6d4891d452414bc510f**.
`reuse-manifest.json` records every unchanged module/asset's original path,
destination and SHA-256. `npm run verify:reuse` checks the local snapshots without
accessing GitHub or the sibling checkout. Preserve the upstream Apache license.

The bounded runtime closure is:

- Generic Event Bus and its type declarations.
- Product/currency/form contracts and product source configuration.
- Product, payment, form and runtime constants.
- Product normalization and variant/related-product selectors.
- Product service validation/freezing helpers and their local catalogue URL.
- Form normalization and pure validation.

The catalogue is copied only as the unchanged product service's required local
asset and native test fixture; it is not loaded by the React shell.
Original `test/event-bus.test.mjs`, `test/product-normalizer.test.mjs` and
`test/related-product-selectors.test.mjs` are retained in `tests/domain` with only
import and fixture paths adjusted. Copied JavaScript is not restyled or passed
through new lint rules; native regression tests and provenance protect it.
TypeScript permits JavaScript (`allowJs`) without claiming a new strict-JS audit
(`checkJs: false`); declarations and new TS consumers remain checked.

`tokens.css`, 28 icons and four local font files are byte-identical snapshots.
Font-face URLs and base controls are adapted from the upstream styles; EDS body
visibility, wrappers and block-status selectors are deliberately excluded.
Git attributes preserve the recorded snapshot bytes across operating systems.
Only explicitly imported source files are excluded from new lint rules; future
domain modules and adapters are linted normally.

## Deferred platform adapters

Do not connect these upstream modules directly:

1. `config/customer-http.js`: new origin policy; no backend configuration changes
   are authorized. All auth, commerce and payment services remain disconnected.
2. `config/product-source.js` and singleton `app-state.js`: replace document
   metadata before initialization; safe cross-source transitions need a decision.
3. `config/product-currency.js` / pricing: replace `/index.plain.html` currency
   discovery with validated owned configuration matching backend authority.
4. `controllers/product-discovery-context.js`: replace EDS sections, DOM pairing
   and observer lifetime with React composition.
5. `controllers/order-context.js` and `checkout/payment-entry.js`: replace block
   readiness/checkout HTML parsing with explicit schema registration.
6. Protected navigation and document-scoped controller factories: inject router
   navigation, lifecycle, owner clearing and stable published snapshots.
7. `events/application-events.js` and customer stores: defer their coupled
   auth/configuration closure rather than copying platform policy blindly.
8. Authored navigation, footer, form/shipping configuration, artwork and early
   reset-token capture need explicit local assets/configuration and adapters.

Backend EDS currency fetching and its pinned frontend-module packaging remain
separate, unchanged backend concerns. Modern SKU purchase gates, simulated
payments/refunds and private-inbox restrictions must not change during migration.

Next: approve the source/configuration adapter design, migrate discovery/PDP,
then identity/cart and the checkout/payment recovery flow. No remote repository,
deployment, Railway change or full business implementation is included here.
