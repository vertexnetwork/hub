// Server-only secrets for the gated tool. NONE carry NEXT_PUBLIC_ — import only
// from route handlers / server components. Rename FEAT to your feature.

const DEFAULT_STUDIO_VARIANTS = ["studio", "volume", "batch"];

function parseStudioVariants(raw: string | undefined): string[] {
  if (!raw) return DEFAULT_STUDIO_VARIANTS;
  const parsed = raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return parsed.length > 0 ? parsed : DEFAULT_STUDIO_VARIANTS;
}

export const serverConfig = {
  gumroadProductId: process.env.GUMROAD_PRODUCT_ID ?? "",
  tokenSecret: process.env.FEAT_TOKEN_SECRET ?? "",
  usesCap: Number(process.env.FEAT_USES_CAP ?? "5"),
  studioVariantNames: parseStudioVariants(process.env.GUMROAD_STUDIO_VARIANTS),
} as const;

// True only when the gate can function. The verify route returns a clear 500
// (not a silent pass) when these are missing — a misconfigured deploy fails closed.
export function isConfigured(): boolean {
  return serverConfig.gumroadProductId.length > 0 && serverConfig.tokenSecret.length > 0;
}
