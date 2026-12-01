import HomeClient from "@/components/modules/home/HomeClient";
import {
  getStaticBanners,
  getStaticCategories,
  getStaticOffers,
  getStaticProducts,
  getStaticSiteSettings,
  getStaticTestimonials,
} from "@/lib/staticApi";

export default async function HomePage() {
  const [banners, categories, allProducts, offers, testimonials, siteSetting] =
    await Promise.all([
      getStaticBanners(),
      getStaticCategories(),
      getStaticProducts(20),
      getStaticOffers(),
      getStaticTestimonials(),
      getStaticSiteSettings(),
    ]);

  const featuredProducts = allProducts.filter((p) => p.isFeatured).slice(0, 8);

  return (
    <HomeClient
      initialBanners={banners}
      initialCategories={categories}
      initialFeaturedProducts={
        featuredProducts.length > 0 ? featuredProducts : allProducts.slice(0, 8)
      }
      initialOffers={offers}
      initialTestimonials={testimonials}
      initialSetting={siteSetting}
    />
  );
}
