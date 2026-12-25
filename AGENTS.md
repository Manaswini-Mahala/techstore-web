# TechStore development

- Use React function components, strict TypeScript and SCSS Modules. Keep reusable
  JavaScript and its declarations; do not perform a full-language migration.
- UI renders snapshots and sends commands. Controllers coordinate workflows;
  state owns immutable snapshots; services own transport/storage; selectors own
  derived business values. Do not duplicate domain algorithms inside components.
- Reuse first. Check `reuse-manifest.json` and source provenance before changing
  imported modules. Document intentional adaptations rather than hiding drift.
- Prefer readable, small changes over abstractions, speculative features or new
  state libraries. Pending routes must remain visibly pending until implemented.
- Preserve semantic HTML, labels, keyboard/focus behavior, responsive layouts,
  reduced-motion support and accessible disabled/loading states.
- Every future gate follows the approved TechStore visual/interaction language,
  component-owned SCSS Modules, accessibility checks and complete regression validation.
  Gate 4H explicitly permits its documented visual/motion departure from EDS;
  pinned EDS remains the reference for migrated behavior and unmodified geometry.
  Compare matching synthetic data and viewports against the accepted TechStore
  baseline; functional success alone is not visual acceptance. Obtain explicit
  manual visual approval before closing a UI gate. Record intentional differences.
  Follow `docs/ARCHITECTURE.md` and the acceptance checklist in `docs/MIGRATION.md`.
- Preserve credentialed HTTP, CSRF, exact origins, ownership/epoch guards,
  idempotency, revision checks, bounded recovery and uncertain-operation handling.
  Never retry uncertain mutations automatically or weaken guards to unblock UI.
- Store snapshots passed to `useSyncExternalStore` must retain identity until
  publication. Subscribe cleanup must work in React Strict Mode.
- Create/start the runtime outside React; route changes must not recreate it.
  Use the four feature state hooks. Keep one catalogue source per document.
- Own and validate configuration locally. Customer APIs default off; local opt-in
  is only localhost:4191 to localhost:3003. Never enable hosted access implicitly,
  infer anonymous sessions from failures or show USD as an INR error fallback.
- Checkout/payment consume the same owned schemas and explicit section lifecycle.
  Permit submission only in approved localhost Phase 6 with complete
  order-context/recovery assembly and authoritative readiness.
- Storybook uses synthetic fixtures and mocked services only. Never connect it to
  Railway, customer accounts or the private inbox. Keep outbound requests blocked.
- Keep native Node tests for reused domain logic; use Vitest for React/adapters
  and Playwright for browser journeys. Add focused behavioral tests. Run lint,
  typecheck, affected tests and builds; run network-isolated smoke before release.
- No EDS/DA.live runtime imports, block decoration, RUM, authored HTML fetching
  or dependencies on sibling repositories. Own all frontend configuration/assets.
- Never modify `EDS-block-product` or `EDS-payment-backend` without explicit
  approval. Do not copy secrets, customer data, databases or dependency folders.

## Mandatory design and interaction standards

- All forms, including future Account forms, use touched-field validation through
  `useFieldValidation` and shared `FormFields` where supported. Keep untouched
  field errors hidden before submission; validate on blur and revalidate touched
  fields immediately on change, including cross-field dependencies. Each submit
  validates all applicable fields and focuses the first enabled invalid control
  after rendering errors. Reset irrelevant touched/submitted state when switching
  payment methods or conditional form flows. Reuse authoritative schemas/validators;
  preserve required indicators, accessible error associations and server errors.
- Native-only controls such as review ratings/textareas and private test OTPs
  follow the same shared validation lifecycle without duplicating domain policies.

- All future authentication, Cart, Wishlist, Checkout, Payments, Orders and Account
  UI must reuse shared tokens/primitives rather than recreate controls or motion.
  Keep the purple identity, shared typography, spacing, borders, radii, elevation,
  24px icons and at least 44px controls (48px command actions). Keep styles local.
- Use the native CSS/Sass motion system exported by `src/styles/_index.scss`.
  Instant/fast/normal/slow are 100/150/250/350ms. Prefer opacity/transform;
  never use `transition: all`, bounces, grid staggering or perpetual decorative
  animation. New animation dependencies require separate approval.
- Reuse Tabs/SegmentedControl for selection indicators. Tabs retain manual
  activation and roving focus; pressed-button controls are not tabs. Never animate
  focus or use animation as the sole selected-state indication.
- Skeletons reflect real loading, share the target layout and hand off immediately.
  Do not delay available content, restart whole grids for filtering/sorting, mask
  errors/empty states, or invent an independent related-products loading lifecycle.
- Button states are controlled presentation, not business state. Success follows
  confirmed operations only. The review checkmark lasts 900ms after confirmed
  browser storage; it never implies publication. Pending/disabled remain
  authoritative; rejected/uncertain operations must never appear successful.
- StateIcon transitions are decorative, fixed-size and lightly crossfaded.
  Blur never applies to text/focus rings. Press/hover feedback must not shift layout
  or activate disabled operations. Hover is not required to discover functionality.
- Enhance the native Dialog/popover rather than replacing modal semantics.
  Native focus trapping/restoration, Escape, ownership and scroll cleanup remain
  synchronous; closing visuals never own cleanup. Unsupported discrete transitions
  may close immediately. Preserve these guarantees through rapid reversal/unmount.
- Respect reduced motion and forced colors. Keep meaningful names, keyboard
  access, focus visibility and sufficient contrast throughout transitions.
  Animation state stays local; listeners/observers/frames/timers retire with owners.
- Every public component needs isolated synthetic Storybook states and focused
  behavioral tests. Cover appropriate loading, empty, error, pending, success and
  disabled states, responsive containment and accessibility. Avoid meaningless
  states (for example, success for a selection-only control).
- Read `docs/ARCHITECTURE.md` for when each pattern applies. Phase 5 manual visual
  acceptance and local commit are approved; full regression remains deferred to
  final migration closure. Hosted customer APIs, push/deployment and real payment
  submission remain unauthorized. Phase 6 localhost implementation and all
  refinements received manual visual and functional acceptance on 2026-12-26;
  local closure commit is approved. Do not begin Phase 7 without separate approval.
