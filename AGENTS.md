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
- Every future gate requires EDS visual/interaction parity, component-owned
  SCSS Modules, accessibility regression checks and complete regression validation.
  Compare matching synthetic data and viewports against the pinned EDS reference;
  passing functional tests alone is not visual acceptance. Obtain explicit manual
  visual approval before closing a UI gate. Record intentional differences.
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
  Keep submission disabled until the full order-context/recovery boundary exists.
- Storybook uses synthetic fixtures and mocked services only. Never connect it to
  Railway, customer accounts or the private inbox. Keep outbound requests blocked.
- Keep native Node tests for reused domain logic; use Vitest for React/adapters
  and Playwright for browser journeys. Add focused behavioral tests. Run lint,
  typecheck, affected tests and builds; run network-isolated smoke before release.
- No EDS/DA.live runtime imports, block decoration, RUM, authored HTML fetching
  or dependencies on sibling repositories. Own all frontend configuration/assets.
- Never modify `EDS-block-product` or `EDS-payment-backend` without explicit
  approval. Do not copy secrets, customer data, databases or dependency folders.
