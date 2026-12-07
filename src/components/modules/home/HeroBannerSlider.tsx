"use client";

import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicBanners } from "@/hooks";
import { useTranslation } from "@/lib/i18n";
import { optimizeImageUrl } from "@/lib/imageUrl";
import { cn } from "@/lib/utils";
import type { Banner, BannerAutoplaySettings } from "@/types";

interface HeroBannerSliderProps {
  initialBanners: Banner[];
  fallbackImageUrl?: string | null;
  initialAutoplay?: BannerAutoplaySettings;
}

const DEFAULT_HERO_TITLE_BN = "খাঁটি আম, খেজুরের গুড় ও প্রাকৃতিক মধু";
const DEFAULT_HERO_SUBTITLE_BN =
  "সরাসরি বাগান ও উৎস থেকে সংগ্রহকৃত ভেজালমুক্ত পণ্য — সারা বাংলাদেশে হোম ডেলিভারি।";
const DEFAULT_CTA_BN = "পণ্য দেখুন";

function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

export default function HeroBannerSlider({
  initialBanners,
  fallbackImageUrl = null,
  initialAutoplay,
}: HeroBannerSliderProps) {
  const { t, pick, formatNumber } = useTranslation();
  const { data: bannersRes, isLoading } = usePublicBanners();

  const { banners, autoplay } = useMemo(() => {
    const raw = bannersRes?.data;
    if (raw && !Array.isArray(raw)) {
      return {
        banners: raw.banners ?? [],
        autoplay: raw.autoplay ?? {
          enabled: initialAutoplay?.enabled ?? true,
          seconds: initialAutoplay?.seconds ?? 3,
        },
      };
    }
    if (Array.isArray(raw) && raw.length > 0) {
      return {
        banners: raw,
        autoplay: {
          enabled: initialAutoplay?.enabled ?? true,
          seconds: initialAutoplay?.seconds ?? 3,
        },
      };
    }
    return {
      banners: initialBanners,
      autoplay: {
        enabled: initialAutoplay?.enabled ?? true,
        seconds: initialAutoplay?.seconds ?? 3,
      },
    };
  }, [bannersRes, initialBanners, initialAutoplay]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTouched, setIsTouched] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [isInView, setIsInView] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [livePolite, setLivePolite] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchDeltaX = useRef<number>(0);

  const slideCount = banners.length;
  const clampedIndex =
    slideCount > 0 ? Math.min(activeIndex, slideCount - 1) : 0;

  useEffect(() => {
    if (activeIndex >= slideCount && slideCount > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, slideCount]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) =>
      setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Pause when browser tab is hidden
  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVis = () => setIsTabVisible(document.visibilityState === "visible");
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Pause when hero slider leaves viewport
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.25 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const goToSlide = useCallback(
    (nextIndex: number, manual = true) => {
      if (slideCount <= 1) return;
      if (manual) setLivePolite(true);
      setActiveIndex(((nextIndex % slideCount) + slideCount) % slideCount);
    },
    [slideCount],
  );

  const shouldAutoplay =
    slideCount > 1 &&
    autoplay.enabled &&
    !isHovered &&
    !isFocused &&
    !isTouched &&
    isTabVisible &&
    isInView &&
    !prefersReducedMotion;

  useEffect(() => {
    if (!shouldAutoplay) return;
    const intervalMs = Math.min(10, Math.max(2, autoplay.seconds || 3)) * 1000;
    const timer = window.setInterval(() => {
      setLivePolite(false);
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [shouldAutoplay, autoplay.seconds, slideCount]);

  // Loading skeleton only when we have no static initialBanners
  if (isLoading && banners.length === 0 && !fallbackImageUrl) {
    return (
      <section className="hero-wash border-b border-border">
        <div className="container-page grid items-center gap-8 py-10 md:py-14 lg:grid-cols-12 lg:gap-12 lg:py-16">
          <div className="space-y-4 lg:col-span-6">
            <Skeleton className="h-12 w-4/5" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-12 w-40 rounded-xl" />
          </div>
          <div className="lg:col-span-6">
            <Skeleton className="aspect-[16/10] w-full rounded-card sm:aspect-[4/3]" />
          </div>
        </div>
      </section>
    );
  }

  // Fallback calm static hero when 0 active banners
  if (slideCount === 0) {
    return (
      <section className="hero-wash border-b border-border">
        <div className="container-page grid items-center gap-8 py-10 md:py-14 lg:grid-cols-12 lg:gap-12 lg:py-16">
          <div className="space-y-5 lg:col-span-6">
            <h1 className="text-hero text-foreground">
              {DEFAULT_HERO_TITLE_BN}
            </h1>
            <p className="max-w-lg text-lead text-muted-foreground">
              {DEFAULT_HERO_SUBTITLE_BN}
            </p>
            <div>
              <Button asChild size="lg">
                <Link href="/shop">
                  {DEFAULT_CTA_BN}
                  <ArrowRight strokeWidth={1.75} />
                </Link>
              </Button>
            </div>
          </div>

          {fallbackImageUrl && (
            <div className="lg:col-span-6">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-card border border-border bg-brand-green-tint">
                <img
                  src={optimizeImageUrl(fallbackImageUrl, 900)}
                  alt="Mishtibag খাঁটি পণ্য"
                  loading="eager"
                  fetchPriority="high"
                  decoding="sync"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  if (slideCount === 1) {
    const banner = banners[0];
    const title = pick(banner.title, banner.titleEn) || DEFAULT_HERO_TITLE_BN;
    const subtitle = pick(banner.subtitle, banner.subtitleEn);
    const buttonLabel =
      pick(banner.buttonText, banner.buttonTextEn) || DEFAULT_CTA_BN;
    const altText =
      pick(banner.altText, banner.altTextEn) ||
      title ||
      "Mishtibag Hero Banner";
    const desktopImg = banner.imageUrl;
    const mobileImg = banner.mobileImageUrl || banner.imageUrl;
    const targetLink = banner.link || "/shop";
    const external = isExternalUrl(targetLink);

    return (
      <section className="hero-wash border-b border-border">
        <div className="container-page grid items-center gap-8 py-10 md:py-14 lg:grid-cols-12 lg:gap-12 lg:py-16">
          <div className="space-y-5 lg:col-span-6">
            <h1 className="text-hero text-foreground">{title}</h1>
            {subtitle && (
              <p className="max-w-lg text-lead text-muted-foreground">
                {subtitle}
              </p>
            )}
            <div>
              <Button asChild size="lg">
                {external ? (
                  <a
                    href={targetLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {buttonLabel}
                    <ArrowRight strokeWidth={1.75} />
                  </a>
                ) : (
                  <Link href={targetLink}>
                    {buttonLabel}
                    <ArrowRight strokeWidth={1.75} />
                  </Link>
                )}
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card border border-border bg-brand-green-tint sm:aspect-[4/3]">
              <picture className="block h-full w-full">
                <source
                  media="(min-width: 768px)"
                  srcSet={`${optimizeImageUrl(desktopImg, 800)} 800w, ${optimizeImageUrl(desktopImg, 1200)} 1200w, ${optimizeImageUrl(desktopImg, 1600)} 1600w`}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                />
                <img
                  src={optimizeImageUrl(mobileImg, 800)}
                  srcSet={`${optimizeImageUrl(mobileImg, 600)} 600w, ${optimizeImageUrl(mobileImg, 900)} 900w`}
                  sizes="100vw"
                  alt={altText}
                  loading="eager"
                  fetchPriority="high"
                  decoding="sync"
                  className="h-full w-full object-cover"
                />
              </picture>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label={t("hero.sliderLabel")}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
      onTouchStart={(e) => {
        setIsTouched(true);
        touchStartX.current = e.touches[0]?.clientX ?? null;
        touchDeltaX.current = 0;
      }}
      onTouchMove={(e) => {
        if (touchStartX.current !== null && e.touches[0]) {
          touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
        }
      }}
      onTouchEnd={() => {
        const delta = touchDeltaX.current;
        touchStartX.current = null;
        touchDeltaX.current = 0;
        if (Math.abs(delta) >= 40) {
          goToSlide(delta < 0 ? clampedIndex + 1 : clampedIndex - 1, true);
        }
        window.setTimeout(() => setIsTouched(false), 600);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          goToSlide(clampedIndex - 1, true);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          goToSlide(clampedIndex + 1, true);
        }
      }}
      className="hero-wash relative border-b border-border outline-none"
    >
      <div aria-live={livePolite ? "polite" : "off"} className="sr-only">
        {t("hero.slideOf", {
          current: formatNumber(clampedIndex + 1),
          total: formatNumber(slideCount),
        })}
      </div>

      <div className="container-page relative py-10 md:py-14 lg:py-16">
        <div className="overflow-hidden">
          <div
            className={cn(
              "flex",
              prefersReducedMotion
                ? "transition-none"
                : "transition-transform duration-500 ease-out",
            )}
            style={{ transform: `translateX(-${clampedIndex * 100}%)` }}
          >
            {banners.map((banner, idx) => {
              const title =
                pick(banner.title, banner.titleEn) || DEFAULT_HERO_TITLE_BN;
              const subtitle = pick(banner.subtitle, banner.subtitleEn);
              const buttonLabel =
                pick(banner.buttonText, banner.buttonTextEn) || DEFAULT_CTA_BN;
              const altText =
                pick(banner.altText, banner.altTextEn) ||
                title ||
                "Mishtibag Hero Banner";
              const desktopImg = banner.imageUrl;
              const mobileImg = banner.mobileImageUrl || banner.imageUrl;
              const targetLink = banner.link || "/shop";
              const external = isExternalUrl(targetLink);
              const isPrimarySlide = idx === 0;
              const HeadingTag = isPrimarySlide ? "h1" : "h2";

              return (
                <article
                  key={banner.id}
                  aria-label={`${formatNumber(idx + 1)} / ${formatNumber(slideCount)}: ${title}`}
                  aria-hidden={idx !== clampedIndex}
                  className="grid w-full shrink-0 items-center gap-8 lg:grid-cols-12 lg:gap-12"
                >
                  <div className="space-y-5 lg:col-span-6">
                    <HeadingTag className="text-hero text-foreground">
                      {title}
                    </HeadingTag>
                    {subtitle && (
                      <p className="max-w-lg text-lead text-muted-foreground">
                        {subtitle}
                      </p>
                    )}
                    <div>
                      <Button asChild size="lg">
                        {external ? (
                          <a
                            href={targetLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            tabIndex={idx !== clampedIndex ? -1 : undefined}
                          >
                            {buttonLabel}
                            <ArrowRight strokeWidth={1.75} />
                          </a>
                        ) : (
                          <Link
                            href={targetLink}
                            tabIndex={idx !== clampedIndex ? -1 : undefined}
                          >
                            {buttonLabel}
                            <ArrowRight strokeWidth={1.75} />
                          </Link>
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card border border-border bg-brand-green-tint sm:aspect-[4/3]">
                      <picture className="block h-full w-full">
                        <source
                          media="(min-width: 768px)"
                          srcSet={`${optimizeImageUrl(desktopImg, 800)} 800w, ${optimizeImageUrl(desktopImg, 1200)} 1200w, ${optimizeImageUrl(desktopImg, 1600)} 1600w`}
                          sizes="(min-width: 1024px) 50vw, 100vw"
                        />
                        <img
                          src={optimizeImageUrl(mobileImg, 800)}
                          srcSet={`${optimizeImageUrl(mobileImg, 600)} 600w, ${optimizeImageUrl(mobileImg, 900)} 900w`}
                          sizes="100vw"
                          alt={altText}
                          loading={isPrimarySlide ? "eager" : "lazy"}
                          fetchPriority={isPrimarySlide ? "high" : "auto"}
                          decoding={isPrimarySlide ? "sync" : "async"}
                          className="h-full w-full object-cover"
                        />
                      </picture>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Desktop Previous / Next controls & Pagination dots */}
        <div className="mt-6 flex items-center justify-between gap-4">
          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              onClick={() => goToSlide(clampedIndex - 1, true)}
              aria-label={t("hero.prevSlide")}
              className="inline-flex size-11 items-center justify-center rounded-xl border border-[#E4ECE3] bg-white text-[#1B2B1F] transition-colors hover:border-[#0A7D35]/40 hover:bg-[#F7FDF6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A7D35]"
            >
              <ChevronLeft className="size-5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => goToSlide(clampedIndex + 1, true)}
              aria-label={t("hero.nextSlide")}
              className="inline-flex size-11 items-center justify-center rounded-xl border border-[#E4ECE3] bg-white text-[#1B2B1F] transition-colors hover:border-[#0A7D35]/40 hover:bg-[#F7FDF6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A7D35]"
            >
              <ChevronRight className="size-5" strokeWidth={1.75} />
            </button>
          </div>

          <div
            role="tablist"
            aria-label={t("hero.sliderLabel")}
            className="mx-auto flex items-center gap-2 md:mx-0"
          >
            {banners.map((banner, idx) => {
              const active = idx === clampedIndex;
              return (
                <button
                  key={banner.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={t("hero.goToSlide", {
                    index: formatNumber(idx + 1),
                  })}
                  onClick={() => goToSlide(idx, true)}
                  className="inline-flex min-h-11 min-w-8 items-center justify-center px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A7D35]"
                >
                  <span
                    className={cn(
                      "block h-2 rounded-full transition-all",
                      active
                        ? "w-7 bg-[#0A7D35]"
                        : "w-2.5 bg-[#E4ECE3] hover:bg-[#2B9044]/50",
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
