"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import PageHero from "@/components/shared/PageHero";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useSendContactMessage, useSiteSettings } from "@/hooks";
import { useSiteConfig } from "@/providers/site-config.provider";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { type ContactFormValues, contactZodSchema } from "@/validation";

export default function ContactPage() {
  const { data: settingsRes } = useSiteSettings();
  const { config: brandConfig } = useSiteConfig();
  const s = settingsRes?.data;
  const { mutate: sendMessage, isPending } = useSendContactMessage();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactZodSchema),
  });

  const onSubmit = (values: ContactFormValues) => {
    sendMessage(values, {
      onSuccess: () => {
        toast.success("আপনার বার্তা সফলভাবে পাঠানো হয়েছে!");
        reset();
      },
      onError: (err) => {
        toast.error(getErrorMessage(err));
      },
    });
  };

  return (
    <>
      <PageHero
        title="আমাদের সাথে যোগাযোগ করুন"
        eyebrow="Contact"
        description="অর্ডার, ডেলিভারি বা যেকোনো প্রশ্নে আমাদের কল করুন অথবা বার্তা পাঠান।"
        icon={
          <MessageCircle className="size-6 text-primary" strokeWidth={1.75} />
        }
        crumbs={[{ label: "হোম", href: "/" }, { label: "যোগাযোগ" }]}
      />

      <div className="container-page max-w-6xl py-10 md:py-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            {[
              {
                icon: Phone,
                title: "ফোন / হটলাইন",
                value: s?.phone || brandConfig.phone || "01700000000",
              },
              {
                icon: MessageCircle,
                title: "WhatsApp",
                value:
                  s?.whatsapp || brandConfig.whatsappNumber || "8801700000000",
              },
              {
                icon: Mail,
                title: "ইমেইল",
                value: s?.email || brandConfig.email || "hello@mishtibag.com",
              },
              {
                icon: MapPin,
                title: "ঠিকানা",
                value:
                  s?.address || brandConfig.address || "রাজশাহী ও ঢাকা, বাংলাদেশ",
              },
            ].map((c) => (
              <div
                key={c.title}
                className="flex items-center gap-4 rounded-card border border-border bg-brand-green-tint p-4"
              >
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-white text-primary">
                  <c.icon className="size-5" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-muted-foreground">
                    {c.title}
                  </p>
                  <p className="text-base font-bold break-all text-foreground">
                    {c.value}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5 rounded-card border border-border bg-white p-6 sm:p-8 lg:col-span-7"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">আপনার নাম *</Label>
                <Input
                  id="name"
                  placeholder="আপনার নাম"
                  aria-invalid={Boolean(errors.name)}
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-sm text-destructive">
                    {errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">মোবাইল নম্বর *</Label>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="017XXXXXXXX"
                  aria-invalid={Boolean(errors.phone)}
                  {...register("phone")}
                />
                {errors.phone && (
                  <p className="text-sm text-destructive">
                    {errors.phone.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="email">ইমেইল (ঐচ্ছিক)</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="example@email.com"
                  aria-invalid={Boolean(errors.email)}
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-sm text-destructive">
                    {errors.email.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">বিষয় (ঐচ্ছিক)</Label>
                <Input
                  id="subject"
                  placeholder="যেমন: পাইকারি অর্ডার / ডেলিভারি"
                  {...register("subject")}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="message">আপনার বার্তা *</Label>
              <Textarea
                id="message"
                rows={4}
                placeholder="আপনার প্রশ্ন বা মতামত লিখুন..."
                aria-invalid={Boolean(errors.message)}
                {...register("message")}
              />
              {errors.message && (
                <p className="text-sm text-destructive">
                  {errors.message.message}
                </p>
              )}
            </div>

            <Button type="submit" size="lg" disabled={isPending}>
              {isPending ? (
                <Spinner className="size-4" />
              ) : (
                <Send className="size-4" />
              )}
              বার্তা পাঠান
            </Button>
          </form>
        </div>
      </div>
    </>
  );
}
