import { RotateCcw } from "lucide-react";
import PageHero from "@/components/shared/PageHero";

export default function ReturnPolicyPage() {
  return (
    <>
      <PageHero
        title="রিটার্ন ও রিফান্ড নীতিমালা"
        eyebrow="Return & Refund Policy"
        icon={<RotateCcw className="size-6 text-primary" strokeWidth={1.75} />}
        crumbs={[
          { label: "হোম", href: "/" },
          { label: "রিটার্ন ও রিফান্ড নীতিমালা" },
        ]}
      />
      <div className="container-page max-w-4xl py-10 md:py-14">
        <div className="space-y-5 rounded-card border border-border bg-white p-6 text-base leading-relaxed text-muted-foreground sm:p-10">
          <p className="font-medium text-foreground">
            গ্রাহকের সন্তুষ্টিই আমাদের প্রধান লক্ষ্য। যেহেতু আমরা পচনশীল খাদ্যপণ্য (আম, গুড় ও
            মধু) সরবরাহ করি, তাই ডেলিভারি নেওয়ার সময়ই পণ্য দেখে নেওয়ার অনুরোধ করা হচ্ছে।
          </p>
          <ul className="list-disc space-y-3 pl-5">
            <li>
              পরিবহনকালে কোনো পণ্য ক্ষতিগ্রস্ত বা নষ্ট হলে ডেলিভারির ২৪ ঘণ্টার মধ্যে ছবি বা
              ভিডিওসহ আমাদের WhatsApp বা হটলাইনে জানান।
            </li>
            <li>
              অভিযোগ যাচাই সাপেক্ষে আমরা বিনামূল্যে রিপ্লেসমেন্ট অথবা বিকাশের মাধ্যমে সম্পূর্ণ টাকা
              রিফান্ড করব।
            </li>
            <li>
              অর্ডার কনফার্ম হওয়ার পর শিপমেন্টের আগে বাতিল করতে চাইলে দ্রুত আমাদের ফোন করুন।
            </li>
          </ul>
        </div>
      </div>
    </>
  );
}
