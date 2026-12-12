import type { Metadata, Viewport } from "next";
import { Noto_Sans_Bengali, Poppins } from "next/font/google";
import { buildOgImageUrl, getCanonicalSiteOrigin } from "@/lib/ogImage";
import { PREPAINT_THEME_SCRIPT } from "@/lib/siteConfig";
import { getStaticSiteConfig } from "@/lib/staticConfig";
import { cn } from "@/lib/utils";
import Providers from "@/providers";
import "./globals.css";

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-noto-sans-bengali",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-poppins",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getStaticSiteConfig();
  const brandEn = brand.shopNameEn || "Mishtibag";
  const brandBn = brand.shopName || "মিষ্টিবাগ";
  const taglineEn = brand.taglineEn || "Pure Goodness, Naturally Yours";
  const taglineBn = brand.tagline || "প্রকৃতির আসল স্বাদ, সরাসরি আপনার ঘরে";
  const ogImg = buildOgImageUrl(brand.ogImageUrl);
  const favicon = brand.faviconUrl || "/logo.png";
  const logoAlt = brand.logoAltEn || `${brandEn} Logo`;
  const isDefaultBrand = brandEn === "Mishtibag";
  const ogTitle = `${brandEn} — ${taglineEn}`;
  const ogDescription = isDefaultBrand
    ? "১০০% খাঁটি ও ভেজালমুক্ত আম, খেজুরের পাটালি গুড় ও প্রাকৃতিক মধু — সারা বাংলাদেশে হোম ডেলিভারি।"
    : taglineBn;

  return {
    metadataBase: new URL(getCanonicalSiteOrigin()),
    title: {
      default: isDefaultBrand
        ? "Mishtibag — Pure Goodness, Naturally Yours | খাঁটি আম, গুড় ও মধু"
        : `${brandEn} — ${taglineEn} | ${brandBn}`,
      template: `%s | ${brandEn}`,
    },
    description: isDefaultBrand
      ? "সরাসরি বাগান ও উৎস থেকে সংগ্রহকৃত ১০০% খাঁটি ও ভেজালমুক্ত আম, খেজুরের গুড় ও প্রাকৃতিক মধু — সারা বাংলাদেশে হোম ডেলিভারি।"
      : `${taglineBn} — ${brandBn}`,
    keywords: [
      brandEn,
      brandBn,
      "আম",
      "খেজুরের গুড়",
      "পাটালি গুড়",
      "মধু",
      "Mango Bangladesh",
      "Khejur Gur",
      "Pure Honey",
    ],
    icons: {
      icon: favicon,
      apple: favicon,
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      type: "website",
      locale: "bn_BD",
      siteName: brandEn,
      images: [
        {
          url: ogImg,
          width: 1200,
          height: 630,
          alt: logoAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [ogImg],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="bn"
      suppressHydrationWarning
      className={cn(
        "h-full antialiased",
        notoSansBengali.variable,
        poppins.variable,
        "font-sans",
      )}
    >
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Static pre-paint CSS variable loader with no user input */}
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_THEME_SCRIPT }} />
      </head>
      <body
        suppressHydrationWarning
        className={cn(
          "min-h-full flex flex-col bg-background text-foreground font-sans",
          notoSansBengali.className,
        )}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
