import type { Metadata, Viewport } from "next";
import { Noto_Sans_Bengali, Poppins } from "next/font/google";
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

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://mishtibag.com",
  ),
  title: {
    default: "Mishtibag — Pure Goodness, Naturally Yours | খাঁটি আম, গুড় ও মধু",
    template: "%s | Mishtibag",
  },
  description:
    "সরাসরি বাগান ও উৎস থেকে সংগ্রহকৃত ১০০% খাঁটি ও ভেজালমুক্ত আম, খেজুরের গুড় ও প্রাকৃতিক মধু — সারা বাংলাদেশে হোম ডেলিভারি।",
  keywords: [
    "Mishtibag",
    "মিষ্টিব্যাগ",
    "আম",
    "খেজুরের গুড়",
    "পাটালি গুড়",
    "মধু",
    "Mango Bangladesh",
    "Khejur Gur",
    "Pure Honey",
  ],
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
  openGraph: {
    title: "Mishtibag — Pure Goodness, Naturally Yours",
    description:
      "১০০% খাঁটি ও ভেজালমুক্ত আম, খেজুরের পাটালি গুড় ও প্রাকৃতিক মধু — সারা বাংলাদেশে হোম ডেলিভারি।",
    type: "website",
    locale: "bn_BD",
    siteName: "Mishtibag",
    images: [
      {
        url: "/logo.png",
        width: 800,
        height: 800,
        alt: "Mishtibag Logo",
      },
    ],
  },
};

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
