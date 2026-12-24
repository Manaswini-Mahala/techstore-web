# Migration tracker and next-phase proposal

Gate 4H and the pending storefront content improvements received manual visual
acceptance and commit/push/publication approval on 2026-12-24. Gate 4H is
**complete and live**: automated validation and hosted release verification passed.
Phase 5 stays paused.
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
| 4G: integration, regression and EDS visual parity | Closed at `462db17fe4aa54eb1948d86ea105f19105a47301` | Functional fixes, visual/SCSS migration and manual acceptance |
| Static discovery deployment | Live on Cloudflare Pages | Deployment preparation baseline `8d891206c980736578daaa7e5761bf94511c5a9b`; live smoke passed |
| Responsive Header and mobile Sort/Filter | **Complete; manually approved and live** | `c1904ef3b9eb72f6db1a73d6739ed0c70460daf5` pushed to `main`; hosted smoke and 26 responsive checks passed |
| Storefront copy and internal navigation | **Complete; manually approved and live** | Released with Gate 4H at `0bd689cee5d5d798c85a0341f1f9a3b69d8fbb9e`; internal catalogue stays directly accessible |
| 4H-B through 4H-D: shared TechStore visual/motion system | **Complete; manually accepted** | Approved departure from strict EDS visual parity; reusable tokens/primitives and storefront integration |
| 4H-E: regression, evidence and acceptance | **Complete; manually accepted and live** | `0bd689cee5d5d798c85a0341f1f9a3b69d8fbb9e` pushed to `main`; Cloudflare check, asset parity and both-source hosted smoke verified |
| 5A: authentication and commerce assessment | **Prior read-only assessment retained; Phase 5 paused** | Source routing, isolated integration and EDS presentation decisions remain open; not closed |
| 5B-5F: authentication, Cart, Saved for Later and Wishlist | **Not started; implementation approval required** | Customer-entry and commerce presentation over existing contracts |
| Later: checkout, payment and confirmation | Deferred | Full order context, section lifecycle and recovery before any submission |
| Later: profile, saved addresses, orders/Buy Again, returns/refunds | Deferred | Existing backend/domain contracts plus separately approved feature UI |
| Later: AI recommendation and remaining shell/content parity | Deferred | Reuse only actual upstream behavior; do not label placeholders as complete |
| Hosted customer API compatibility / activation | Separate approval | Exact origins, cookies, reset destinations, trusted configuration and both storefronts |

The remaining-work ordering is retained: authentication/cart precede checkout and
payment recovery assembly. The numbered Phase 5 gates below are a proposal, not
previously implemented work. Account/address prerequisites may be pulled forward
only through an explicitly approved checkout plan.

## Gate 4H implementation and validation record

The user approved the read-only assessment, native CSS/Sass implementation,
intentional evolution beyond strict EDS visual parity, and preservation of the
existing working tree. This gate establishes TechStore's shared visual language;
it does not reopen authentication/commerce or change API, catalogue, pricing,
enrichment, source-locking or purchasing contracts.

### Implemented foundation

- Extend existing purple visual tokens with subtle boundaries/elevation and
  shared 100/150/250/350ms motion durations, explicit easing and control/handoff
  mixins. Reduced-motion suppresses decorative travel, press scaling, blur and
  skeleton animation.
- Extend the existing Button with controlled idle/pending/success/error states
  and preserve disabled/loading precedence. Keep native Dialog lifecycle,
  exclusivity, scroll locking and focus cleanup authoritative over CSS reveal.
- Share semantic manual-activation Tabs and pressed-button SegmentedControl
  through one measured presentation. Use fixed-size StateIcon layers and
  decorative Skeleton building blocks; no second Button/Dialog implementation.
- Integrate listing grid/list, PDP tabs, browser-only review confirmation, menu
  and wishlist icons, hover/press, layout-matched loading and immediate handoff.
  Do not animate entire grids, delay ready content or enable commerce operations.
- Anchor desktop View All popovers partially over their filter section; use a
  compact search, accessible X, aligned counts/columns and a fixed header above
  scrolling options. Keep alphabetical column flow and mobile behavior.
- Make future phase requirements permanent in contributor and architecture
  documentation, including when not to animate and required isolated state stories.

### Final automated results

