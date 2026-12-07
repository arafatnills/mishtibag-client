import type {
  ApiResponse,
  Banner,
  Category,
  Offer,
  Product,
  PublicBannersResponse,
  SiteSetting,
  Testimonial,
} from "@/types";

const BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

async function fetchStaticJson<T>(path: string): Promise<T | null> {
  if (!BASE_URL) return null;
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      cache: "force-cache",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiResponse<T>;
    return json.data;
  } catch {
    return null;
  }
}

export async function getStaticCategories(): Promise<Category[]> {
  return (await fetchStaticJson<Category[]>("/categories")) ?? [];
}

export async function getStaticProducts(limit = 100): Promise<Product[]> {
  return (await fetchStaticJson<Product[]>(`/products?limit=${limit}`)) ?? [];
}

export async function getStaticProductBySlug(slug: string): Promise<{
  product: Product;
  relatedProducts: Product[];
} | null> {
  return fetchStaticJson<{ product: Product; relatedProducts: Product[] }>(
    `/products/${slug}`,
  );
}

export async function getStaticOffers(): Promise<Offer[]> {
  return (await fetchStaticJson<Offer[]>("/offers")) ?? [];
}

export async function getStaticBanners(): Promise<Banner[]> {
  const data = await fetchStaticJson<PublicBannersResponse | Banner[]>(
    "/banners",
  );
  if (!data) return [];
  return Array.isArray(data) ? data : (data.banners ?? []);
}

export async function getStaticTestimonials(): Promise<Testimonial[]> {
  return (await fetchStaticJson<Testimonial[]>("/testimonials")) ?? [];
}

export async function getStaticSiteSettings(): Promise<SiteSetting | null> {
  return fetchStaticJson<SiteSetting>("/settings");
}
