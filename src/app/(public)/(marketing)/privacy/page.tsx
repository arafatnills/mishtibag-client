import { Shield } from "lucide-react";
import { BrandNameText } from "@/components/shared/BrandText";
import PageHero from "@/components/shared/PageHero";

export default function PrivacyPage() {
  return (
    <>
      <PageHero
        title="গোপনীয়তা নীতি (Privacy Policy)"
        eyebrow="Privacy"
        icon={<Shield className="size-6 text-primary" strokeWidth={1.75} />}
        crumbs={[{ label: "হোম", href: "/" }, { label: "গোপনীয়তা নীতি" }]}
      />
      <div className="container-page max-w-4xl py-10 md:py-14">
        <div className="space-y-5 rounded-card border border-border bg-white p-6 text-base leading-relaxed text-muted-foreground sm:p-10">
          <p className="font-medium text-foreground">
            <BrandNameText /> আপনার ব্যক্তিগত তথ্যের গোপনীয়তা রক্ষায় প্রতিশ্রুতিবদ্ধ।
          </p>
          <ul className="list-disc space-y-3 pl-5">
            <li>
              অর্ডারের সময় সংগৃহীত আপনার নাম, ফোন নম্বর, ঠিকানা ও পেমেন্ট তথ্য শুধুমাত্র আপনার
              অর্ডার প্রসেসিং এবং ডেলিভারি সম্পন্ন করার জন্য ব্যবহৃত হয়।
            </li>
            <li>
              আমরা কোনো তৃতীয় পক্ষের কাছে আপনার ব্যক্তিগত তথ্য বিক্রি বা শেয়ার করি না।
            </li>
            <li>
              আপনার কার্টের তথ্য সুবিধার জন্য ব্রাউজারের localStorage-এ সংরক্ষিত থাকে।
            </li>
          </ul>
        </div>
      </div>
    </>
  );
}
