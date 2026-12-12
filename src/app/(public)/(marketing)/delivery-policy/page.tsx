import { Truck } from "lucide-react";
import { BrandNameText } from "@/components/shared/BrandText";
import PageHero from "@/components/shared/PageHero";

export default function DeliveryPolicyPage() {
  return (
    <>
      <PageHero
        title="ডেলিভারি নীতিমালা"
        eyebrow="Delivery Policy"
        icon={<Truck className="size-6 text-primary" strokeWidth={1.75} />}
        crumbs={[{ label: "হোম", href: "/" }, { label: "ডেলিভারি নীতিমালা" }]}
      />
      <div className="container-page max-w-4xl py-10 md:py-14">
        <div className="space-y-5 rounded-card border border-border bg-white p-6 text-base leading-relaxed text-muted-foreground sm:p-10">
          <p className="text-foreground font-medium">
            <BrandNameText /> সারা বাংলাদেশের ৬৪টি জেলা ও সকল উপজেলায় নির্ভরযোগ্য কুরিয়ার
            ও নিজস্ব ডেলিভারি নেটওয়ার্কের মাধ্যমে পণ্য পৌঁছে দেয়।
          </p>
          <ul className="list-disc space-y-3 pl-5">
            <li>
              <strong className="text-foreground">ডেলিভারি সময়:</strong> রাজশাহী ও
              ঢাকায় ২৪-৪৮ ঘণ্টা এবং দেশের অন্যান্য জেলায় ২-৪ কর্মদিবস।
            </li>
            <li>
              <strong className="text-foreground">ডেলিভারি চার্জ:</strong> রাজশাহী
              জেলা ৬০ টাকা, ঢাকা জেলা ৮০ টাকা এবং অন্যান্য জেলা ১৩০ টাকা (ক্যাম্পেইন ও নির্দিষ্ট
              অর্ডার মূল্যে ফ্রি ডেলিভারি প্রযোজ্য)।
            </li>
            <li>
              <strong className="text-foreground">প্যাকেজিং:</strong> আমের জন্য
              নিরাপদ ভেন্টিলেটেড ক্যারেট এবং গুড় ও মধুর জন্য ফুড-গ্রেড এয়ারটাইট কন্টেইনার
              ব্যবহার করা হয়।
            </li>
          </ul>
        </div>
      </div>
    </>
  );
}
