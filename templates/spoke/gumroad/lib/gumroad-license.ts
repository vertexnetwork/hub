// Gumroad license verification — pure evaluator + thin fetch wrapper. Verify
// needs no OAuth: product_id + license_key. Docs: gumroad.com/help/article/76.
// Copy verbatim; it is project-agnostic.

const VERIFY_ENDPOINT = "https://api.gumroad.com/v2/licenses/verify";

export type Tier = "author" | "studio";

export type GumroadPurchase = {
  refunded?: boolean;
  chargebacked?: boolean;
  disputed?: boolean;
  email?: string;
  variants?: string;
  tier_name?: string;
  name?: string;
  [key: string]: unknown;
};

export type GumroadVerifyResponse = {
  success?: boolean;
  uses?: number;
  purchase?: GumroadPurchase;
  message?: string;
};

export type LicenseEvaluation = { ok: true } | { ok: false; reason: string };

export function evaluateLicense(
  data: GumroadVerifyResponse | null | undefined,
  usesCap: number,
): LicenseEvaluation {
  if (!data || !data.success) return { ok: false, reason: "invalid" };
  const p = data.purchase ?? {};
  if (p.refunded) return { ok: false, reason: "refunded" };
  if (p.chargebacked) return { ok: false, reason: "chargebacked" };
  if (p.disputed) return { ok: false, reason: "disputed" };
  if (typeof data.uses === "number" && usesCap > 0 && data.uses > usesCap) {
    return { ok: false, reason: "uses_exceeded" };
  }
  return { ok: true };
}

// Default to the lower tier on any ambiguity — never over-grant.
export function extractTier(
  data: GumroadVerifyResponse | null | undefined,
  studioVariantNames: readonly string[],
): Tier {
  const p = data?.purchase ?? {};
  const haystack = [p.variants, p.tier_name, p.name]
    .filter((v): v is string => typeof v === "string")
    .join(" ")
    .toLowerCase();
  if (!haystack) return "author";
  return studioVariantNames.some((n) => haystack.includes(n)) ? "studio" : "author";
}

export async function verifyLicenseWithGumroad(
  licenseKey: string,
  productId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<GumroadVerifyResponse | null> {
  try {
    const res = await fetchImpl(VERIFY_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        product_id: productId,
        license_key: licenseKey,
        increment_uses_count: "true",
      }),
    });
    // Gumroad returns 404 + { success:false } for unknown keys — parse regardless.
    return (await res.json()) as GumroadVerifyResponse;
  } catch {
    return null;
  }
}
