import CategoryClient from "@/components/modules/shop/CategoryClient";
import { getStaticCategories, getStaticProducts } from "@/lib/staticApi";

export async function generateStaticParams() {
  const categories = await getStaticCategories();
  const slugs = categories.map((c) => c.slug);
  // Ensure core categories are always pre-rendered even if API is offline at build time
  for (const fallback of ["mango", "khejur-gur", "modhu"]) {
    if (!slugs.includes(fallback)) slugs.push(fallback);
  }
  return slugs.map((slug) => ({ slug }));
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [categories, products] = await Promise.all([
    getStaticCategories(),
    getStaticProducts(100),
  ]);

  const initialCategory = categories.find((c) => c.slug === slug) || null;
  const initialProducts = products.filter((p) => p.category?.slug === slug);

  return (
    <CategoryClient
      slug={slug}
      initialCategory={initialCategory}
      initialProducts={initialProducts}
    />
  );
}
