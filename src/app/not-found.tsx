import { Home, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center gap-6 py-16 text-center">
      <div className="flex size-28 items-center justify-center rounded-full bg-brand-red-tint text-4xl font-extrabold text-primary shadow-soft ring-8 ring-brand-red-tint/50">
        ৪০৪
      </div>
      <div className="max-w-md space-y-2">
        <h1 className="text-title text-foreground">পৃষ্ঠাটি খুঁজে পাওয়া যায়নি</h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          আপনি যে পৃষ্ঠাটি খুঁজছেন সেটি সরানো হয়েছে অথবা লিংকটি সঠিক নয়।
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild size="lg">
          <Link href="/">
            <Home />
            হোম পেজে যান
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/shop">
            <ShoppingBag />
            সব পণ্য দেখুন
          </Link>
        </Button>
      </div>
    </div>
  );
}
