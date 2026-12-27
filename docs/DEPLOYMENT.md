# Cloudflare Pages deployment

Phase 7 on `feature/phase-7-account` is verified; local commit and normal push of
that feature branch were authorized on 2026-12-27. No merge into main, force-push,
deployment or hosted API activation is authorized. `dev:phase7` uses the same exact localhost origins, pinned archived
backend and disposable synthetic database as Phase 6, now wiring the existing
customer Returns handler. Delivery and return advancement are private operator
commands only, not customer HTTP routes. Hosted Account/Orders/Returns activation,
real payments/refunds, new backend bindings, secrets and CSP relaxations remain
prohibited. Both original repositories remain unchanged.

Phase 6 is localhost-only and manually accepted on 2026-12-26 on
`feature/phase-6-checkout`. Only local commit is authorized; no push or deployment.
Checkout/payment presentation does not authorize
production customer access. Keep `VITE_CUSTOMER_API_ENABLED=false`; static builds
still reject activation. The owned backend extension, synthetic provider, private
OTP mechanism and geography middleware run only in the local acceptance launcher.
No Pages backend origin, Function, secret or CSP relaxation is introduced.
Neither Phase 5 nor Phase 6 may be pushed or deployed without separate approval.

The static storefront is live at **https://techstore-web.pages.dev/**.
Gate 4H and the pending content improvements received explicit manual acceptance,
commit/push/publication approval and successful hosted verification on 2026-12-24.
This approval is release-specific. Phase 5 manual visual acceptance and local
review/commit were approved on 2026-12-25, but hosted customer APIs remain disabled;
future publication or activation requires its own approval. Neither original
repository may be changed. The frontend needs no Railway connection, Functions,
Worker, database binding or EDS runtime.

Phase 5 has **not** been pushed or deployed. Its isolated localhost proof uses
archived pinned customer handlers, synthetic trusted inputs and a temporary
database at `http://localhost:3003`, from exactly `http://localhost:4191`.
Native-cookie services and the actual React App passed eight browser tests.
The test-only injected mount leaves the existing API-off server configuration
unchanged; it is not a hosted activation mechanism. Payment providers/outbound
fetch reject all calls, account-cart payment enforcement remains on, and private
reset delivery stays in process. Chromium localhost evidence does not establish
hosted cookies, real email or compatibility for either original storefront.

## Build settings

Apply the environment settings to **both Production and Preview**.

| Setting | Value |
| --- | --- |
| Integration | Cloudflare Pages Git integration, not Workers |
| Repository / production branch | `techstore-web` / `main` |
| Root directory | Repository root |
| Framework | React (Vite), or equivalent manual configuration |
| Build image | Version 3 |
| Build command | `npm ci --include=dev && npm run build` |
| Output directory | `dist` |
| `NODE_VERSION` | `24.15.0`, matching `.node-version` |
| `SKIP_DEPENDENCY_INSTALL` | `1`; the build command performs the clean install |
| `VITE_CUSTOMER_API_ENABLED` | `false` |

Pages v3 does not read Node from `package.json` engines. The committed
`.node-version` also pins the runtime if no dashboard override is supplied.
Do not omit development dependencies: TypeScript, Vite and Sass are build tools.
Use locked npm Sass 1.109.0, not the build image's preinstalled Sass.
Do not add secrets to `VITE_*` variables: Vite exposes them to browser bundles.

Every static build rejects `VITE_CUSTOMER_API_ENABLED=true` or any malformed
value, including builds using `--mode staging` or `--mode development`. Only
`false` or unset is accepted. The existing exact-origin localhost development
opt-in remains available through `npm run dev`. Production CSP has no localhost
WebSocket/customer allowance; the exact public API and image origins are retained.
Buy Now, customer mutations, unsupported-SKU purchasing and payment submission
remain disabled. Do not configure a backend origin.

## SPA and missing assets

Use Pages' automatic SPA fallback, without a root `404.html` or catch-all rewrite:

