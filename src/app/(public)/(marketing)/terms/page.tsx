import { FileText } from "lucide-react";
import { BrandNameText } from "@/components/shared/BrandText";
import PageHero from "@/components/shared/PageHero";

export default function TermsPage() {
  return (
    <>
      <PageHero
        title="শর্তাবলী (Terms & Conditions)"
        eyebrow="Terms"
        icon={<FileText className="size-6 text-primary" strokeWidth={1.75} />}
        crumbs={[{ label: "হোম", href: "/" }, { label: "শর্তাবলী" }]}
      />
      <div className="container-page max-w-4xl py-10 md:py-14">
        <div className="space-y-5 rounded-card border border-border bg-white p-6 text-base leading-relaxed text-muted-foreground sm:p-10">
          <p className="font-medium text-foreground">
            <BrandNameText /> ওয়েবসাইট ব্যবহার ও অর্ডার করার মাধ্যমে আপনি নিচের শর্তগুলোতে
            সম্মতি প্রদান করছেন:
          </p>
          <ul className="list-disc space-y-3 pl-5">
            <li>
              অর্ডার করার সময় সঠিক নাম, সচল মোবাইল নম্বর এবং সম্পূর্ণ ঠিকানা প্রদান করতে হবে।
            </li>
            <li>
              বিকাশ পেমেন্টের ক্ষেত্রে সঠিক TrxID প্রদান করতে হবে; ভুয়া বা ভুল TrxID দিলে
              অর্ডার বাতিল করার অধিকার <BrandNameText /> সংরক্ষণ করে।
            </li>
            <li>মৌসুমি পণ্যের প্রাপ্যতা ও দাম বাজার ও মৌসুম অনুযায়ী পরিবর্তিত হতে পারে।</li>
          </ul>
        </div>
      </div>
    </>
  );
}