| Check | Result |
| --- | --- |
| Native Node domain suite | 780 passed |
| React/integration | 141 passed, 22 files |
| Complete serial Playwright | 167 passed |
| ESLint / TypeScript | Passed |
| Production / isolated Storybook builds | Passed; 129 stories |
| Reuse snapshots | 269: 135 unchanged, 134 adapted |
| Both sources at all 13 established widths | 52 Listing/PDP after captures; no horizontal overflow |
| Delayed loading at 375/900/1280px, both sources, Listing/PDP | 12 cases; CLS 0 to 0.0021, under 0.1 |

The browser run preserved and explicitly reused the verified checkout-owned dev
server with customer APIs disabled; it owned fresh production-preview and
Storybook servers. Focus, native dialog cleanup/reopening, Escape, filter
semantics, keyboard selection, reduced motion and disabled-commerce assertions
remain intact. Added regression checks cover actual indicator movement,
controlled confirmed outcomes, icon/press geometry, stationary popup headers and
unclipped related-product skeletons. Initial regression failures were corrected
before the final full passing run; assertions/timeouts were not relaxed.
A subsequent loading-only toolbar token correction passed seven targeted
motion/responsive/skeleton browser checks and all 12 repeated handoff cases.
All 95 referenced shared design tokens resolve to definitions.

An instrumented shared-host Chromium sample recorded 16.7ms median frames across
listing, PDP and mobile navigation. PDP/mobile p95 was at most 16.8ms; listing
p95 was 33.3ms with two 51/57ms long tasks during layout changes. The retained
trace is diagnostic evidence, not a device frame-rate or zero-jank guarantee.
Reduced-motion checks confirmed no press scaling or reveal travel.

The external review package includes 56 before/56 after screenshots (52 route
captures plus four filter states per phase), 12 loading captures, three short
WebM recordings with complete scripts, and measured loading results. Screenshots
use matching synthetic catalogue/FX fixtures; recordings identify isolated
fixtures and also show actual local-storefront handoff/tabs. Review recording
uses isolated in-memory storage, not a customer's saved reviews. Videos show
X dismissal; native Escape/keyboard behavior is verified by the browser suite.
Capture scripts use the visible Integrated Browser viewport rather than hidden
viewport emulation. No image/recording is a claim of whole-page pixel identity,
cross-browser compatibility or actual customer/API behavior.

### Integrity and acceptance boundary

The 27 pre-existing modified files were captured as a separate patch before 4H;
the review evidence distinguishes that baseline from the Gate 4H-only patch.
No domain/data, customer API, dependency manifest/lockfile, original source
repository or pinned source hashes were changed by this gate. Two additional
adapted provenance entries track extracted tab/heart presentation. All unchanged
snapshots retain their upstream bytes. Production JS is 636.12 kB / 193.24 kB gzip;
CSS is 62.98 kB / 10.99 kB gzip. Existing chunk warnings remain.
The Integrated Browser's missing video encoder was installed only as a local
Playwright helper; no application dependency or system setting was changed.

Manual visual acceptance was approved on **2026-12-24**, including the pending
content improvements. Review, commit, push to `main` and validation of Cloudflare
publication were explicitly authorized. Hosted verification passed as recorded
below; customer APIs remain disabled and Phase 5 stays paused.

### Release and hosted closure (2026-12-24)

