import { DEFAULT_SITE_CONFIG, type SiteConfig } from "./siteConfig";

/**
 * Fetches published brand/theme config during Next.js static export build (`next build`).
 * Uses a strict 2.5s timeout and falls back safely to DEFAULT_SITE_CONFIG so builds never fail.
 */
export async function getStaticSiteConfig(): Promise<SiteConfig> {
  const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "")
    .trim()
    .replace(/\/+$/, "");
  if (!baseUrl) {
    return DEFAULT_SITE_CONFIG;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${baseUrl}/site/config`, {
      signal: controller.signal,
      next: { revalidate: 30 },
    });
    clearTimeout(timer);

    if (!res.ok) {
      return DEFAULT_SITE_CONFIG;
    }
    const json = (await res.json()) as { data?: Partial<SiteConfig> };
    if (!json?.data) {
      return DEFAULT_SITE_CONFIG;
    }
    return {
      ...DEFAULT_SITE_CONFIG,
      ...json.data,
      theme: { ...DEFAULT_SITE_CONFIG.theme, ...(json.data.theme || {}) },
      derivedTheme: {
        ...DEFAULT_SITE_CONFIG.derivedTheme,
        ...(json.data.derivedTheme || {}),
      },
      features: {
        ...DEFAULT_SITE_CONFIG.features,
        ...(json.data.features || {}),
      },
    };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}
