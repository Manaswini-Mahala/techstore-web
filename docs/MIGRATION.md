# Migration tracker and next-phase proposal

Updated 2026-12-24 after explicit manual visual acceptance of Gate 4G.
The prior roadmap was recorded in the README and approved gate plans; this tracker
consolidates that sequence without authorizing the next implementation phase.

## Status and dependency sequence

| Phase / gate | Status | Outcome or next boundary |
| --- | --- | --- |
| Phase 1: architecture and migration audit | Approved | Reuse inventory and EDS/backend replacement boundaries |
| Phase 2: standalone foundation | Complete | Independent local repository, toolchain, shell, tokens/assets and tests |
| Phase 3: platform/runtime adapters | Complete | Injected runtime, immutable subscriptions, owned configuration and fail-closed access |
| 4A: architecture/contracts | Approved | Presentation/domain responsibilities |
| 4B: shared presentation | Complete | Independent ProductCard and reusable controls |
| 4C: discovery | Complete | Both sources, search/filter/sort, responsive listing and result windows |
| 4D: comparison | Complete | Ordered three-product selection and semantic comparison |
| 4E: PDP foundation | Complete | Gallery, information, actions and shared variant context |
| 4F: complete PDP | Closed at `9c358c268f5af17327c7c65685cff8cfa991575c` | Tabs, local reviews, related products and centralized enrichment |
| 4G: integration, regression and EDS visual parity | Closed by this commit after manual acceptance | Functional fixes, visual/SCSS migration and manual acceptance |
| Proposed Phase 5: authentication, Cart, Saved for Later and Wishlist | **Planning only; approval required** | Customer-entry and commerce presentation over existing contracts |
| Later: checkout, payment and confirmation | Deferred | Full order context, section lifecycle and recovery before any submission |
| Later: profile, saved addresses, orders/Buy Again, returns/refunds | Deferred | Existing backend/domain contracts plus separately approved feature UI |
| Later: AI recommendation and remaining shell/content parity | Deferred | Reuse only actual upstream behavior; do not label placeholders as complete |
| Hosted compatibility / activation | Separate approval | Exact origins, cookies, reset destinations, trusted configuration and both storefronts |

The remaining-work ordering is retained: authentication/cart precede checkout and
payment recovery assembly. The numbered Phase 5 gates below are a proposal, not
previously implemented work. Account/address prerequisites may be pulled forward
only through an explicitly approved checkout plan.

## Gate 4G closure record

### Included functionality

- Preserve loaded Gallery readiness when the selected source is unchanged,
  including active-thumbnail reselection and variants sharing an image. Reset on
  real changes/failure; retain stale-event protection and viewer focus behavior.
- Add comparison-title PDP links through existing source-aware URL construction,
  including mobile dialog cleanup. Disclose only actual enriched specification
  values without changing authoritative/empty/zero/false handling or table headers.
- Restore the EDS visual reference across Listing, Filters, Comparison, PDP
  Information/Gallery/Actions/Tabs/Related Products and shared components.
  Put chips below Filters, use shared arrow icons and overlay Expand on the image.
- Remove storefront runtime diagnostics/development preview messaging; keep an
  isolated developer Storybook surface. Allow only the exact DummyJSON image CDN.
- Migrate all 19 owned stylesheets to SCSS (16 Modules, three globals), update
  imports/Storybook/attributes/provenance and add two no-output Sass helper partials.
  Sass 1.109.0 is build-only; existing dependency versions were not upgraded.
- Retain shared services/selectors/state, source locking, INR fail-closed pricing,
  enrichment precedence/attribution, variant restrictions and local review isolation.
  No domain/catalogue/enrichment data or backend implementation changed in 4G.

### Validation baseline

| Check on the approved implementation | Result |
| --- | --- |
| Native Node domain tests | 780 passed |
| React/integration | 125 passed, 20 files |
| Complete serial Playwright with fresh app/preview/Storybook servers | 154 passed |
| Original additional source/viewport journeys | 26 passed |
| ESLint and TypeScript | Passed |
| Production and Storybook builds | Passed, 103 stories |
| Reuse snapshots | 264 entries: 135 unchanged, 129 adapted |
| Pinned upstream references | 275; original 260 entries / 263 references retained |