- `/`, `/local/` and `/product?productId=81&source=dummyjson` serve `index.html`.
- `/product?productId=P001&source=local` must also work on direct entry and refresh.
- Unknown application routes render the existing client-side not-found screen.
- `public/assets/404.html`, `public/fonts/404.html` and `public/icons/404.html`
  produce real HTTP 404 responses for missing files and nested paths in those
  directories. They have no scripts, external resources or application runtime.
- Do not place application routes beneath these reserved asset directories.
- Do not add a root `404.html`: it disables Pages' SPA fallback.

`vite preview` is a local bundle preview, not a Cloudflare routing emulator.
Directory-scoped HTTP status behavior must be smoke-tested on Pages after
deployment is separately authorized. Do not add global caching overrides.
Keep Web Analytics, Rocket Loader and other script injection disabled unless their
CSP impact has been explicitly reviewed. Do not broaden the CDN allowance.

## Distribution licence evidence

The public [third-party notices](../public/THIRD-PARTY-NOTICES.txt) include the
complete Apache-2.0 and applicable MIT terms. Vite copies them unchanged to
`dist/THIRD-PARTY-NOTICES.txt`; no application UI or external request is needed.

Verified on 2026-12-24:

- All four fonts are byte-identical to the Apache-2.0-licensed
  [Adobe AEM boilerplate distribution at `2df0230`](https://github.com/adobe/aem-boilerplate/tree/2df0230c12b784e1e397c1cc72b90ff43fb96860).
  Its `LICENSE` is also byte-identical to this repository's existing `LICENSE`.
  This resolves the prior missing embedded licence field in Roboto Condensed.
- Roboto regular/bold include the Apache-2.0 licence URL; medium additionally
  includes the explicit licence statement. Copyright and trademark strings are
  retained in the font binaries and reproduced in the notices.
- All 28 SVG icons remain unchanged from the Apache-2.0-licensed pinned EDS
  repository at `7d28ce0da1da3f8dc92ff6d4891d452414bc510f`.
  `search.svg` additionally matches the pinned Adobe distribution byte-for-byte.
  No separate icon licence or NOTICE was present in the pinned EDS distribution.
  Similarity to another icon set is not used to invent an author or licence.
- Notices also retain the MIT attribution for production React, React DOM,
  Scheduler, React Router, cookie and set-cookie-parser packages.

| Unchanged font | SHA-256 |
| --- | --- |
| `roboto-regular.woff2` | `796de064b8d80eba7ccacb8ba67d77fdbcdf4b385c844645d452c24537b3108f` |
| `roboto-medium.woff2` | `3310766b8f58538d07abded74a2babe1acbe1a3ee820d5b8c8265da666f4fb0c` |
| `roboto-bold.woff2` | `0f53e8b0a717ca4ce313eec62b90d41db62c2f4946259a65c93bf8e84c5b0c44` |
| `roboto-condensed-bold.woff2` | `d4f912f1374a9019d4c71868af13ea4d93c0f17d6f1dc73d68e80a7461dec274` |

No unresolved font/icon distribution issue was identified from those grants and
byte comparisons. This records the upstream grants, not an independent warranty
of authorship. Preserve notices and recheck them when replacing assets or updating
runtime dependencies. Product/provider imagery is not relicensed by these notices;
review provider terms for the intended publication.

## Publication checklist (initial setup and future approved releases)

1. Review the committed diff and notices. Confirm publication approval separately.
2. For initial setup, create an empty GitHub repository for this standalone root
   only, retaining history, licences and provenance. Do not upload the parent workspace.
3. Only after approval, add the chosen remote and push `main`.
4. For initial setup, grant the Cloudflare GitHub App access only to that repository
   and connect it as Pages. A private GitHub repository does not make the Pages site private.
5. Apply both environment configurations before the first build.
6. On the deployed HTTPS origin, check both sources, direct PDP refresh,
   back/forward navigation, INR prices, decoded images, local fonts and icons.
7. Fetch missing `.js`, `.json`, `.woff2`, `.svg` and nested asset URLs: require
   HTTP 404, not the application document. Check an unknown application route
   still reaches the React not-found screen.
8. Confirm the served CSP has no localhost, wildcard or unresolved placeholders,
   notices return 200, and there are no customer/payment/EDS/DA.live requests.
9. Keep protected routes and commerce unavailable. Device-local reviews belong
   to the hosted origin; localhost reviews are not migrated.

Existing bundle-size warnings, external provider availability and Chromium-only
automated coverage remain limitations. Future approved releases must verify the
Cloudflare build and live edge behavior; local preparation alone is insufficient.

## Local preparation validation (historical)

Validated on 2026-12-24 without starting a hosting project or modifying either
original repository:

| Check | Result |
| --- | --- |
| Native domain regressions | 780 passed |
| React/integration regressions | 136 passed across 21 files, including 11 new deployment cases |
| ESLint / TypeScript | Passed |
| Production / Storybook builds | Passed; existing bundle warnings retained |
| Production artifact | 41 files / 855,439 bytes; largest JS asset remains 627,102 bytes |
| HTTPS-origin Chromium smoke | 8 Local/DummyJSON journeys / 16 direct-entry and refresh loads at 375px and 1280px |
| Missing asset checks | 6 directory/nested asset requests returned 404 under documented Pages routing simulation |
| Asset decoding | All 4 fonts and 28 SVG icons passed |
| Live public connectivity | DummyJSON, Frankfurter and the exact trusted CDN returned HTTP 200 with compatible CORS |
| Security/runtime smoke | No CSP violations, production WebSockets, page errors or unexpected/customer requests |
| Build activation rejection | Actual staging CLI build with customer APIs enabled failed before changing the valid output |
| Provenance | All 264 existing snapshots retained; no migrated snapshot changed |

The browser smoke used owned catalogue/enrichment files, synthetic public API
responses and a real trusted-CDN image. It also checked protected account routes,
client-side not-found rendering, disabled cart/wishlist/Buy Now and served notices.
The host response harness follows Pages' documented routing rules; it is not proof
of live edge configuration. The full Gate 4G browser/visual suite was not repeated
for these deployment-only changes; application UI and business logic are unchanged.

## Gate 4H production verification

The approved 73-file release was pushed to `main` as
[`0bd689cee5d5d798c85a0341f1f9a3b69d8fbb9e`](https://github.com/Manaswini-Mahala/techstore-web/commit/0bd689cee5d5d798c85a0341f1f9a3b69d8fbb9e).
Cloudflare's official GitHub check confirms success for that SHA and deployment
`55afcdcc-3043-4f91-a660-7565ca7f4bc3` at 2026-12-24 11:29:16 UTC.
Production JS/CSS SHA-256 fingerprints match the validated local build exactly.

GET-only live Chromium verification passed 52 Listing/PDP responsive states
across both sources/all 13 widths, direct PDP refresh at 375/1280px,
keyboard/reduced-motion/overlay interactions, history, INR prices, decoded
product images, four fonts and all 30 shipped SVG icons. Six missing static paths
returned genuine 404s; notices returned 200 and matched the distribution.
There were no unexpected requests, page errors, CSP violations or WebSockets.
The existing protected-route diagnostic remains explicit, and customer/commerce
operations remain disabled. No reviews or customer mutations were submitted.

The enforced CSP is the built document's meta policy, not an HTTP CSP response
header. Exact public provider/image allowances are unchanged; no localhost,
WebSocket, wildcard or backend origin was added. No dashboard/backend setting or
original repository changed. See the [complete release verification record](MIGRATION.md#release-and-hosted-closure-2026-12-24)
for scope, deployment evidence and retained limitations.

## Official references

- [Build image and Node selection](https://developers.cloudflare.com/pages/configuration/build-image/)
- [Build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [SPA fallback and directory-scoped 404s](https://developers.cloudflare.com/pages/configuration/serving-pages/)
- [GitHub integration](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)
