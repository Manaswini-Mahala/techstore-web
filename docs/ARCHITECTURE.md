# Standalone storefront architecture

## Phase 7 assembly (verified; feature-branch publication approved)

The approved branch starts at Phase 6 `0814b36`. One document runtime injects
the existing Account, Order and Return services/controllers and owns their
lifecycle/disposal. EDS-only document singleton assembly is removed from imported
Order/Return controllers; injectable domain factories, selectors and algorithms
are preserved. Stable publication adapters support `useSyncExternalStore`
without mirroring business state. React owns field overlays, touched state and
interaction feedback only; private views retire with customer/epoch ownership.

Account pages use the shared responsive sidebar and original profile/address
schemas. Saving retains edits across pending/rejected publications; uncertain
mutations require authoritative review before another write. Checkout reuses
the original saved-address selection helper, default-population target guard,
verified geography and explicit draft-replacement confirmation.

Orders render immutable historical snapshots, not current catalogue/FX prices.
Order Confirmation routes to owned details. Returns use existing Delivered/window
eligibility, stable line identities, partial quantities, backend financial
allocation, request/recovery journal and status transitions. Unknown submissions
are recovered by explicit GET only. Refund projections distinguish estimated,
approved and simulated completed amounts; no money is moved. Buy Again has no UI.

Shared account routes admit a single validated catalogue source and only their
appropriate UUID identity (`orderId` or `returnId`). Unknown/duplicate/conflicting
metadata fails before protected rendering. Operator delivery/refund simulation
stays in the private isolated launcher, never customer endpoints or controls.

ProductCard owns its media/body/actions, responsive variants and design tokens.
Full-grid rows have an independent fallback; Listing's optional subgrid variable
aligns collection rows only. Related Products and Wishlist reuse the same card;
the standalone browser audit must pass without loading Listing CSS.

Hosted APIs and real operations remain disabled. On 2026-12-27, local commit and
normal push of `feature/phase-7-account` were authorized. No merge into main,
force-push, deployment or Phase 8 is authorized; earlier permission records below
are historical.

## Phase 6 assembly (manually accepted on 2026-12-26)

The completed checkout, independent Buy Now, test payment, confirmation and
subsequent presentation/validation/reconciliation refinements received manual
visual and functional acceptance. Local commit on `feature/phase-6-checkout`
is authorized. This closes Phase 6 only: hosted APIs, real payments/SMS,
push/deployment and Phase 7 remain disabled or unauthorized. Both original
repositories stay unchanged; final migration-closure regression remains deferred.

`checkout-controller.ts` adapts the pinned EDS order-context orchestration without
authored DOM discovery or block lifecycle. One runtime owns its cached publication,
source/route/customer guards, section registration, coalesced preparation and
payment workflow. Checkout mounts editable contact/address/shipping/summary
sections; Payment uses a read-only contact/delivery summary with the same geography
readiness registrations and no duplicate editable sections. Optional billing
shares the address schema. Edit/Back retain the validated purchase intent and
existing durable draft. Payment displays the runtime's authoritative formatted
total in one primary action; it does not calculate prices or add amounts to
submission inputs. Simulation controls are test-only and default collapsed;
recovery controls appear only for actual pending/uncertain evidence.
React owns only temporary
interaction/field-validation state. The boundary permits submission only in the
approved localhost runtime and after complete draft/section/finance readiness.

Independent Buy Now projects one validated URL purchase intent through existing
cart/order selectors. It does not publish a replacement cart. Coupon validation
uses that same selection through the existing preferences commands. Regular
account-cart payment retains full-cart revision, identity and reservation checks;
Buy Now uses a distinct owned localhost endpoint and recovery namespace. Success
requires an authoritative owned order. Account-cart cleanup is transactional on
the backend and followed by controller refresh; Buy Now leaves all cart items
untouched. Uncertain operations are recovered by GET, never mutation replay.

