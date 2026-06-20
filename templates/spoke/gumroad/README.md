# Gumroad license-gating kit

Copy-paste scaffolding to put a paid tool behind a Gumroad license on a Vertex
spoke. Implements the gating layer from `docs/MONETIZATION-THESIS.md`. No
database, fails closed, ~200 lines. Live references: `kdpcover` (Cover
Pass-Check) and `etsy-margin` (Profit Audit).

## What's here

| File | Purpose | Project-specific? |
|---|---|---|
| `lib/gumroad-license.ts` | Verify + evaluate + tier extraction | No — copy verbatim |
| `lib/license-token.ts` | HMAC signed httpOnly unlock cookie (+ tier) | Rename cookie const |
| `lib/server-config.ts` | Server-only secrets + `isConfigured()` | Rename `FEAT` vars |
| `app/api/FEAT/verify/route.ts` | Verify endpoint (rate-limited, fail-closed) | Rename route + imports |

## Wire-up (find/replace `FEAT` → your feature, e.g. `preflight`)

1. **Gumroad**: one product, enable **license keys**, add **versions** for your
   second persona (name them to match `GUMROAD_STUDIO_VARIANTS`).
2. **Env** (Vercel, encrypted — never commit):
   - `GUMROAD_PRODUCT_ID` — product id (post-2023 products verify by id, not permalink)
   - `FEAT_TOKEN_SECRET` — long random string (HMAC key)
   - `FEAT_USES_CAP` — activations before sharing is blocked (default 5)
   - `GUMROAD_STUDIO_VARIANTS` — comma-separated version names granting the upper tier
   - Public: `NEXT_PUBLIC_FEAT_ENABLED`, `NEXT_PUBLIC_GUMROAD_PRODUCT_URL`,
     `NEXT_PUBLIC_GUMROAD_ENABLED`, `NEXT_PUBLIC_GUMROAD_PRICE`, `..._STUDIO_URL`
3. **Gated page** (`app/(site)/FEAT/page.tsx`): read the cookie, `readToken()`,
   `redirect('/FEAT/unlock')` if invalid; render the tool. Add `dynamic =
   "force-dynamic"` and `robots: { index: false }`. `notFound()` when the flag is off.
4. **Unlock page** (`app/(site)/FEAT/unlock/page.tsx`): if already valid, redirect
   to the tool; else render the license-key form + a buy CTA.
5. **CSP**: if the tool uses WASM (e.g. mupdf), add `'wasm-unsafe-eval'` to
   `script-src` and `worker-src 'self' blob:` in `lib/csp.ts`.

## Pre-launch

Ship the **indexed sales landing** now with the tool flag off and the CTA in
"Notify me" state so SEO compounds. Launch = flip the env flags.

## Tiers (second persona)

`extractTier()` reads the Gumroad version off the verify response and
`license-token.ts` signs it into the cookie, so a buyer can't forge the upper
tier client-side. The tool reads `readToken().tier` to switch UI (e.g. single vs
batch). Default to the lower tier on any ambiguity — never over-grant.