All eight supplemental functional defect reproductions became permanent tests.
The permanent visual-parity suite adds 39 cases, including 26 source/viewport
journeys, and an isolated diagnostics story has browser coverage. Existing
business assertions and timeout limits were preserved. Layout-only expectations
were updated to the approved responsive H1 placement and gutter-aware 12-track
geometry, with less than 1 CSS px rounding error allowed.

Both sources were exercised at 320, 360, 375, 600, 768, 900, 1024, 1064, 1065,
1100, 1280, 1440 and 1600px. Coverage includes keyboard/focus, native dialogs,
viewer controls, tabs, filter placement, source-aware navigation and overflow.
Actual EDS decorators/styles were served read-only against synthetic matching data,
with fixed INR fixtures and outbound-request guards.

The delivered offline review archive contains 68 screenshots: 12 historical
before, 28 original EDS and 28 React after captures. Main Listing/PDP widths are
375/900/1280; additional interaction states use 375/1280. All 42 comparable
horizontal geometry checks matched within 0.02 CSS px. At 1280px, both references
have a 260px sidebar, 284px cards, 486/384/282px Gallery/Information/Actions and
792/384px Tabs/Related. This does not claim whole-page pixel identity.
The gallery was checked offline: all 68 images loaded without page errors.
Screenshot archives/logs remain external review evidence, not repository assets.

Full validation preceded the final documentation-only closure. Finalization
rechecks the diff, staged/committed bytes, raw Git blobs, canonical attribute paths,
line-ending normalization, excluded artifacts and both original pins. It does not
claim another expensive browser run for documentation updates.
Staged verification caught two adapted SCSS snapshots recorded with CRLF while
Git stores LF. Closure confirmed newline-only differences, normalized those two
working files to LF and refreshed their destination hashes without changing CSS
rules, source hashes or validation assertions.

### Integrity and limitations

- Original frontend: `7d28ce0da1da3f8dc92ff6d4891d452414bc510f`.
  Original backend: `6ed4836a476140473c19622fe065da50dd8f29cd`.
  Both are unchanged and clean. Standalone has no configured remotes; no push or
  deployment is included.
- Customer APIs default off. Buy Now, unsupported modern-SKU purchases and payment
  submission remain disabled. Cart/Wishlist/Checkout/Payment/account routes are
  not completed feature screens.
- Backend EDS currency fetching and pinned frontend-module packaging remain
  unchanged. Hosted Railway behavior and browser-cookie compatibility were not
  established by synthetic frontend tests; no private data was accessed.
- Required sample-content disclosures, factual missing-data messages, owned page
  copy, disabled commerce and the approved arrow override are intentional
  differences, not permissions for future visual redesign.
- Production JS: 627.10 kB / 190.75 kB gzip. CSS: 50.77 kB / 9.14 kB gzip.
  Existing app/Storybook large-chunk warnings remain. No speculative optimization.
- Browser automation is Chromium-based with synthetic public-provider responses.
  It does not establish Safari/Firefox, real-customer or payment compatibility.
  Manual visual acceptance of this gate is now complete.

## Proposed Phase 5: customer entry and commerce presentation

### Scope and dependencies

Implement login, registration, logout, forgot/reset password, session/access
presentation, Cart, Saved for Later and the protected Wishlist for both catalogues.
Connect only existing permitted controller capabilities and corresponding
account/cart/wishlist shell entry points. Preserve source-specific Cart routes,
local guest persistence and account ownership/recovery behavior. Customer-API-off
mode must remain explicit and blocked, not fabricated anonymous/guest success.

Do not implement checkout/payment/confirmation, customer profile/address editing,
orders/Buy Again, returns/refunds, recommendations, social login or unsupported SKU
commerce. Do not assume real email delivery: upstream reset delivery is simulated.
Hosted activation is not a prerequisite for UI work and is not authorized by this
plan. Keep payment submission and Buy Now disabled even if a future local
authentication/commerce integration is approved.

### Reuse and React responsibilities

Paths in the upstream column are relative to the pinned original frontend.
Existing standalone domain files are already under `src/domain`.

