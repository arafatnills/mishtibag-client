import { Leaf, ShieldCheck, Truck } from "lucide-react";
import Image from "next/image";
import PageHero from "@/components/shared/PageHero";

export default function AboutPage() {
  return (
    <>
      <PageHero
        title="মিষ্টিব্যাগ (Mishtibag) সম্পর্কে"
        eyebrow="Pure Goodness, Naturally Yours"
        description="প্রকৃতির আসল স্বাদ কোনো কারখানায় তৈরি হয় না — সরাসরি বাগান, খেজুর গাছ ও মৌচাক থেকে আপনার ঘরে।"
        crumbs={[{ label: "হোম", href: "/" }, { label: "আমাদের সম্পর্কে" }]}
      />

      <div className="container-page space-y-12 py-10 md:py-16">
        <div className="grid items-center gap-8 rounded-3xl border border-border bg-muted p-6 shadow-soft sm:p-10 md:grid-cols-12">
          <div className="flex justify-center md:col-span-4">
            <Image
              src="/logo.png"
              alt="Mishtibag"
              width={220}
              height={220}
              className="rounded-full border-4 border-white bg-white shadow-lift"
            />
          </div>
          <div className="space-y-4 md:col-span-8">
            <h2 className="text-subtitle text-foreground">
              আমাদের গল্প ও প্রতিশ্রুতি
            </h2>
            <p className="text-lead text-muted-foreground">
              মিষ্টিব্যাগ বিশ্বাস করে প্রকৃতির আসল স্বাদ আসে বাগান, খেজুর গাছ আর মৌমাছির চাক
              থেকে। আমরা বাংলাদেশের তিনটি সেরা ঐতিহ্যবাহী পণ্য —{" "}
              <strong className="text-foreground">
                রাজশাহী ও চাঁপাইনবাবগঞ্জের আম
              </strong>
              ,{" "}
              <strong className="text-foreground">
                যশোর-রাজশাহীর খাঁটি খেজুরের গুড়
              </strong>{" "}
              এবং{" "}
              <strong className="text-foreground">
                সুন্দরবন ও চলনবিলের প্রাকৃতিক মধু
              </strong>{" "}
              — কোনো মধ্যস্বত্বভোগী ছাড়াই সরাসরি আপনার ঘরে পৌঁছে দিই।
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: Leaf,
              title: "১০০% কেমিক্যাল ও ভেজালমুক্ত",
              desc: "কোনো ফরমালিন, কার্বাইড, কৃত্রিম চিনি বা প্রিজারভেটিভ ছাড়াই প্রাকৃতিক পণ্য।",
              bg: "bg-brand-green-tint text-secondary",
            },
            {
              icon: ShieldCheck,
              title: "সরাসরি উৎস থেকে সংগ্রহ",
              desc: "অভিজ্ঞ বাগানি, গাছি ও মৌয়ালদের সাথে সরাসরি কাজ করে সেরা মান নিশ্চিত করা হয়।",
              bg: "bg-brand-red-tint text-primary",
            },
            {
              icon: Truck,
              title: "সারা বাংলাদেশে হোম ডেলিভারি",
              desc: "৬৪ জেলার প্রতিটি থানায় নিরাপদ প্যাকেজিংয়ে ক্যাশ অন ডেলিভারি ও বিকাশ সুবিধা।",
              bg: "bg-brand-mango-tint text-brand-gur",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="card-hover-lift space-y-3 rounded-3xl border border-border bg-white p-6 shadow-soft"
            >
              <span
                className={`flex size-12 items-center justify-center rounded-2xl ${item.bg}`}
              >
                <item.icon className="size-6" />
              </span>
              <h3 className="text-lg leading-snug font-bold text-foreground">
                {item.title}
              </h3>
              <p className="text-base leading-relaxed text-muted-foreground">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
