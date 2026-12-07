"use client";

import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gift,
  Leaf,
  PackageCheck,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FacebookIcon } from "@/components/shared/BrandIcons";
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
  usePublicBanners,
  usePublicCategories,
  usePublicOffers,
  usePublicProducts,
  usePublicTestimonials,
  useSiteSettings,
} from "@/hooks";
import { useReveal } from "@/hooks/useReveal";
import { useTranslation } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/imageUrl";
import type {
  Banner,
  Category,
  Offer,
  Product,
  SiteSetting,
  Testimonial,
} from "@/types";

interface HomeClientProps {
  initialBanners: Banner[];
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
  initialCategories,
  initialFeaturedProducts,
  initialOffers,
  initialTestimonials,
  initialSetting,
}: HomeClientProps) {
  const { data: bannersRes } = usePublicBanners();
  const { data: categoriesRes } = usePublicCategories();
  const { data: featuredRes } = usePublicProducts({ featured: true, limit: 8 });
  const { data: offersRes } = usePublicOffers();
  const { data: testimonialsRes } = usePublicTestimonials();
  const { data: settingRes } = useSiteSettings();

  const banners =
    bannersRes?.data && bannersRes.data.length > 0
      ? bannersRes.data
      : initialBanners;
  const categories =
    categoriesRes?.data && categoriesRes.data.length > 0
      ? categoriesRes.data
      : initialCategories;
  const featuredProducts =
    featuredRes?.data && featuredRes.data.length > 0
      ? featuredRes.data
      : initialFeaturedProducts;
  const offers =
    offersRes?.data && offersRes.data.length > 0
      ? offersRes.data
      : initialOffers;
  const testimonials =
    testimonialsRes?.data && testimonialsRes.data.length > 0
      ? testimonialsRes.data
      : initialTestimonials;
  const setting = settingRes?.data || initialSetting;

  const [slide, setSlide] = useState(0);
  const { pick, formatPrice, formatNumber } = useTranslation();
  const featuredReveal = useReveal<HTMLElement>();
  const whyReveal = useReveal<HTMLElement>();

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setSlide((prev) => (prev + 1) % banners.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [banners.length]);

  const currentBanner = banners[slide] || banners[0];
  const primaryOffer = offers[0];

  return (
    <div className="overflow-x-clip">
      {/* HERO */}
      <section className="relative overflow-hidden bg-muted">
        <div className="pointer-events-none absolute inset-0 bg-honeycomb opacity-55" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -left-24 size-96 rounded-full bg-[radial-gradient(circle,rgb(242_165_22/0.22)_0%,transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -bottom-32 size-[28rem] rounded-full bg-[radial-gradient(circle,rgb(187_2_14/0.09)_0%,transparent_70%)]"
        />

        <div className="container-page relative grid items-center gap-10 py-10 md:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20">
          <div className="animate-fade-up space-y-6 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-semibold leading-relaxed text-secondary shadow-sm ring-1 ring-border">
              <Leaf className="size-4" />
              Pure Goodness, Naturally Yours
            </span>
            <h1 className="text-hero text-foreground">
              {pick(currentBanner?.title, currentBanner?.titleEn) ||
                "খাঁটি আম, খেজুরের গুড় ও মধু — সরাসরি আপনার ঘরে"}
            </h1>
            <p className="max-w-xl text-lead text-muted-foreground">
              {pick(currentBanner?.subtitle, currentBanner?.subtitleEn) ||
                "বাগান ও উৎস থেকে সরাসরি সংগ্রহ করা ১০০% ভেজালমুক্ত পণ্য — সারা বাংলাদেশে হোম ডেলিভারি।"}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Button asChild size="lg">
                <Link href={currentBanner?.link || "/shop"}>
                  {pick(
                    currentBanner?.buttonText,
                    currentBanner?.buttonTextEn,
                  ) || "এখনই অর্ডার করুন"}
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/offers">বিশেষ অফার দেখুন</Link>
              </Button>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-sm leading-relaxed font-medium text-foreground/80">
              {["ফরমালিনমুক্ত", "ক্যাশ অন ডেলিভারি", "সারা দেশে ডেলিভারি"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-secondary" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="animate-fade-in relative lg:col-span-6">
            <div className="hero-float-desktop relative mx-auto aspect-[4/3] w-full max-w-2xl">
              <div className="absolute inset-2 rotate-3 rounded-[2rem] bg-brand-mango/30" />
              <div className="absolute inset-0 overflow-hidden rounded-[2rem] bg-white shadow-lift ring-1 ring-border">
                {banners.map((b, idx) => (
                  <Image
                    key={b.id}
                    src={optimizeImageUrl(b.imageUrl, 900)}
                    alt={pick(b.title, b.titleEn)}
                    fill
                    priority={idx === 0}
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className={`object-cover transition-opacity duration-500 ${
                      idx === slide ? "opacity-100" : "opacity-0"
                    }`}
                  />
                ))}
                {banners.length === 0 && (
                  <Image
                    src="/logo.png"
                    alt="Mishtibag"
                    fill
                    className="object-contain p-10"
                  />
                )}
              </div>

              <div className="absolute -bottom-4 left-4 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-lift ring-1 ring-border sm:-left-4">
                <span className="flex size-10 items-center justify-center rounded-full bg-brand-green-tint text-secondary">
                  <ShieldCheck className="size-5" />
                </span>
                <div className="leading-snug">
                  <p className="text-sm font-bold text-foreground">১০০% খাঁটি</p>
                  <p className="text-xs text-muted-foreground">
                    ভেজালমুক্ত নিশ্চয়তা
                  </p>
                </div>
              </div>

              {banners.length > 1 && (
                <div className="absolute right-4 -bottom-5 flex items-center gap-2 rounded-full bg-white px-2 py-1.5 shadow-lift ring-1 ring-border">
                  <button
                    type="button"
                    onClick={() =>
                      setSlide((s) => (s - 1 + banners.length) % banners.length)
                    }
                    className="flex size-8 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted"
                    aria-label="Previous banner"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <div className="flex gap-1.5">
                    {banners.map((b, idx) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSlide(idx)}
                        className={`h-2 rounded-full transition-all ${
                          idx === slide ? "w-6 bg-primary" : "w-2 bg-border"
                        }`}
                        aria-label={`Slide ${idx + 1}`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSlide((s) => (s + 1) % banners.length)}
                    className="flex size-8 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted"
                    aria-label="Next banner"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="cv-auto container-page section-y">
        <SectionHeading
          eyebrow="আমাদের ক্যাটাগরি"
          title="প্রকৃতির সেরা ৩ উপহার"
          description="আম, খেজুরের গুড় আর মধু — প্রতিটি পণ্য বাছাই করা, খাঁটি ও সতেজ।"
          actionLabel="সব পণ্য দেখুন"
          actionHref="/shop"
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="card-hover-lift group relative isolate block aspect-[16/8] overflow-hidden rounded-3xl bg-muted shadow-soft ring-1 ring-border sm:aspect-[4/5]"
            >
              <Image
                src={optimizeImageUrl(cat.imageUrl, 600)}
                alt={pick(cat.nameBn, cat.nameEn)}
                fill
                loading="lazy"
                sizes="(min-width: 640px) 33vw, 100vw"
                className="card-img-zoom object-cover"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                <div className="space-y-1.5">
                  <h3 className="text-2xl leading-snug font-extrabold text-white">
                    {pick(cat.nameBn, cat.nameEn)}
                  </h3>
                  <p className="text-sm leading-relaxed text-white/80">
                    {cat.nameEn}
                    {cat._count
                      ? ` · ${formatNumber(cat._count.products)}টি পণ্য`
                      : ""}
                  </p>
                </div>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-primary transition-transform group-hover:translate-x-1">
                  <ArrowRight className="size-5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* OFFER BANNER */}
      <section className="cv-auto container-page pb-4">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-linear-to-br from-brand-gur via-primary to-brand-red-dark p-6 text-white shadow-lift sm:p-10 lg:p-14">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-honeycomb opacity-40" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-16 -z-10 size-80 rounded-full bg-[radial-gradient(circle,rgb(252_155_4/0.35)_0%,transparent_70%)]"
          />
          <div className="grid items-center gap-8 md:grid-cols-12">
            <div className="space-y-4 md:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-mango px-3.5 py-1.5 text-sm font-bold leading-relaxed text-foreground">
                <Gift className="size-4" />
                সীমিত সময়ের বিশেষ অফার
              </span>
              <h2 className="text-title text-white">
                {pick(primaryOffer?.title, primaryOffer?.titleEn) ||
                  "পাটালি গুড় ৩৯৯ টাকা/কেজি — ৫ কেজি নিলে ১ কেজি ফ্রি!"}
              </h2>
              <p className="max-w-xl text-base leading-relaxed text-white/90 md:text-lg">
                {primaryOffer?.description ||
                  "খাঁটি খেজুরের পাটালি গুড় প্রতি কেজি মাত্র ৩৯৯ টাকা। ৫ কেজি একসাথে অর্ডার করলেই ১ কেজি পাটালি গুড় সম্পূর্ণ ফ্রি (মোট ৬ কেজি পাবেন)!"}{" "}
                কার্টে যোগ করলেই অফারটি স্বয়ংক্রিয়ভাবে প্রয়োগ হবে।
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Button asChild size="lg" variant="accent">
                  <Link
                    href={
                      primaryOffer?.product?.slug
                        ? `/products/${primaryOffer.product.slug}`
                        : "/offers"
                    }
                  >
                    <Sparkles />
                    এখনই অফারটি নিন
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-white/40 bg-white/10 text-white hover:border-white hover:bg-white hover:text-primary"
                >
                  <Link href="/offers">সকল অফার দেখুন</Link>
                </Button>
              </div>
            </div>
            <div className="md:col-span-5">
              <div className="mx-auto w-full max-w-xs rounded-3xl bg-white p-6 text-center text-foreground shadow-lift">
                <p className="text-sm font-semibold leading-relaxed text-brand-gur">
                  মেগা কম্বো সেভিংস
                </p>
                <p className="mt-1 text-5xl leading-tight font-extrabold text-primary">
                  {formatPrice(primaryOffer?.product?.basePrice || 399)}
                  <span className="text-lg font-semibold text-muted-foreground">
                    /কেজি
                  </span>
                </p>
                <div className="mt-4 rounded-2xl bg-secondary px-4 py-2.5 text-base leading-relaxed font-bold text-white">
                  ৫ কেজি + ১ কেজি ফ্রি = ৬ কেজি
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section
        ref={featuredReveal.ref}
        className={`cv-auto container-page section-y ${featuredReveal.revealClassName}`}
      >
        <SectionHeading
          eyebrow="সেরা কালেকশন"
          tone="red"
          title="জনপ্রিয় ও বাছাইকৃত পণ্য"
          description="যেগুলো আমাদের গ্রাহকরা সবচেয়ে বেশি পছন্দ করেন।"
          actionLabel="সব পণ্য দেখুন"
          actionHref="/shop"
        />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section
        ref={whyReveal.ref}
        className={`cv-auto section-y border-y border-border bg-muted ${whyReveal.revealClassName}`}
      >
        <div className="container-page">
          <SectionHeading
            align="center"
            eyebrow="কেন মিষ্টিব্যাগ সেরা?"
            title="খাঁটি পণ্যের বিশ্বস্ত ঠিকানা"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-4">
            {[
              {
                icon: Leaf,
                title: "১০০% খাঁটি ও প্রাকৃতিক",
                desc: "কোনো ফরমালিন, কার্বাইড, কৃত্রিম চিনি বা ক্ষতিকর রাসায়নিক নেই।",
                bg: "bg-brand-green-tint text-secondary",
              },
              {
                icon: ShieldCheck,
                title: "সরাসরি উৎস থেকে সংগ্রহ",
                desc: "রাজশাহীর বাগান, যশোরের গাছি ও সুন্দরবনের মৌয়ালদের থেকে সরাসরি সংগ্রহ।",
                bg: "bg-brand-red-tint text-primary",
              },
              {
                icon: PackageCheck,
                title: "নিরাপদ ও পরিচ্ছন্ন প্যাকিং",
                desc: "ফুড-গ্রেড জার ও শক্তিশালী ক্যারেটে প্যাকিং যাতে অক্ষত অবস্থায় পৌঁছায়।",
                bg: "bg-[#FFF1D6] text-brand-gur",
              },
              {
                icon: Truck,
                title: "ক্যাশ অন ডেলিভারি সুবিধা",
                desc: "সারা বাংলাদেশে হোম ডেলিভারি — পণ্য হাতে পেয়ে নিশ্চিন্তে পেমেন্ট করুন।",
                bg: "bg-brand-green-tint text-secondary",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="card-hover-lift group rounded-3xl border border-border bg-white p-6 shadow-soft"
              >
                <div
                  className={`mb-4 flex size-14 items-center justify-center rounded-2xl ${item.bg}`}
                >
                  <item.icon className="size-7" />
                </div>
                <h3 className="mb-2 text-lg leading-snug font-bold text-foreground">
                  {item.title}
                </h3>
                <p className="text-base leading-relaxed text-muted-foreground">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="container-page section-y">
        <SectionHeading
          align="center"
          tone="red"
          eyebrow="সহজ অর্ডার প্রক্রিয়া"
          title="মাত্র ৩টি ধাপে অর্ডার করুন"
        />
        <div className="relative grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-8">
          <div className="pointer-events-none absolute top-10 right-[16%] left-[16%] hidden border-t-2 border-dashed border-border md:block" />
          {[
            {
              step: "১",
              title: "পছন্দের পণ্য বাছাই করুন",
              desc: "আম, খেজুরের গুড় বা মধু থেকে আপনার পছন্দের ওজন ও পরিমাণ কার্টে যোগ করুন।",
            },
            {
              step: "২",
              title: "ঠিকানা ও পেমেন্ট দিন",
              desc: "নাম, ফোন নম্বর, জেলা-থানা ও ঠিকানা দিয়ে COD বা বিকাশ নির্বাচন করে অর্ডার কনফার্ম করুন।",
            },
            {
              step: "৩",
              title: "ঘরে বসে ডেলিভারি পান",
              desc: "আমরা দ্রুততম সময়ে আপনার ঠিকানায় খাঁটি পণ্য পৌঁছে দেব এবং ট্র্যাকিং সুবিধা থাকছে।",
            },
          ].map((s) => (
            <div
              key={s.step}
              className="relative flex flex-col items-center gap-3 rounded-3xl border border-border bg-white p-6 text-center shadow-soft"
            >
              <div className="flex size-14 items-center justify-center rounded-full bg-primary text-2xl leading-snug font-extrabold text-white shadow-brand ring-8 ring-brand-red-tint">
                {s.step}
              </div>
              <h3 className="text-lg leading-snug font-bold text-foreground">
                {s.title}
              </h3>
              <p className="text-base leading-relaxed text-muted-foreground">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      {testimonials.length > 0 && (
        <section className="section-y border-y border-border bg-muted">
          <div className="container-page">
            <SectionHeading
              align="center"
              eyebrow="গ্রাহকদের মতামত"
              title="আমাদের সন্তুষ্ট ক্রেতারা যা বলছেন"
            />
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
              {testimonials.map((t) => (
                <figure
                  key={t.id}
                  className="relative flex flex-col justify-between gap-5 rounded-3xl border border-border bg-white p-6 shadow-soft"
                >
                  <Quote className="absolute top-5 right-5 size-8 text-brand-mango/40" />
                  <div className="space-y-3">
                    <div className="flex gap-1">
                      {Array.from({ length: t.rating }).map((_, i) => (
                        <Star
                          key={`${t.id}-star-${i}`}
                          className="size-4 fill-brand-mango text-brand-mango"
                        />
                      ))}
                    </div>
                    <blockquote className="text-base leading-relaxed text-foreground">
                      {pick(t.content, t.contentEn)}
                    </blockquote>
                  </div>
                  <figcaption className="flex items-center gap-3 border-t border-border pt-4">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-red-tint text-lg font-bold text-primary">
                      {pick(t.name, t.nameEn).charAt(0)}
                    </span>
                    <div className="min-w-0 leading-snug">
                      <p className="text-base font-bold text-foreground">
                        {pick(t.name, t.nameEn)}
                      </p>
                      {(t.location || t.locationEn) && (
                        <p className="text-sm text-muted-foreground">
                          {pick(t.location, t.locationEn)}
                        </p>
                      )}
                    </div>
                    <CheckCircle2 className="ml-auto size-5 shrink-0 text-secondary" />
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="container-page section-y">
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            align="center"
            tone="red"
            eyebrow="সচরাচর জিজ্ঞাসা"
            title="আপনার প্রশ্নগুলোর উত্তর"
          />
          <Accordion
            type="single"
            collapsible
            className="overflow-hidden rounded-3xl border border-border bg-white shadow-soft"
          >
            {FAQS.map((faq, idx) => (
              <AccordionItem
                key={faq.q}
                value={`faq-${idx}`}
                className="border-border px-5 sm:px-6"
              >
                <AccordionTrigger className="py-5 text-left text-base leading-relaxed font-bold text-foreground hover:text-primary hover:no-underline sm:text-lg">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-base leading-relaxed text-muted-foreground">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* FACEBOOK CTA */}
      <section className="container-page pb-12 md:pb-20">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-brand-green-tint p-8 ring-1 ring-secondary/15 sm:p-10 lg:p-12">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-dots opacity-60" />
          <div className="flex flex-col items-center justify-between gap-6 text-center md:flex-row md:text-left">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-subtitle text-foreground">
                নতুন মৌসুমের আপডেট ও অফার পেতে যুক্ত থাকুন
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground md:text-lg">
                আমাদের ফেসবুক পেজে ফলো করুন — বাগানের লাইভ ভিডিও ও মৌসুমি অফার সবার আগে
                পেতে।
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="shrink-0 bg-[#1877F2] hover:bg-[#1465D8] hover:shadow-none"
            >
              <a
                href={
                  setting?.facebookUrl || "https://www.facebook.com/mishtibag"
                }
                target="_blank"
                rel="noreferrer"
              >
                <FacebookIcon className="size-5" />
                Mishtibag Facebook পেজ
              </a>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
