import type { Metadata } from "next";
import ProductDetailClient from "@/components/modules/shop/ProductDetailClient";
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
  return {
    title:
      res.product.metaTitle || `${res.product.nameBn} (${res.product.nameEn})`,
    description:
      res.product.metaDescription ||
      res.product.shortDescription ||
      res.product.description.slice(0, 150),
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
