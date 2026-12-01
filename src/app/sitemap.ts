import type { MetadataRoute } from "next";
import { getStaticCategories, getStaticProducts } from "@/lib/staticApi";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://mishtibag.com";
  const [categories, products] = await Promise.all([
    getStaticCategories(),
    getStaticProducts(200),
  ]);

  const staticRoutes = [
    "",
    "/shop",
    "/offers",
    "/track-order",
    "/about",
    "/contact",
    "/delivery-policy",
    "/return-policy",
    "/terms",
    "/privacy",
  ].map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: new Date(),
  }));

  const categoryRoutes = categories.map((c) => ({
    url: `${siteUrl}/categories/${c.slug}`,
    lastModified: new Date(),
  }));

  const productRoutes = products.map((p) => ({
    url: `${siteUrl}/products/${p.slug}`,
    lastModified: new Date(p.updatedAt),
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
