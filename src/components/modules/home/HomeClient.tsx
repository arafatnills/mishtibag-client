"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import HeroBannerSlider from "@/components/modules/home/HeroBannerSlider";
import { FacebookIcon } from "@/components/shared/BrandIcons";
import { BundlesFlashShowcase } from "@/components/shared/BundlesFlashShowcase";
import ProductCard from "@/components/shared/ProductCard";
import SectionHeading from "@/components/shared/SectionHeading";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  usePublicCategories,
  usePublicOffers,
  usePublicProducts,
  usePublicTestimonials,
  useSiteSettings,
} from "@/hooks";
import { useReveal } from "@/hooks/useReveal";
import { useTranslation } from "@/lib/i18n";
import { useFeatureFlag } from "@/providers/site-config.provider";
import type {
  Banner,
  BannerAutoplaySettings,
  Category,
  Offer,
  Product,
  SiteSetting,
  Testimonial,
} from "@/types";

interface HomeClientProps {
  initialBanners: Banner[];
  initialAutoplay?: BannerAutoplaySettings;
  initialCategories: Category[];
  initialFeaturedProducts: Product[];
  initialOffers: Offer[];
  initialTestimonials: Testimonial[];
  initialSetting: SiteSetting | null;
}

const FAQS = [
  {
    q: "আপনাদের আম, গুড় ও মধু কি ১০০% খাঁটি?",
    a: "হ্যাঁ, আমাদের প্রতিটি পণ্য সরাসরি রাজশাহী-চাঁপাইনবাবগঞ্জের বাগান, যশোরের গাছি এবং সুন্দরবনের মৌয়ালদের কাছ থেকে সংগ্রহ করা হয়। কোনো ধরনের ফরমালিন, কার্বাইড, কৃত্রিম চিনি বা কেমিক্যাল ব্যবহার করা হয় না।",
  },
  {
    q: "পাটালি গুড়ের ৫ কেজি নিলে ১ কেজি ফ্রি অফারটি কীভাবে পাব?",
    a: "আপনি কার্টে ৫ কেজি পাটালি গুড় যোগ করলেই সিস্টেম স্বয়ংক্রিয়ভাবে আপনার অর্ডারে ১ কেজি ফ্রি যোগ করে দেবে (মোট ৬ কেজি পাবেন, দাম দিতে হবে ৫ কেজির)।",
  },
  {
    q: "ঢাকা ও ঢাকার বাইরে ডেলিভারি চার্জ ও সময় কত?",
    a: "ঢাকার ভেতরে সাধারণত ২৪-৪৮ ঘণ্টায় এবং সারা বাংলাদেশে ২-৪ কর্মদিবসের মধ্যে হোম ডেলিভারি পৌঁছে যায়। চেকআউটে আপনার জেলা নির্বাচন করলেই সঠিক ডেলিভারি চার্জ দেখতে পাবেন।",
  },
  {
    q: "ক্যাশ অন ডেলিভারি (COD) ও বিকাশ পেমেন্ট কি দুটোই আছে?",
    a: "জি, আপনি পণ্য হাতে পেয়ে ক্যাশ অন ডেলিভারিতে টাকা পরিশোধ করতে পারবেন অথবা বিকাশে আগে পেমেন্ট করে TrxID দিয়ে অর্ডার কনফার্ম করতে পারবেন।",
  },
  {
    q: "পণ্য নষ্ট বা ক্ষতিগ্রস্ত হলে রিটার্ন নীতিমালা কী?",
    a: "ডেলিভারি নেওয়ার সময় পণ্য যাচাই করে নেবেন। পরিবহনে কোনো আম বা পণ্য নষ্ট হলে ছবি তুলে ২৪ ঘণ্টার মধ্যে আমাদের হোয়াটসঅ্যাপ বা ফোন নম্বরে জানালে আমরা দ্রুত রিপ্লেসমেন্ট বা রিফান্ডের ব্যবস্থা করি।",
  },
];