| Capability | Existing EDS functionality to reuse | Proposed React responsibility |
| --- | --- | --- |
| Authentication | `blocks/authentication`, `components/authentication-view`, `scripts/config/auth-forms.js`, `scripts/forms/auth-validation.js`, auth controller/service/state, reset bootstrap and auth navigation | `features/authentication`: route composition and controlled forms/status; schema-driven validation, local drafts/touched/password visibility only; no new auth state machine |
| Access and shell | `components/access-status`, `blocks/header`, `blocks/account-navigation`, protected-navigation controller and access policy | Existing RouteBoundary/AppLayout plus small account entry/status views; safe destinations, source-correct links and controller-owned logout; no duplicate session requests |
| Cart / Saved for Later | `blocks/shopping-cart`, cart/commerce selectors, persistence, lifecycle, coordination/recovery services and consumer commands | `features/cart`: CartPage, controlled CartLine/SavedForLater, quantity/price-change/error/recovery presentation; selector-derived identity, stock, reservation and Money; no invented totals/checkout policy |
| Wishlist | `blocks/wishlist`, `scripts/selectors/wishlist-selectors.js`, `scripts/config/wishlist.js`, `scripts/utils/wishlist-sharing.js` and shared ProductCard | `features/wishlist`: protected page, search/sort/share and controlled card actions; preserve missing products, metadata order, zero/unavailable pricing and source-aware PDP links |
| Notifications | Existing `scripts/utils/commerce-interaction.js` and `scripts/utils/toast-notification.js` behavior | Reuse the current interaction coordinator; adapt only DOM-coupled notification presentation with its pause/dismiss/replacement/cleanup semantics, not a second commerce workflow |

Wishlist selector/config/sharing modules are not yet copied into standalone:
import their bounded dependency closure with provenance and focused native tests
rather than reimplementing their policies in React. Extend the existing ProductCard
only for actual upstream Wishlist presentation needs; do not duplicate its markup
or introduce a speculative card framework.

Pages use `useAuthState`, `useAppState`, `useCommerceState` and `usePricingState`,
the existing runtime's `authentication`/`commerce` commands and protected navigation.
Services own HTTP/storage, controllers own cancellation/uncertainty/reconciliation,
and selectors own pricing/stock/eligibility. React owns form drafts, focus,
temporary search/sort and overlays. Existing UI tests and native suites are
starting evidence, not proof that the new React screens already work.

### Backend integration requirements and approval dependencies

1. Begin with injected synthetic services and blocked customer APIs. If separately
   approved, integrate against an operator-provided isolated synthetic backend at
   `http://localhost:3003` from exactly `http://localhost:4191`. Do not launch an
   existing private-data backend or read a database to make tests pass.
2. Preserve credentialed requests, Secure/HttpOnly/SameSite=None/Partitioned
   cookies, CSRF challenges, session confirmation/expiry, ownership epochs,
   operation IDs, revisions, rate limits and GET-only uncertain-outcome recovery.
   Validate real browser behavior rather than removing cookie/CORS safeguards.
3. Reuse existing auth and `/v1/customer/commerce` transports. Guest-to-account
   merging, reservations, conflicts and recovery must stay in the shared lifecycle.
   Never automatically repeat an uncertain mutation or bypass account-cart payment
   enforcement to enable UI.
4. Hosted standalone origins are not in the backend's pinned hosted allowlist.
   A future hosted change needs separately approved exact origins in both
   frontend/backend configuration and compatibility checks for the original EDS
   storefront. Changing an environment variable alone does not expand that list.
5. Reset delivery uses a private, capability-protected demo inbox with one
   configured frontend destination. Approve a simultaneous-storefront reset-link
   strategy before changing it; preserve early fragment capture/scrub and never
   expose the inbox/capability or persist reset tokens. COD remains outside Phase 5.
6. Reconfirm trusted catalogue/pricing/enrichment compatibility and INR authority
   without trusting client totals. Backend EDS currency/config/module dependencies,
   Railway configuration, SQLite schema and production data stay unchanged.
7. Resolve protected Wishlist source routing before implementing it:
   `/account/wishlist` currently has no source segment/query, and document bootstrap
   selects DummyJSON for non-Local paths. Specify and approve how Local survives
   direct entry, refresh and sign-in return navigation. Do not silently relax the
   current access-policy query validation or switch the source in a live runtime.
   Confirm the same source-preservation requirement for authentication redirects.

### Proposed implementation gates

Each gate requires explicit scope approval; this closure does not start 5A.

