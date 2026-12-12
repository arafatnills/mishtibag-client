const DEFAULT_SITE_URL = "https://mishtibag-client.vercel.app";

const CLOUDINARY_UPLOAD_REGEX =
  /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload)\/(.+)$/i;

const CLOUDINARY_TRANSFORM_SEGMENT_REGEX =
  /^(?:[a-z]{1,4}_[^/,]+)(?:,[a-z]{1,4}_[^/,]+)*$/i;

export function getCanonicalSiteOrigin(): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "");
  const trimmed = configured.trim().replace(/\/+$/, "");
  if (!trimmed) return DEFAULT_SITE_URL;
  if (trimmed.startsWith("https://")) return trimmed;
  if (trimmed.startsWith("http://")) {
    if (
      trimmed.startsWith("http://localhost") ||
      trimmed.startsWith("http://127.0.0.1")
    ) {
      return DEFAULT_SITE_URL;
    }
    return `https://${trimmed.slice("http://".length)}`;
  }
  return `https://${trimmed}`;
}

export function toAbsoluteHttpsOgUrl(
  rawUrl: string | null | undefined,
  fallbackPath = "/logo.png",
): string {
  const origin = getCanonicalSiteOrigin();
  const candidate = (rawUrl || "").trim() || fallbackPath;
  if (candidate.startsWith("https://")) return candidate;
  if (candidate.startsWith("http://")) {
    return `https://${candidate.slice("http://".length)}`;
  }
  if (candidate.startsWith("//")) return `https:${candidate}`;
  const normalizedPath = candidate.startsWith("/")
    ? candidate
    : `/${candidate}`;
  return `${origin}${normalizedPath}`;
}

export function transformCloudinaryOgUrl(absoluteUrl: string): string {
  const match = absoluteUrl.match(CLOUDINARY_UPLOAD_REGEX);
  if (!match) return absoluteUrl;
  const prefix = match[1].replace(/^http:\/\//i, "https://");
  const rest = match[2];
  const ogTransform = "f_jpg,q_auto:good,w_1200,h_630,c_pad,b_auto";
  const slashIdx = rest.indexOf("/");
  if (slashIdx > 0) {
    const firstSeg = rest.slice(0, slashIdx);
    if (CLOUDINARY_TRANSFORM_SEGMENT_REGEX.test(firstSeg)) {
      return `${prefix}/${ogTransform}/${rest.slice(slashIdx + 1)}`;
    }
  }
  return `${prefix}/${ogTransform}/${rest}`;
}

export function buildOgImageUrl(rawUrl: string | null | undefined): string {
  return transformCloudinaryOgUrl(toAbsoluteHttpsOgUrl(rawUrl, "/logo.png"));
}

export function stripHtmlToPlainText(raw: string, maxLen = 160): string {
  const plain = raw
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= maxLen) return plain;
  const slice = plain.slice(0, Math.max(1, maxLen - 3));
  return `${slice.trimEnd()}...`;
}