The approved implementation and pending content improvements were committed as
[`0bd689cee5d5d798c85a0341f1f9a3b69d8fbb9e`](https://github.com/Manaswini-Mahala/techstore-web/commit/0bd689cee5d5d798c85a0341f1f9a3b69d8fbb9e)
and pushed normally to `main`. The reviewed scope contains exactly 73 files:
54 Gate 4H paths (including eight shared with the prior copy work) and 19
pre-existing-only paths. An isolated Git index reconstructed the accepted
baseline/4H patches to verify source bytes before staging. All 269 staged
provenance blobs passed; dependency manifests, domain/data, public assets,
customer API configuration and both pinned original repositories were unchanged.

Cloudflare's official GitHub App
[reported deployment success](https://github.com/Manaswini-Mahala/techstore-web/runs/159404678358)
for that exact Git SHA at **11:29:16 UTC**. The independently read deployment
identifier is `55afcdcc-3043-4f91-a660-7565ca7f4bc3`.
The production alias **https://techstore-web.pages.dev/** serves the exact
validated `index-DqQjkCHu.js` and `index-DkCAxBPr.css` bytes, verified by SHA-256.
This release verifies Git/deployment metadata as well as served asset parity;
earlier publication records retain their narrower historical evidence.

| Read-only hosted Chromium verification | Result |
| --- | --- |
| Local and DummyJSON Listing/PDP at all 13 widths | 52 responsive states passed; no horizontal overflow |
| Direct PDP refresh | Both sources at 375px and 1280px passed |
| Desktop discovery | Grid/List, overlapping facet popup, compact search, stationary header, alphabetic headings and selection/Escape restoration passed |
| Mobile discovery/navigation | Equal-width Sort/Filters, fullscreen filters, Tab containment, Escape/focus/scroll restoration and menu lifecycle passed |
| PDP interactions | Manual keyboard tabs, image-viewer dismissal/focus restoration, reduced-motion suppression and history navigation passed |
| Pricing and distributed assets | INR ready; product images decoded; all four fonts and 30 shipped SVG icons decoded in both contexts |
| Disabled operations/protected routes | PDP cart, wishlist and Buy Now disabled; account/checkout/payment unavailable without customer requests |
| Missing static paths / notices | Six genuine directory/nested 404s; notices returned 200 and matched the distribution |
| Runtime/network | No unexpected requests, page errors, CSP violations or WebSockets |

The enforced CSP is delivered by the built document's meta tag, not an HTTP CSP
response header. It retains exact public provider/image origins and no localhost,
WebSocket, wildcard or customer allowance. The four protected-route console
messages are the existing `Protected session verification unavailable.`
fail-closed diagnostic; they are retained and distinguished from unexpected
errors. The live harness initially misclassified that known message, then passed
after its exact text and protected-route scope were verified against unchanged
domain code. No application change or weakened network guard was needed.

Live checks used fresh contexts and real GET-only public provider traffic, with
no review submissions, customer operations, backend/dashboard configuration or
original-repository changes. Evidence/scripts remain outside Git. Chromium-only
coverage, provider availability and existing bundle-size/performance limitations
remain; publication does not authorize Phase 5 or customer API activation.

## Gate 4G closure record (historical)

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
  Both are unchanged and clean. At Gate 4G closure, standalone had no configured
  remotes and no push/deployment was included. The subsequent user-confirmed
  static deployment is recorded below.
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

## Cloudflare Pages deployment milestone

The user confirmed successful deployment of the public discovery application at
**https://techstore-web.pages.dev/** on **2026-12-24**. Local deployment preparations
were committed as `8d891206c980736578daaa7e5761bf94511c5a9b`.
The initial hosted smoke found the index byte-identical to the prepared production index. This checks
served build content, not an independently queried Cloudflare deployment ID/Git SHA.
Settings and licence notices remain documented in [DEPLOYMENT.md](DEPLOYMENT.md).

| Read-only live validation | Result |
| --- | --- |
| Local and DummyJSON at 375px and 1280px | Four Chromium journeys passed; 16 page checkpoints plus back/forward navigation |
| Listing, source-aware PDP links, direct entry and refresh | Passed for both sources; additional direct products P001 / 81 |
| INR and live public providers | Listing/PDP/refresh prices consistent; real currency responses and decoded product images |
| Local fonts and responsive containment | Loaded; no horizontal overflow in tested viewports |
| Disabled commerce and customer APIs | Cart/Wishlist/Buy Now disabled; zero customer API requests |
| Production security/network behavior | No page errors, CSP violations, WebSockets or unexpected requests |
| Missing static assets | Three actual Cloudflare 404s under assets, fonts and nested icons |
| Third-party notices | Hosted response 200 with Apache licence terms |

Fresh browser contexts and a GET-only public-origin allowlist prevented customer
mutations. No customer data, Railway endpoints, remote configuration or deployment
operations were accessed. Hosted smoke uses real public providers, unlike the
synthetic full-suite baseline. It is not a replacement for full regression or
cross-browser/manual acceptance.

Deployment preparations previously passed 780 native and 136 React/integration
tests (the 125 Gate 4G cases plus 11 deployment cases), lint, types and both builds.
That is historical implementation validation, not a new full-suite run for these
documentation changes.

## Responsive presentation follow-up

The Header/mobile Sort and Filter correction received **manual visual acceptance
and authorization to commit/push on 2026-12-24**. It is a presentation-only release,
not Phase 5 implementation or a new feature gate. Publication and hosted
verification are complete and recorded below.

- `StoreHeader` owns EDS-referenced desktop alignment, typography/gutters and
  purple hover/active/focus states. The 900px hamburger transition uses the
  existing native fullscreen Dialog for focus trapping, Escape, scrolling and
  route/resize cleanup. Sticky mobile positioning avoids an EDS spacer. Existing
  routes, active links and cross-source document reload behavior are preserved.
- `DiscoveryMobileActions` provides two exactly equal Sort/Filter controls with
  themed icons and a subtle separator. Its radio sheet uses the existing sort
  constants and command; the existing Filter dialog is unchanged. Applied-chip
  projection is shared for filter counts, including explicit zero USD bounds.
  The page retains one overlay owner and unchanged desktop behavior at 1065px.
- Component-scoped bar dimensions reserve matching content space, including
  safe-area padding and the existing comparison action stacked above it.
  Two missing Sort/Filter SVG glyphs use the established icon format/mask helper;
  existing laptop, close, arrow and hamburger conventions are reused.
- No domain service/state, catalogue data, commerce capability, API flag, CSP,
  dependency or original repository was changed.

| Complete validation of the local implementation | Result |
| --- | --- |
| Native domain suite | 780 passed |
| React/integration suite | 137 passed, 21 files |
| Final serial Playwright suite | 160 passed |
| ESLint / TypeScript | Passed |
| Production / Storybook builds | Passed; 110 stories |
| Provenance | 267 snapshots: 135 unchanged / 132 adapted; 278 pinned references |

Both catalogues passed the 26 established viewport journeys at 320, 360, 375,
600, 768, 900, 1024, 1064, 1065, 1100, 1280, 1440 and 1600px. Additional coverage
checks menu keyboard/focus/route/resize behavior, source changes, controlled sort
selection, retained filters/comparison, zero USD bounds, safe-area simulation,
disabled actions and isolated responsive stories. Existing meaningful assertions
and timeout limits remain. The existing viewer focus-return test now explicitly
waits for the image-dependent return control to be enabled, rather than treating
an updated image URL as load completion; Gallery implementation is unchanged.

The original dev process had stale optimized dependencies (504 responses).
It was restarted with explicit permission and customer APIs forced off. Browser
validation reused that verified server with fresh managed preview/Storybook
servers. The replacement dev server remains available for manual review.

The supplied offline gallery contains 42 screenshots: eight actual-catalogue
captures from the local application, 26 deterministic synthetic viewport captures
and eight synthetic interaction states. Actual-catalogue captures include 464px
to match the supplied issue screenshot. The 32px safe-area case is simulated;
physical devices and Safari/Firefox remain unverified. Screenshots are review
artifacts outside Git, not application assets.

Production JS is 629.99 kB (191.62 kB gzip), CSS 55.34 kB (9.64 kB gzip).
Existing large-chunk warnings remain unsuppressed. The approved release includes
presentation, regression coverage, provenance and documentation only. No unfinished
Phase 5 implementation is included; both original repositories remain unchanged.

### Responsive publication and hosted acceptance

The approved 24-file release was committed and pushed to `main` as
`c1904ef3b9eb72f6db1a73d6739ed0c70460daf5`. It includes the previously requested
deployment milestone and read-only Gate 5A assessment documentation, but no
authentication, Cart, Wishlist or other Phase 5 implementation. This
documentation-only follow-up records the successful hosted verification.

The production site at **https://techstore-web.pages.dev/** serves the matching
production index, JavaScript, CSS, new Sort/Filter icons and Roboto font
byte-for-byte. The index SHA-256 is
`90db8604d8a7eef0195f61da1c770fca3573d7ec7cc2c1fd9d29deab22ed6aa4`;
the entry assets are `index-BSh3uNs-.js` and `index-C-wHK8Je.css`.
GitHub's status, check-run and deployment endpoints exposed no provider deployment
record for this commit. Verification therefore establishes served build content,
not an independently attested Cloudflare deployment ID/Git SHA.

| Read-only responsive release smoke | Result |
| --- | --- |
| Local / DummyJSON at 375px / 1280px | Four Chromium journeys; 26 functional checkpoints passed |
| Header and mobile actions | Purple desktop interaction; menu links/focus/Escape; equal Sort/Filter widths; retained sort, zero-USD filter count and comparison passed |
| PDP and public data | Listing navigation, direct new tab, refresh, back/forward, consistent INR and decoded images passed |
| Established responsive widths | 26 additional hosted checks across all 13 established widths and both sources; correct transitions and no horizontal overflow |
| Currency / catalogue providers | Real Frankfurter responses 200 for both sources; DummyJSON responses 200 only for its catalogue |
| Customer and commerce restrictions | Zero customer requests; Add to cart / Wishlist / Buy Now disabled; protected account route unavailable |
| Production network / CSP | Zero unexpected requests, page errors, unexpected console errors, CSP violations or WebSockets |
| Static routing / notices | Three directory-scoped missing assets returned 404; third-party notices returned 200 |

The four explicit protected-account checks each produced the existing
`Protected session verification unavailable.` console diagnostic. This API-off
behavior was asserted separately, not hidden or fixed; discovery and PDP emitted
no unexpected console errors. Fresh contexts used a GET-only public-origin
allowlist, with no customer credentials or mutations.

Release finalization reran lint, TypeScript, provenance and production build
checks. The already approved 780 native / 137 React / 160 browser baseline and
110 built stories were retained without repeating the expensive unchanged full
suite. Staged and committed verification covered all 267 snapshots / 278 pinned
references, 809 raw Git blob identities and 534 canonical attribute/EOL checks.
Only the two new original SVGs needed LF formatting during staged whitespace
review; application behavior and existing assertions did not change.

Four additional live screenshots were captured outside Git. Existing bundle
warnings, public-provider availability, Chromium-only automated coverage and
simulated rather than physical-device safe areas remain limitations. Both
original repositories remain clean at their pinned commits. Customer APIs remain
disabled and Phase 5 remains paused pending separate approval.

## Storefront copy follow-up

The separately requested copy refinement followed responsive publication and
received manual approval with Gate 4H on 2026-12-24. It is included in the
completed Gate 4H release at `0bd689cee5d5d798c85a0341f1f9a3b69d8fbb9e`;
hosted verification is recorded with that gate.

- Owned navigation exposes Products and My account only, on desktop and in the
  hamburger menu. `/local/`, source-specific PDP URLs and document-source locking
  remain unchanged; the internal catalogue is tested through direct entry.
  Removing its navigation link does not make the route private or access-controlled.
- Both catalogues share the same product-discovery heading and concise copy.
  Storefront instructions, comparison, variants, fallback pages and account
  unavailability no longer describe internal adapters, migration or route maps.
  Internal identifiers and developer-only diagnostics remain available outside
  customer-facing copy.
- Manufacturer-unverified sample notices remain scoped to actually applied
  content, with existing variant attribution cleanup. Product data, source
  precedence, ratings, pricing and review filtering are unchanged.
- Review copy explicitly states browser-only storage, no publication and no
  effect on product ratings. The action is named Save review rather than implying
  submission to a customer service. Storage errors still preserve drafts.
- Failed catalogue retries no longer expose provider-specific exceptions in
  storefront alerts. Details remain logged; the authoritative error state owns
  the customer message, with an explicit notification if failure occurs outside
  that state. Two source-specific regression cases retain retry/recovery checks.
- USD filter labels remain accurate for the existing USD-based filtering;
  displayed prices retain the existing INR authority. No domain/data modules,
  source routes, styles, dependencies, API capability or original repository
  are changed.

| Local validation | Result |
| --- | --- |
| Native domain tests | 780 passed |
| React/integration | 137 passed, 21 files |
| Serial Playwright | 162 passed, including two new retry/recovery cases |
| Source/viewport journeys | 26 passed across both catalogues and all 13 established widths |
| ESLint and TypeScript | Passed |
| Production and Storybook builds | Passed, 110 stories |
| Reuse snapshots / pinned upstream references | 267 / 278 verified |

Default fork-worker runs had intermittent timing failures on the shared host.
The complete React suite passed with one thread worker; no assertions or timeouts
were weakened. After clarifying that browser-only storage applies to **your**
reviews, all 10 affected component tests and both source-specific review browser
journeys passed again, and both builds were regenerated.

The 34 responsive screenshots (26 widths/source combinations plus eight mobile
interaction states) are retained outside Git for manual review. They use synthetic
catalogue fixtures, not hosted customer data. Existing bundle warnings remain;
no bundle optimization was included. Existing preview tabs need a full refresh
to reload the immutable runtime navigation configuration.

Customer APIs and commerce remain disabled. Phase 5 remains paused; this release
approval does not authorize authentication, commerce or hosted customer access.

## Gate 5A assessment and approval decisions

The prior read-only Gate 5A assessment is retained for future approval. Phase 5 is
paused. Authentication/Cart/Wishlist React screens remain placeholders; reusable
domain contracts already exist. No implementation, API activation or gate closure
is implied by this assessment or the responsive presentation release.

### Confirmed reuse and presentation boundaries

| Area | Inspected implementation and finding | Next implementation boundary |
| --- | --- | --- |
| Authentication | `src/domain/config/auth-forms.js`, `forms/auth-validation.js`, auth controller/service/state and reset bootstrap already provide validated forms, generic acknowledgments, session confirmation and uncertain-outcome handling | React controlled fields/status/focus only; replace upstream DOM rendering, not the auth state machine |
| Runtime and access | `src/app/runtime/create-runtime.ts`, RouterRuntime and existing external-store hooks own startup, session lifecycle, cancellation and immutable subscriptions | Reuse a single runtime; do not add component-level session fetches, auth stores or competing lifecycle listeners |
| Commerce | Existing commerce controller/service/lifecycle, cart/commerce selectors, persistence, coordination/recovery and `utils/commerce-interaction.js` cover owner/source epochs, revisions and mutation recovery | Render selectors and invoke commands; keep totals, stock, eligibility, merge and retry policy out of React |
| Wishlist | Upstream `scripts/selectors/wishlist-selectors.js`, `config/wishlist.js` and `utils/wishlist-sharing.js` are still missing locally | Import this bounded three-module closure with provenance/tests; reuse ProductCard and existing commerce capabilities |
| EDS presentation | Authentication block/view, Shopping Cart, Order Summary, Checkout Progress, Wishlist, Header, account navigation and access-status references inspected | Port their markup/interaction and responsive conventions to component-owned SCSS Modules, existing tokens/icons and synthetic stories |

Authentication uses the original 900px two-column transition, bounded form card,
48px controls and accessible validation/password/status behavior. Shopping Cart
has distinct below-600, 600-899 and 900px-up layouts; Wishlist changes at 600/1100px;
account navigation collapses below 900px. These are reference requirements, not
completed React parity. Matched synthetic auth/cart/wishlist EDS screenshots still
need capture before their respective implementation gates. The authentication
fixture's explicitly static test header is not a production Header baseline.

### Isolated backend evidence and limitations

Four existing pinned-backend test files passed **65 tests, zero failures/skips**:
`auth-http.test.mjs`, `password-reset.test.mjs`, `customer-commerce.test.mjs` and
`customer-commerce-http.test.mjs`. They ran from archived source snapshots with
synthetic customers, temporary SQLite, ephemeral loopback ports and blocked
outbound HTTP/fetch. Existing installed dependencies were reused read-only.
Neither original checkout, private database nor environment file was modified.

Coverage includes auth/session/CSRF/origin handling, registration/reset,
owner/source isolation, Cart/Wishlist/Saved operations, merge, revisions,
idempotency/recovery and SQLite concurrency. HTTP test cookie jars do **not**
establish Secure/SameSite/Partitioned browser behavior. Exact-origin local browser
integration remains an exit requirement for 5C, not a claimed result.

The original backend still imports pinned EDS frontend modules/data and fetches
`index.plain.html` for trusted currency configuration. The React static host does
not implement that contract. For local integration, use the existing
`createCustomerApplication(config, { inputs, provider })` injection boundary with
matching synthetic trusted inputs and a provider that rejects payment submission.
Do not point trusted configuration at SPA fallback HTML, trust client totals or
launch the default runtime, which can select a private home-directory database.

### Decisions requiring approval

1. **Shared-route catalogue source:** direct/refresh entry to shared auth/account
   paths currently defaults to DummyJSON, while account access/navigation rejects
   query strings. Recommend a narrowly validated `source=local|dummyjson` contract
   on shared auth/account routes, preserved through return destinations and shell
   links. No source retains legacy DummyJSON behavior; duplicate/unknown/conflicting
   parameters fail closed. Adapt `config/platform.js`, `config/access-policy.js`,
   `utils/auth-navigation.js` and dependent route/shell call sites together.
   Do not generally relax query validation or switch a live runtime's source.
2. **Isolated integration harness:** approve a standalone-owned test harness using
   explicit pinned backend snapshots, synthetic trusted catalogue/currency/coupon
   inputs, a temporary database and no hosted network/provider calls. Future local
   browser integration must use exactly `http://localhost:4191` to
   `http://localhost:3003`, preserving cookies, CSRF, ownership and account-cart
   enforcement. Refuse occupied ports rather than stopping unrelated processes.
3. **Reset/configuration/artwork:** use owned validated presentation configuration
   instead of DA.live authoring. No approved authentication illustration was
   identified; retain the original empty-artwork/fallback state unless an owned,
   licensed asset is approved. Use an isolated demo reset inbox configured for
   4191; its capability stays private and out of frontend variables/stories/logs.
   Preserve token capture/scrub and factual simulated-delivery disclosures.
4. **Cart page composition:** EDS Cart is not `shopping-cart` alone; Order Summary
   and Checkout Progress are separate blocks. Recommend separate Cart-only Summary
   and non-navigable progress presentation for parity, with checkout disabled.
   Explicitly approve whether coupon interactions belong in 5D or are deferred;
   do not silently include checkout/payment lifecycle or duplicate summary logic
   inside CartLine/Shopping Cart. Preserve existing domain totals/coupon policy.

The existing gates below remain the proposed implementation sequence. Resolve
these decisions and confirm the baseline/configuration scope before approving 5B.
Hosted customer activation and changes to either original repository remain
outside every gate in this proposal.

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

1. Begin presentation with injected synthetic services and blocked customer APIs.
   Gate 5C should integrate against the proposed isolated synthetic harness at
   `http://localhost:3003` from exactly `http://localhost:4191` after its implementation
   scope is approved. Use explicit temporary storage and injected trusted inputs,
   not the default/private-data backend runtime.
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

Gate 5A assessment is recorded above but remains open for decisions and baseline
scope. Gates 5B-5F each require explicit implementation approval.

| Gate | Dependencies | Deliverable and exit condition |
| --- | --- | --- |
| 5A: read-only contracts and approval | Closed 4G; hosted discovery smoke | Assessment and 65 isolated contract tests complete; resolve recorded source/reset/artwork/cart-composition decisions and matched-baseline scope; approve exact files, reuse closure and boundaries |
| 5B: isolated authentication presentation | Approved 5A | Controlled login/register/forgot/reset views and status/error stories; reuse schema validation; no provider/customer calls; demonstrate EDS parity and keyboard/error focus |
| 5C: session/access and shell integration | 5B; approved source contract and harness | Connect existing runtime/access boundaries; synthetic login/logout/expiry/uncertain/reset flows and source-preserving return paths; exact-origin local browser cookie/CSRF proof; default/hosted API-off unchanged |
| 5D: Cart and Saved for Later | 5A, 5C; approved summary/progress/coupon scope | Same-source Cart page, existing selectors/controller commands, quantity/remove/save/restore, price-change acknowledgment, freshness/persistence/recovery and reserved-quantity rules; separate approved summary; checkout remains unavailable |
| 5E: protected Wishlist | Approved source-route decision, 5C, 5D shared commerce presentation | Import missing bounded modules; reuse ProductCard; search/sort/share/remove/add where permitted, missing-product handling and correct owner/source isolation |
| 5F: regression and visual acceptance | 5B-5E | Complete native/React/serial fresh-server browser/lint/type/app/Storybook suites, provenance and original pins; retained synthetic-local compatibility; matched EDS/React screenshots and explicit manual acceptance |

### Testing and visual acceptance

- Preserve the current 780 native / 137 React / 160 browser baseline and all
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