| Gate | Dependencies | Deliverable and exit condition |
| --- | --- | --- |
| 5A: read-only contracts and approval | Closed 4G | Inspect actual EDS auth/cart/wishlist UI/tests; capture baselines; resolve source-routing, reset-delivery, artwork/configuration and allowed local-backend test decisions; approve exact files, reuse closure and boundaries |
| 5B: isolated authentication presentation | Approved 5A | Controlled login/register/forgot/reset views and status/error stories; reuse schema validation; no provider/customer calls; demonstrate EDS parity and keyboard/error focus |
| 5C: session/access and shell integration | 5B | Connect existing auth runtime and access boundaries with synthetic services; login/logout/expiry/uncertain/reset flows and safe source-preserving return paths; default API-off behavior unchanged |
| 5D: Cart and Saved for Later | 5A, 5C | Same-source Cart page, existing selectors/controller commands, quantity/remove/save/restore, price-change acknowledgment, freshness/persistence/recovery states and reserved-quantity rules; checkout remains unavailable |
| 5E: protected Wishlist | Approved source-route decision, 5C, 5D shared commerce presentation | Import missing bounded modules; reuse ProductCard; search/sort/share/remove/add where permitted, missing-product handling and correct owner/source isolation |
| 5F: regression and visual acceptance | 5B-5E | Complete native/React/serial fresh-server browser/lint/type/app/Storybook suites, provenance and original pins; optional separately approved synthetic-local compatibility; matched EDS/React screenshots and explicit manual acceptance |

### Testing and visual acceptance

- Preserve the current 780 native / 125 React / 154 browser baseline and all
  meaningful assertions. Add behavior-focused coverage; new counts must be reported,
  not guessed in advance. Keep the 26 supplemental journeys as retained evidence
  and their permanent source/viewport coverage in the browser suite.
- Auth: validation, generic registration/reset acknowledgments, rate-limit timing,
  disabled API mode, restore/expiry/logout, uncertain outcomes, stale responses,
  Strict Mode cleanup, protected focus and safe return destinations.
- Commerce: both sources and owners; guest/account/blocked transitions; merge
  conflicts, reserved quantities, stale/rejected/uncertain operations, GET-only
  recovery, storage refusal/protected corrupt data, price changes, Money overflow,
  unavailable prices/stock and unchanged unsupported-SKU restrictions.
- Wishlist: exact existing search/sort/share semantics, missing rows, cancellation
  versus failure, source-aware links, refresh/sign-in source retention and no
  private owner data in shared text. Mock share/clipboard APIs in automation.
- Isolated stories cover normal/loading/empty/missing/error/disabled/interactive
  and long-content states. Block all real customer mutations and hosted requests.
- Compare actual pinned EDS CSS/markup/icons against React with matched synthetic
  data and states at all 13 established widths, plus any newly encountered source
  breakpoint edges. Validate horizontal overflow, typography, spacing, focus,
  keyboard, dialogs, touch targets, reduced motion and forced colors.
- Use SCSS Modules and shared tokens/helpers throughout. Run the complete suites
  with fresh serial browser servers; do not remove assertions, raise timeouts or
  suppress warnings merely to obtain green results. Capture before/after evidence
  and obtain explicit manual visual acceptance before closing the phase.

## Mandatory acceptance checklist for every future gate

- [ ] EDS visual and interaction reference inspected; equivalent-state screenshots
  and responsive/breakpoint comparisons supplied; approved deviations documented.
- [ ] Component-owned SCSS Modules, existing design tokens/icons and modern Sass;
  no duplicated card styling, new business store or source-specific view logic.
- [ ] Accessibility, keyboard/focus, responsive containment and lifecycle cleanup
  validated for normal, unavailable, error and interactive states.
- [ ] Existing assertions retained; focused regressions and synthetic stories added;
  complete native/React/browser/lint/types/app/Storybook validation recorded.
- [ ] Both-source pricing, enrichment, variant and ownership restrictions preserved;
  no unauthorized customer APIs, commerce capability or backend activation.
- [ ] Provenance/staged content verified; originals unchanged; no generated assets,
  credentials, databases, customer data or unrelated files included in a commit.
- [ ] Explicit manual visual acceptance and separate authorization for closure,
  commits, hosted changes, push or deployment obtained as applicable.
