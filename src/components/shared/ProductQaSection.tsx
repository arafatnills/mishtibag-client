"use client";

import { HelpCircle, MessageSquarePlus, Send } from "lucide-react";
import { type FormEvent, Suspense, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationNav } from "@/components/ui/pagination-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useProductQuestions, useSubmitProductQuestion } from "@/hooks";
import { useTranslation } from "@/lib/i18n";
import { useFeatureFlag } from "@/providers/site-config.provider";
import { getErrorMessage } from "@/utils/getErrorMessage";

interface ProductQaSectionProps {
  productId: string;
}

function formatQaDate(iso: string, lang: "bn" | "en") {
  try {
    return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-US", {
      timeZone: "Asia/Dhaka",
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function ProductQaSection({ productId }: ProductQaSectionProps) {
  const enabled = useFeatureFlag("productQa");
  const { t, lang } = useTranslation();

  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [question, setQuestion] = useState("");
  const [website, setWebsite] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const qaQuery = useProductQuestions(productId, { page, limit: 5 }, enabled);
  const submitMut = useSubmitProductQuestion();

  if (!enabled) return null;

  const items = qaQuery.data?.data ?? [];
  const totalPages = qaQuery.data?.meta?.totalPages ?? 1;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = customerName.trim();
    const trimmedQuestion = question.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      toast.error(
        lang === "bn"
          ? "নাম কমপক্ষে ২ অক্ষরের হতে হবে"
          : "Name must be at least 2 characters",
      );
      return;
    }
    if (trimmedQuestion.length < 5) {
      toast.error(
        lang === "bn"
          ? "প্রশ্ন কমপক্ষে ৫ অক্ষরের হতে হবে"
          : "Question must be at least 5 characters",
      );
      return;
    }

    submitMut.mutate(
      {
        productId,
        customerName: trimmedName,
        phone: trimmedPhone || undefined,
        question: trimmedQuestion,
        website,
      },
      {
        onSuccess: (res) => {
          const msg =
            res.data?.status === "APPROVED"
              ? t("productQa.submittedAutoApproved")
              : t("productQa.submittedNotice");
          setSubmittedNotice(msg);
          toast.success(msg);
          setCustomerName("");
          setPhone("");
          setQuestion("");
          setShowForm(false);
        },
        onError: (err) => {
          toast.error(getErrorMessage(err));
        },
      },
    );
  };

  return (
    <section
      id="product-qa"
      className="cv-auto container-page pt-10 md:pt-12"
      aria-labelledby="product-qa-heading"
    >
      <div className="rounded-card border border-border bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="product-qa-heading"
              className="flex items-center gap-2 text-lg font-bold text-foreground sm:text-xl"
            >
              <HelpCircle className="size-5 shrink-0 text-primary" />
              <span>{t("productQa.title")}</span>
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("productQa.subtitle")}
            </p>
          </div>
          <Button
            type="button"
            variant={showForm ? "outline" : "default"}
            onClick={() => setShowForm((prev) => !prev)}
            className="min-h-11 shrink-0 gap-2 sm:min-h-10"
          >
            <MessageSquarePlus className="size-4" />
            <span>
              {showForm ? t("productQa.hideForm") : t("productQa.askButton")}
            </span>
          </Button>
        </div>

        {submittedNotice && (
          <div className="mt-4 rounded-xl border border-primary/30 bg-brand-mint px-4 py-3 text-sm font-medium text-primary">
            {submittedNotice}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="relative mt-5 space-y-4 rounded-xl border border-border bg-muted/30 p-4"
          >
            {/* Honeypot field for basic automated spam filtering */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
            >
              <label htmlFor="qa-honeypot-website">Website</label>
              <input
                id="qa-honeypot-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="qa-customer-name">
                  {t("productQa.nameLabel")} *
                </Label>
                <Input
                  id="qa-customer-name"
                  required
                  minLength={2}
                  maxLength={80}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t("productQa.namePlaceholder")}
                  className="min-h-11 bg-white"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qa-customer-phone">
                  {t("productQa.phoneLabel")}
                </Label>
                <Input
                  id="qa-customer-phone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t("productQa.phonePlaceholder")}
                  className="min-h-11 bg-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qa-question-text">
                {t("productQa.questionLabel")} *
              </Label>
              <Textarea
                id="qa-question-text"
                required
                minLength={5}
                maxLength={500}
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t("productQa.questionPlaceholder")}
                className="bg-white"
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={submitMut.isPending}
                className="min-h-11 w-full gap-2 sm:w-auto"
              >
                <Send className="size-4" />
                <span>
                  {submitMut.isPending
                    ? t("productQa.submitting")
                    : t("productQa.submitButton")}
                </span>
              </Button>
            </div>
          </form>
        )}

        <div className="mt-5 space-y-3">
          {qaQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : items.length === 0 ? (
            <p className="rounded-xl bg-muted/40 px-4 py-6 text-center text-sm text-muted-foreground">
              {t("productQa.empty")}
            </p>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="space-y-2.5 rounded-xl border border-border/80 bg-white p-4"
              >
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex shrink-0 items-center rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                    {t("productQa.qPrefix")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-relaxed text-foreground">
                      {item.question}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {t("productQa.askedBy")}: {item.customerName} •{" "}
                      {formatQaDate(item.createdAt, lang)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-lg bg-brand-mint/45 p-3">
                  <span className="mt-0.5 inline-flex shrink-0 items-center rounded-md bg-primary px-2 py-0.5 text-xs font-bold text-white">
                    {t("productQa.aPrefix")}
                  </span>
                  <p className="min-w-0 flex-1 text-sm leading-relaxed text-foreground">
                    {item.answer}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {totalPages > 1 && (
          <div className="mt-5">
            <Suspense fallback={null}>
              <PaginationNav
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </Suspense>
          </div>
        )}
      </div>
    </section>
  );
}
