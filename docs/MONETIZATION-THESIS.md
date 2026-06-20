# Vertex Network — Monetization Thesis

The canonical answer to *"how does a Vertex tool site make money?"* Every new spoke
starts from this pattern. It is the distilled lesson from etsymargin and kdpcover.

> **One sentence:** Give the single-item answer away for free; sell the
> file-level / bulk version of the same job that scales with the user's success;
> bundle the old artifact as a bonus; gate it with Gumroad license keys; serve a
> second persona with a Gumroad *version*.

---

## 1. The trap this avoids

A genuinely good free tool **fully resolves the user's pain** — and then there is
nothing left to sell. The user shows up with one question ("what's my spine
width?", "is this listing profitable?"), gets a perfect answer, and leaves. We
have repeatedly built *tools too good to be profitable*.

The wrong fixes: cripple the free tool, or bolt on ads/affiliates (pennies, and
they degrade the experience). The right fix is a **positioning pivot**.

## 2. The pattern

| Layer | What it is | Example: etsymargin | Example: kdpcover |
|---|---|---|---|
| **Free** | The single-item answer. The SEO/GEO magnet. | One listing's profit | One cover's dimensions |
| **Paid (hero)** | The same job at *file scale* or *catalog scale* — what one-at-a-time can't do | Upload your shop CSV → every listing audited, money-losers ranked | Upload your finished cover → pass/fail vs KDP spec + your book |
| **Bonus** | The previously-built artifact, demoted to "also included" | 135-page Pricing Bible + matrix | 2,500-template pack + cheat sheet |
| **2nd persona** | A Gumroad *version* of the same product for a higher-volume buyer | (Studio-style tier) | Author $19 / Studio $49 (batch) |

**Why it converts:** willingness-to-pay aligns with a proxy for budget (catalog
size ≈ business size; "about to publish" ≈ maximally invested). The buyer pays to
*not* do tedious work at scale, or to *not* suffer an expensive failure (rejected
upload, money-losing listings) — not for "more features."

## 3. Decision rules

- **Pick the paid job by asking:** *what does the free tool's user have to do
  next that is painful at scale or carries a costly failure?* That is the product.
  (Dimensions → "will my finished file pass?"; one listing → "which of my 200
  lose money?")
- **Keep the math shared.** The paid tool imports the same engine as the free one
  (`lib/fees`, `lib/kdp/calc`) so it can't drift and the credibility transfers.
- **Process client-side when you can.** "Your file/data never leaves your browser"
  is a real, defensible trust moat for a privacy-first network — and it removes
  server cost and liability. Both etsymargin (CSV) and kdpcover (PDF/image) parse
  entirely in-browser.
- **Bonus, don't bin.** The artifact you already built becomes the "also included"
  sweetener. Never the headline.
- **Add a freshness/monitoring hook** so the sale isn't one-and-done (spec-change
  alerts, fee-change alerts). This is the seed of recurring revenue.
- **Two personas = one Gumroad product, two versions** — not two products. The
  license response carries the version; sign it into the unlock cookie.

## 4. Gumroad as the default processor

Gumroad is the network default for a single digital product:

- **Merchant of Record** — collects and remits global sales tax / EU VAT, so no
  tax plumbing on our side.
- **Per-sale license keys** — verify with `product_id` + `license_key` (no OAuth).
- **Versions** — the built-in way to serve a second persona without extra work.

Use Stripe only when you need subscriptions/portal; ads/affiliate only when there
is no plausible paid job (and document why).

## 5. The gating architecture (copy from `templates/spoke/gumroad/`)

Minimal, no database, fails closed. ~200 lines, reused verbatim per spoke:

1. `lib/gumroad-license.ts` — `verifyLicenseWithGumroad()` POSTs to
   `api.gumroad.com/v2/licenses/verify`; `evaluateLicense()` rejects
   invalid/refunded/chargebacked/disputed/over-uses-cap; `extractTier()` reads the
   chosen version. Pure + unit-testable.
2. `lib/<feat>-token.ts` — HMAC-SHA256 signed token `payload.sig`, httpOnly
   cookie, 60-day TTL, `crypto.timingSafeEqual`, stores only a hash of the key
   (+ the tier, signed so it can't be forged client-side).
3. `lib/server-config.ts` — server-only secrets (`GUMROAD_PRODUCT_ID`,
   `*_TOKEN_SECRET`, `*_USES_CAP`, `GUMROAD_STUDIO_VARIANTS`). No `NEXT_PUBLIC_`.
4. `app/api/<feat>/verify/route.ts` — per-IP rate limit (12/10min), verify →
   evaluate → extractTier → set signed cookie. Returns clear 500 when
   unconfigured (never a silent pass).
5. Gated server page reads the cookie, `readToken()` → redirect to `/unlock` if
   invalid; the unlock page hosts the license-key form + buy CTA.

**Pre-launch staging:** ship the indexed sales landing immediately (SEO
compounds) with the tool flag off and the CTA in "Notify me when this drops"
state. Launch = flip `NEXT_PUBLIC_<FEAT>_ENABLED=1` + the `GUMROAD_*` env vars.

## 6. Conversion copy

Lead every CTA and product image with a **specific, painful number**, not a
feature list — "$5.31 net on a $24 shirt", "3 of 6 listings lose money", "the
0.125″ bleed is missing on every edge." Specificity makes the buyer self-identify
with the loss before they evaluate the product. Product imagery is generated
programmatically (SVG→PNG via sharp; see etsymargin `scripts/build-images.ts`).

## 7. Honesty guardrails

- An automated check verifies *measurable properties*, not final acceptance. Say
  so in the terms and on the report ("dimensions verified ≠ guaranteed accepted").
- 7-day no-questions refund via Gumroad, stated up front.
- Single license per buyer; price low enough that honesty is the easy path.

---

*Worked references: `etsy-margin` (CSV bulk audit) and `kdpcover` (Cover
Pass-Check). The reusable gating code lives in `templates/spoke/gumroad/`.*
