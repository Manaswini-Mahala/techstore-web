# Standalone storefront architecture

Status: Gate 4G accepted on 2026-12-24. This document records the current
architecture, not permission to implement the next phase. See the
[migration tracker](MIGRATION.md) for validation results, limitations and the
proposed dependency sequence; the [README](../README.md) contains detailed
runtime and enrichment contracts.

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

The pinned EDS frontend is the visual and interaction source of truth for migrated
features. Inspect its actual markup, CSS, icons, tokens and breakpoint behavior
before implementing a corresponding React view. Do not copy its block lifecycle,
DOM registry, metadata or authored HTML runtime dependencies.

All owned component styles use `*.module.scss`. Global SCSS is limited to tokens,
local fonts and base/accessibility rules. Sass 1.109.0 is a development dependency,
compatible with Vite's Sass 1.x integration; no runtime styling dependency or Vite
plugin was introduced. Both application and Storybook import the same globals.

Use `@use` and `@forward` through `src/styles/_index.scss`; its breakpoint/icon
helpers emit no global CSS. Design tokens remain CSS custom properties. Existing
breakpoints are 450px cards, 480px specifications, 600px carousel, 900px tablet,
1065px Discovery and 1100px desktop PDP. Preserve component isolation, shallow
selectors and shared controls instead of copied markup/styles. Source geometry
may contain deliberate fixed dimensions; do not invent a new design system.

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

Buy Now, unsupported modern-SKU purchasing and payment submission remain disabled.
Checkout remains `canSubmit: false` until separately approved complete assembly.
The image CSP adds only `https://cdn.dummyjson.com` to self/data images; no wildcard,
lookalike origin or unrelated directive relaxation is allowed. Diagnostics stay
outside storefront routes in an isolated developer story.

Frontend code/config/assets have no EDS/DA.live runtime dependency. Backend EDS
currency authority and pinned shared-module packaging remain separate, unchanged
dependencies; future hosted compatibility requires its own approval.

## Mandatory acceptance for every future gate

1. Demonstrate visual and interaction parity with the pinned EDS implementation
   using equivalent data, states and viewports; document approved differences.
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
