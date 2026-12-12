import type { Metadata } from "next";
import ProductDetailClient from "@/components/modules/shop/ProductDetailClient";
import {
  buildOgImageUrl,
  getCanonicalSiteOrigin,
  stripHtmlToPlainText,
} from "@/lib/ogImage";
import { getStaticProductBySlug, getStaticProducts } from "@/lib/staticApi";

export async function generateStaticParams() {
  const products = await getStaticProducts(200);
  if (products.length === 0) {
    return [{ slug: "pure-khejur-patali-gur" }];
  }
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const res = await getStaticProductBySlug(slug);
  if (!res?.product) {
    return { title: "পণ্য বিবরণ" };
  }
  const p = res.product;
  const title = p.metaTitle || `${p.nameBn} (${p.nameEn})`;
  const summary = stripHtmlToPlainText(
    p.metaDescription || p.shortDescription || p.description,
    145,
  );
  const description = stripHtmlToPlainText(
    `৳${p.effectivePrice}${summary ? ` — ${summary}` : ""}`,
    160,
  );
  const ogImage = buildOgImageUrl(p.images?.[0]?.url);
  const canonicalUrl = `${getCanonicalSiteOrigin()}/products/${encodeURIComponent(p.slug)}/`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "bn_BD",
      siteName: "Mishtibag",
      url: canonicalUrl,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: p.images?.[0]?.alt || p.nameBn,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const res = await getStaticProductBySlug(slug);

  return (
    <ProductDetailClient
      slug={slug}
      initialProduct={res?.product || null}
      initialRelated={res?.relatedProducts || []}
    />
  );
}