export default function HomeClient({
  initialBanners,
  initialAutoplay,
  initialCategories,
  initialFeaturedProducts,
  initialOffers,
  initialTestimonials,
  initialSetting,
}: HomeClientProps) {
  const { data: categoriesRes } = usePublicCategories();
  const { data: featuredRes } = usePublicProducts({ featured: true, limit: 8 });
  const { data: preOrderRes } = usePublicProducts({
    availability: "preorder",
    limit: 8,
  });
  const { data: offersRes } = usePublicOffers();
  const { data: testimonialsRes } = usePublicTestimonials();
  const { data: settingRes } = useSiteSettings();

  const categories =
    categoriesRes?.data && categoriesRes.data.length > 0
      ? categoriesRes.data
      : initialCategories;
  const featuredProducts =
    featuredRes?.data && featuredRes.data.length > 0
      ? featuredRes.data
      : initialFeaturedProducts;
  const preOrderProducts = preOrderRes?.data ?? [];
  const offers =
    offersRes?.data && offersRes.data.length > 0
      ? offersRes.data
      : initialOffers;
  const testimonials =
    testimonialsRes?.data && testimonialsRes.data.length > 0
      ? testimonialsRes.data
      : initialTestimonials;
  const setting = settingRes?.data || initialSetting;

  const { t, pick, formatNumber } = useTranslation();
  const featuredReveal = useReveal<HTMLElement>();
  const stepsReveal = useReveal<HTMLElement>();

  const primaryOffer = offers[0];
  const fallbackHeroImage = featuredProducts[0]?.images?.[0]?.url || null;
  const heroBannersEnabled = useFeatureFlag("heroBanners");
  const offersEnabled = useFeatureFlag("offers");
  const preOrderEnabled = useFeatureFlag("preOrder");

  return (
    <div className="bg-background">
      {/* HERO */}
      {heroBannersEnabled && (
        <HeroBannerSlider
          initialBanners={initialBanners}
          fallbackImageUrl={fallbackHeroImage}
          initialAutoplay={
            initialAutoplay ??
            (setting
              ? {
                  enabled: setting.bannerAutoplayEnabled ?? true,
                  seconds: setting.bannerAutoplaySeconds ?? 3,
                }
              : undefined)
          }
        />
      )}

      {/* CATEGORIES CHIPS */}
      {categories.length > 0 && (
        <section className="border-b border-border bg-white">
          <div className="container-page py-5">
            <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto sm:flex-wrap">
              <Link
                href="/shop"
                className="shrink-0 rounded-full border border-primary bg-brand-green-tint px-4 py-2 text-sm font-semibold whitespace-nowrap text-primary transition-colors hover:bg-brand-mint"
              >
                সব পণ্য
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="shrink-0 rounded-full border border-border bg-white px-4 py-2 text-sm font-medium whitespace-nowrap text-foreground transition-colors hover:border-primary hover:bg-brand-green-tint hover:text-primary"
                >
                  {pick(cat.nameBn, cat.nameEn)}
                  {cat._count ? ` (${formatNumber(cat._count.products)})` : ""}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SLIM OFFER STRIP */}
      {offersEnabled && primaryOffer && (
        <section className="container-page pt-8">
          <div className="flex flex-col gap-3 rounded-card border border-border border-l-4 border-l-primary bg-brand-green-tint px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full border border-brand-honey/40 bg-brand-honey-tint px-2.5 py-0.5 text-xs font-semibold text-foreground">
                অফার
              </span>
              <p className="text-base leading-relaxed font-semibold text-foreground">
                {pick(primaryOffer.title, primaryOffer.titleEn)}
              </p>
            </div>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="shrink-0 self-start sm:self-center"
            >
              <Link
                href={
                  primaryOffer.product?.slug
                    ? `/products/${primaryOffer.product.slug}`
                    : "/offers"
                }
              >
                অফার দেখুন
                <ArrowRight strokeWidth={1.75} />
              </Link>
            </Button>
          </div>
        </section>
      )}

      {/* FLASH SALES & COMBO BUNDLE DEALS */}
      <BundlesFlashShowcase className="container-page pt-8 md:pt-10" />

      {/* PRE-ORDER RUNNING (only when pre-order products exist) */}
      {preOrderEnabled && preOrderProducts.length > 0 && (
        <section className="cv-auto container-page pt-8 md:pt-10">
          <SectionHeading
            title={t("availability.homePreorderTitle")}
            description={t("availability.homePreorderSubtitle")}
            actionLabel={t("availability.browseShop")}
            actionHref="/shop?availability=preorder"
          />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {preOrderProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* FEATURED PRODUCTS */}
      {featuredProducts.length > 0 && (
        <section
          ref={featuredReveal.ref}
          className={`cv-auto container-page section-y ${featuredReveal.revealClassName}`}
        >
          <SectionHeading
            title="জনপ্রিয় পণ্য"
            description="আমাদের বাছাইকৃত ও সর্বাধিক পছন্দের খাঁটি পণ্য।"
            actionLabel="সব পণ্য দেখুন"
            actionHref="/shop"
          />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* HOW TO ORDER (3 STEPS) */}
      <section
        ref={stepsReveal.ref}
        className={`cv-auto border-y border-border bg-brand-green-tint section-y ${stepsReveal.revealClassName}`}
      >
        <div className="container-page">
          <SectionHeading
            align="center"
            title="সহজ ৩ ধাপে অর্ডার করুন"
            description="কোনো ঝামেলা ছাড়াই সরাসরি আপনার ঠিকানায় অর্ডার পৌঁছে যাবে।"
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
            {[
              {
                step: "১",
                title: "পণ্য বাছাই করুন",
                desc: "পছন্দের আম, খেজুরের গুড় বা মধু কার্টে যোগ করুন।",
              },
              {
                step: "২",
                title: "ঠিকানা ও পেমেন্ট দিন",
                desc: "নাম, ফোন, জেলা-থানা ও COD বা বিকাশ নির্বাচন করে অর্ডার কনফার্ম করুন।",
              },
              {
                step: "৩",
                title: "হোম ডেলিভারি পান",
                desc: "দ্রুত ডেলিভারিতে খাঁটি পণ্য বুঝে নিন এবং ট্র্যাকিং সুবিধা ব্যবহার করুন।",
              },
            ].map((s) => (
              <div
                key={s.step}
                className="flex flex-col gap-3 rounded-card border border-border bg-white p-6"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-brand-mint text-base font-bold text-primary">
                  {s.step}
                </span>
                <h3 className="text-lg leading-snug font-bold text-foreground">
                  {s.title}
                </h3>
                <p className="text-base leading-relaxed text-muted-foreground">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS (only when real data exists) */}
      {testimonials.length > 0 && (
        <section className="cv-auto container-page section-y">
          <SectionHeading align="center" title="গ্রাহকদের মতামত" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
            {testimonials.map((item) => (
              <figure
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-card border border-border bg-white p-6"
              >
                <blockquote className="text-base leading-relaxed text-foreground">
                  “{pick(item.content, item.contentEn)}”
                </blockquote>
                <figcaption className="border-t border-border pt-3 text-sm leading-relaxed">
                  <p className="font-semibold text-foreground">
                    {pick(item.name, item.nameEn)}
                  </p>
                  {(item.location || item.locationEn) && (
                    <p className="text-muted-foreground">
                      {pick(item.location, item.locationEn)}
                    </p>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="cv-auto border-t border-border bg-white section-y">
        <div className="container-page mx-auto max-w-3xl">
          <SectionHeading align="center" title="সচরাচর জিজ্ঞাসা" />
          <Accordion
            type="single"
            collapsible
            className="overflow-hidden rounded-card border border-border bg-white"
          >
            {FAQS.map((faq, idx) => (
              <AccordionItem
                key={faq.q}
                value={`faq-${idx}`}
                className="border-border px-5 sm:px-6"
              >
                <AccordionTrigger className="py-4 text-left text-base leading-relaxed font-semibold text-foreground hover:text-primary hover:no-underline">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="pb-4 text-base leading-relaxed text-muted-foreground">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* FACEBOOK PAGE LINK */}
      <section className="container-page pb-12 md:pb-16">
        <div className="flex flex-col items-start justify-between gap-4 rounded-card border border-border bg-brand-green-tint p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="space-y-1">
            <h2 className="text-subtitle text-foreground">
              আমাদের ফেসবুক পেজে যুক্ত থাকুন
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              মৌসুমি পণ্যের আপডেট ও নতুন অফার সবার আগে পেতে ফলো করুন।
            </p>
          </div>
          <Button asChild variant="outline" size="lg" className="shrink-0">
            <a
              href={
                setting?.facebookUrl || "https://www.facebook.com/mishtibag"
              }
              target="_blank"
              rel="noreferrer"
            >
              <FacebookIcon className="size-5" />
              Mishtibag Facebook
            </a>
          </Button>
        </div>
      </section>
    </div>
  );
}