The Location Service singleton now reads owned same-origin geography responses;
its validator/cache and independent injectable provider factory remain reusable.
The bundle contains complete supported IN/US state coverage and explicit city
results, not legacy sample options. Provider reads occur only during explicit
preparation. Payment credentials remain ephemeral presentation-only fictional
inputs and never enter state, transport, storage or diagnostics.

The owned localhost extension and explicit simulated provider preserve the pinned
backend and SQLite contracts. Default provider rejection and production API-off
policy remain intact. Phase 6 approval does not authorize hosted activation,
original-repository changes, push or deployment. Earlier deferred-feature statements
below describe the accepted Phase 5 baseline, not the Phase 6 implementation.

Status: Gate 4H accepted; Phase 5 implementation and subsequent commerce refinements
received manual visual acceptance on 2026-12-25. Phase 6 and all follow-up
refinements received manual visual and functional acceptance on 2026-12-26.
Local closure commit approved; final
migration-closure regression remains deferred. This document records the current
architecture, not permission to implement the next phase. See the
[migration tracker](MIGRATION.md) for validation results, limitations and the
proposed dependency sequence; the [README](../README.md) contains detailed
runtime and enrichment contracts.

Historical Phase 5 boundary: Phase 5 was visually accepted on
`feature/phase-5-commerce`; its approval authorized local review/commit, not
pushing, deployment, hosted customer API activation or Phase 6 at that milestone.
Shared authentication/account destinations accept only
validated catalogue source metadata (and authentication's safe `returnTo`).
Unknown, duplicate and conflicting metadata is rejected before feature rendering.
Source-less direct entry retains DummyJSON; links from Local explicitly preserve
Local, including untagged account return destinations. Existing return-request
identity-query contracts are unchanged. Exact API origins now live in a lightweight
module, re-exported by platform configuration, to avoid a native-module cycle
between routing, account validation and customer HTTP configuration.

Authentication fields reuse the pinned validator and shared FormFields/Button
presentation. The runtime captures the one-use reset capability outside React;
URL fragments are scrubbed early, route departure/pagehide/disposal retire it, and
no storage or logs receive it. Session commands and confirmation remain controller
owned. Header links consume authoritative snapshots rather than fetching sessions.
Authentication mode links use React Router and retain the single document runtime.

Cart's cached publication adapter projects existing `selectOrder` output and owns
preference initialization/coupon-expiry listeners outside React. It is not a new
business store. CartLine/SavedForLater/OrderSummary render selector-derived models
and invoke existing controller/state commands. Checkout remains disabled.

Wishlist imports the pinned selector/config/sharing closure and reuses the full
ProductCard. The route entry retires drafts, sharing and pending feedback with its
auth/commerce scope. Search/sort are local presentation criteria; authorization,
prices and mutation capabilities remain selector owned. Shared commerce interaction
presentation reuses the existing coordinator, reports confirmed outcomes only,
deduplicates authoritative status, and restores retired-control focus only when
the user has not moved elsewhere. The accepted shared toast provider replaces EDS
DOM toast mounting; isolated views retain inline status without the provider.

The isolated test-only mount uses the actual App/createRuntime injection boundary
with explicit exact-origin configuration and synthetic catalogue/rates. Existing
customer transports retain native cookies, CSRF and recovery. It does not alter
production configuration, expose reset delivery or introduce a production test
backdoor. Temporary pinned archives/database/results are excluded from Git/lint/
type discovery and cleaned after owned backend shutdown.

The separately approved `dev:manual` launcher prepares full Local/DummyJSON
catalogues with the existing normalizers, missing-only enrichment, validated
Frankfurter rates and owned coupon definitions. One frozen, hashed input bundle
is injected into both the archived backend and development presentation runtime;
customer requests cannot supply or replace the backend bundle. Backend outbound
fetch/payment submission remain blocked. Local stock stays unverified, quotes
retain their original expiry, and automated harness defaults remain synthetic.
See the README for startup, lifetime and acceptance verification.

Product collections share the product-commerce presentation adapter, which calls
existing eligibility/capacity selectors and commerce controller commands rather
than implementing stock or persistence rules. PDP keeps variant-scoped interaction
retirement; Related Products receives controlled actions. Header indicators derive
from authoritative app publications, not optimistic local counters. Runtime
reconciliation joins an in-flight activation; explicit retry remains available
only for genuine guest writer contention after the other tab releases its lease.
State-owned guest activation resumes the existing hydration path before subsequent
writes, enabling its existing persistence guard without another storage mechanism.
The layout owns a presentation-only toast provider scoped to authentication,
commerce owner and source. Existing interaction results determine success,
warning or failure; retired/no-change operations do not manufacture success.
CommerceStatus retains recovery controls while avoiding duplicate operation
announcements. Cart's controlled QuantityStepper uses existing capacity/policy
selectors and quantity commands, never optimistic quantities. CheckoutProgress
requires explicit completed steps and exposes no unavailable-stage navigation.

## Ownership and communication

| Layer | Responsibility | Must not own |
| --- | --- | --- |
| `src/app/runtime` | One document runtime, injected services, owned validated configuration, Router/access adapters and disposal | Feature markup or a second business store |
| `src/domain/controllers` | Workflow commands, ownership/epoch/revision checks, cancellation and recovery coordination | React rendering or EDS block registration |
| `src/domain/services` | Catalogue normalization, enrichment, transport, pricing and persistence | Component state or route-local DOM |
| `src/domain/state` | Immutable authoritative snapshots and publication | UI presentation drafts |
| `src/domain/selectors` | Derived business values, variant/cart eligibility and existing finance rules | Network requests or React subscriptions |
| `src/hooks` | Stable `useSyncExternalStore` integration | Mirrored business state |
| `src/features` | Route composition, controlled presentation and local interaction lifecycle | Reimplemented domain policies |
| `src/components` | Independently styled reusable views with explicit props/callbacks | Catalogue fetching, runtime initialization or commerce authority |

Create/start the runtime outside React. Route transitions must not recreate it.
Use the existing app/auth/commerce/pricing hooks and cached publication adapters.
Subscriptions, Event Bus listeners, media listeners, observers, timers and pending
asynchronous completions must retire with their owner, including Strict Mode
replay. Event Bus facts do not replace authoritative state publications.
Keep reusable JavaScript/declarations alongside strict TypeScript; do not add a
state library or migrate working algorithms merely for consistency.

## Form validation standard

All current and future forms (including Account) use the shared
`useFieldValidation` presentation hook with existing schema/domain validation
results. Untouched fields have no visible errors before submission. Blur marks
only that field touched; subsequent changes immediately update touched errors,
including dependent fields. Every submission reveals all applicable errors and
focuses the first enabled invalid control after React commits the messages.
Payment method and UPI option changes reset irrelevant validation state.

`FormFields` retains labels, required asterisks, native required attributes and
error descriptions. Native review rating/textarea and private OTP controls use
the same lifecycle with their existing constraints. Server errors stay separate;
client presentation never weakens validation, ownership or submission guards.
Components own only touched/submission state, not a second business store.

## Order confirmation presentation

The page retains the existing owned-order loading and reconciliation controller.
Its isolated presentation uses the pinned EDS confirmation hierarchy with shared
four-stage CheckoutProgress, StateIcon, ProductImage, Button and Toast components.
An owned SCSS Module restores the 3:2 desktop layout, mobile stacking, green
success marker, reduced-motion-safe one-shot confetti and purple historical total.

Names, images, quantities, unit prices, line totals, fulfillment and completion
time come from the confirmed snapshot; historical money is formatted, not
recalculated. Shipping labels do not imply an estimated arrival date: the snapshot
has no delivery estimate, so the UI explicitly reports it unavailable. COD remains
distinct from simulated paid confirmation. Only actual controller errors show
reconciliation/retry feedback. The outlined View Order Details action is disabled
until Phase 7 implements its destination; Continue Shopping stays source-aware.

Confirmation loads are coalesced per route/owner to avoid racing recovery-ticket
acknowledgement. Once an account-cart ticket is gone, confirmation refreshes the
server cart through the existing commerce GET instead of falling back to legacy
purchased-line cleanup. The backend already reconciles purchases transactionally.
Existing tickets still require ownership/submission/order binding before retirement;
Buy Now never modifies cart lines. Genuine refresh failures render a compact
notification, not a large synchronization panel. Reload recovery never submits
payment; unresolved tickets retain their existing GET-only recovery contracts.

## Product composition

- Discovery resolves products, ordered comparison selections and shared pricing
  from existing snapshots. Filters call existing state commands; search drafts,
  page windows, layout and overlays are presentation state.
- Comparison uses the same price projection and source-aware product URL utility.
  Product/group/label header associations remain explicit in its semantic table.
  Shared field-scoped disclosure presentation labels only applied sample content.
- Each PDP route identity owns one Product Detail Context. Gallery, Information,
  Actions, Tabs and Related Products consume the same effective-product snapshot.
  `ProductVariants` is controlled presentation, not a variant engine or store.
- Gallery tracks image readiness by actual source, retaining valid readiness for
  reselected/shared media while rejecting retired events. Native Dialog owns
  modal coordination, scroll locking and focus restoration.
- Reviews preserve the reused validation and source/product storage contract.
  Local submissions do not modify catalogue ratings or counts.
- Related Products uses the existing exact-category selector and shared ProductCard.
  ProductCard owns full/grid/list/summary presentation and needs Router, not the
  application runtime or Listing styles. Collections supply layout tracks only.

Source-authoritative missing-only enrichment stays in the shared loader,
adapters, validator and normalizer. Product-specific content remains centralized
in JSON. Preserve explicit empties, zero/false, key order, field-scoped origins
and variant attribution cleanup. React never looks up enrichment or branches on
catalogue provider. Missing data remains factual.

## Styling and visual reference

Gate 4H's TechStore design language is an explicitly approved departure from
strict EDS visual parity. The accepted TechStore baseline governs future visual
development; pinned EDS remains the reference for migrated behavior, source
contracts and unmodified geometry. Inspect the reference before migrating another
feature, document intentional differences, and obtain manual visual acceptance.
Do not copy block lifecycle, DOM registry, metadata or authored HTML dependencies.

All owned component styles use `*.module.scss`. Global SCSS is limited to tokens,
local fonts and base/accessibility rules. Sass 1.109.0 is a development dependency,
compatible with Vite's Sass 1.x integration; no runtime styling dependency or Vite
plugin was introduced. Both application and Storybook import the same globals.

Use `@use` and `@forward` through `src/styles/_index.scss`; its breakpoint/icon
helpers emit no global CSS. Design tokens remain CSS custom properties. Existing
breakpoints are 450px cards, 480px specifications, 600px carousel, 900px tablet,
1065px Discovery and 1100px desktop PDP. Preserve component isolation, shallow
selectors and shared controls instead of copied markup/styles. Source geometry
may contain deliberate fixed dimensions. Extend this shared system rather than
introducing feature-local palettes, control families or animation conventions.

The approved PDP has one H1: above Gallery below 900px, inside Information from
900px. At 1100px, Gallery/Information/Actions span 5/4/3 tracks and Tabs/Related
span 8/4 tracks, including their gutters. Applied chips belong at the bottom of
Filters. Pagination, Gallery, Viewer and Related Products reuse accessible arrow
controls; Expand is an image overlay.

## Security, data and commerce boundaries

Keep one catalogue source per document. Source changes require a reload.
INR display and canonical USD filtering retain existing shared finance contracts;
unavailable rates/prices fail closed. Do not change discount, stock, ratings,
variant or commerce policy during styling work.

Customer APIs default off. The only existing development opt-in is the exact
`http://localhost:4191` frontend to `http://localhost:3003` customer service.
Never infer anonymous identity from unavailable authentication. Credentials,
CSRF, exact origins, ownership, idempotency, revisions and GET-only uncertain
operation recovery stay in existing domain services/controllers.

Unsupported modern-SKU purchasing remains disabled. Buy Now and simulated payment
submission are enabled only in approved localhost Phase 6 with complete
order-context/recovery assembly. Default and hosted runtimes remain blocked.
The image CSP adds only `https://cdn.dummyjson.com` to self/data images; no wildcard,
lookalike origin or unrelated directive relaxation is allowed. Diagnostics stay
outside storefront routes in an isolated developer story.

Frontend code/config/assets have no EDS/DA.live runtime dependency. Backend EDS
currency authority and pinned shared-module packaging remain separate, unchanged
dependencies; future hosted compatibility requires its own approval.

## Mandatory acceptance for every future gate

1. Demonstrate consistency with the accepted TechStore design baseline using
   equivalent data, states and viewports; retain migrated behavior and document
   approved EDS differences. Gate 4H received manual visual acceptance on
   2026-12-24; every future UI gate still requires its own explicit acceptance.
   Functional success alone is not visual acceptance.
2. Use component-owned SCSS Modules, existing tokens/icons and modern Sass
   helpers. Build both Vite and Storybook successfully.
3. Preserve semantic relationships, accessible names, keyboard navigation, focus
   restoration, dialogs, touch targets, responsive containment, reduced motion
   and forced-color safeguards. Test errors, loading and unavailable states.
4. Preserve existing assertions and native/domain coverage; add focused behavioral
   regressions and isolated synthetic stories. Run complete native, React,
   serial fresh-server Playwright, lint, types and both builds before gate closure.
   Never increase timeouts or weaken assertions merely to pass.
5. Validate both sources, pricing/source isolation, lifecycle cleanup and no
   unexpected requests. Storybook must never call customer or hosted APIs.
6. Verify working/staged provenance and original-repository integrity, exclude
   generated/private data and obtain explicit manual visual approval for UI gates.
   Approval to implement is not permission to commit, push, deploy or activate APIs.
   Hash exact staged bytes after Git attributes are applied: raw upstream snapshots
   retain their bytes, while owned/adapted text follows canonical LF. Confirm
   newline-only differences before normalizing or refreshing destination hashes.

## TechStore interaction design system (Gate 4H)

This is mandatory for all future phases, including authentication, Cart, Wishlist,
Checkout, Payments, Orders and Account. These standards do not implement or
authorize those features. Gate 4H uses only React and native CSS/Sass; no dependency
or customer capability is added.

### Shared foundations

- `tokens.scss` owns semantic colors, typography, 4px spacing scale, radii,
  elevation, control/icon dimensions and CSS motion variables. Preserve legacy
  aliases. Purple remains the brand/action/selection color; use subtle neutral
  borders and restrained hover/overlay elevation rather than extra shadows.
- `_motion.scss`, exported through `_index.scss`, supplies shared control feedback
  and content handoff mixins without emitting duplicate global CSS. Durations are
  instant 100ms, fast 150ms, normal 250ms and slow 350ms. Interaction, entrance and
  exit easing are named tokens. The loading pulse has its own restrained cycle.
- Button remains the only general button/icon-button implementation. Controlled
  status is additive to its existing loading API; loading or disabled always
  prevents activation. A reserved status slot avoids success-icon width changes.
  Callers own result semantics, announcements and any brief confirmation lifetime.
- Tabs and SegmentedControl share SelectionControl's presentation, not semantics.
  Tabs expose linked IDs/panels with manual native-button activation, roving focus
  and Left/Right/Home/End navigation. Segmented controls retain pressed buttons.
  The local indicator measures only its group/active choice on selection or
  resize. It does not subscribe to business stores or run an animation-frame loop.
  Wrapped-row changes snap instead of gliding diagonally.
- Skeleton is decorative; its owning region supplies the meaningful loading
  announcement. ProductCardSkeleton reuses card layout classes. The PDP skeleton
  uses the same article shell, gallery aspect ratio, responsive tracks and related
  summary presentation as ready content. Unknown copy length is not fabricated.
- StateIcon owns fixed-size decorative heart, menu/close and chevron layers.
  Accessible names/pressed/expanded semantics belong to the actual control,
  never to the animated spans.

### Pattern usage and exclusions

| Pattern | Use | Do not use |
| --- | --- | --- |
| Tap & Pill Glide | Tabs and small mutually exclusive segmented choices | Navigation that does not select a local view; animated keyboard focus; large grids |
| Skeleton Handoff | Genuine initial catalogue/PDP/media loading, including the related region of a loading PDP | Empty/error/unavailable states; filtering/sorting already-loaded products; artificial minimum waits |
| Pause to Confirm Success | Brief checkmark after an existing operation returns confirmed success | Optimistic/uncertain/rejected outcomes; enabling disabled commerce; implying browser reviews were published |
| Crossfade Icons with Blur | Meaningful decorative selected/menu/disclosure/status changes, with at most the shared subtle icon blur | Text, focus indicators, whole panels, constant idle animation |
| Press Feedback | Native enabled controls using shared feedback; keep keyboard focus distinct | Disabled actions, essential information revealed only on press, layout-changing dimensions |
| Progressive Reveal | Native dialogs, sheets, mobile navigation and facet popovers | Replacing focus/scroll/dismissal ownership with animation state; delaying teardown until an event fires |
| Hover Feedback | Pointer-capable controls/cards with theme-aligned color/border/elevation | Layout shifts, hover-only actions, indiscriminate card translation |
| Layout Transitions | Small selection indicators and local opacity handoffs; existing accessible carousel scrolling | Staggered/reordered product grids, forced scroll resets, duplicated old/new focusable trees |

Ready content replaces skeletons immediately; only decorative opacity eases.
Skeleton pulses start after the slow-motion interval to avoid unnecessary flashes.
Missing/broken media keeps its factual fallback. Price availability and formatted
amounts remain selector/service-owned, never inferred from skeleton completion.
The current review operation is synchronous browser storage: do not fake a pending
phase. Its 900ms confirmation timer is presentation-only, resets on another result,
and cleans up on unmount. Storage rejection preserves drafts and visible errors.
Future asynchronous operations may supply pending/success/error only from their
existing controller result; uncertain results retain existing recovery messaging.

Native modal ownership, focus restoration and exact scroll-lock cleanup remain
immediate on dismissal/unmount. CSS display/overlay transitions progressively
enhance entry/exit without extending business/component lifetimes. Unsupported
engines may close immediately. Use only a small opacity/translation reveal;
avoid movement of full page layouts. Reduced motion removes decorative movement,
blur, pulses and smooth scrolling; forced colors retain borders/selection cues.

### Required acceptance

Public primitives have isolated synthetic stories. Each new feature must cover
its meaningful loading, empty, error, pending, success and disabled states, not
manufacture inapplicable states. Test keyboard operation, touch targets, responsive
containment, reduced motion, forced colors and owner cleanup. Keep domain state
single-owned and presentation state local.

Validate Local and DummyJSON at 320, 360, 375, 600, 768, 900, 1024, 1064, 1065,
1100, 1280, 1440 and 1600px, plus affected short-height/breakpoint edges. Capture
matched before/after evidence and real interaction recordings with synthetic
data. Check layout shifts and animation performance rather than assuming that a
functional pass establishes visual quality. Full regression/build/provenance
checks and explicit manual visual acceptance remain required before gate closure.
