import z from "zod";

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;
const BKASH_TRX_REGEX = /^[A-Za-z0-9]{8,12}$/;

export function normalizeBdPhoneInput(val: string): string {
  const cleaned = val.replace(/[\s-]/g, "");
  if (cleaned.startsWith("+880") && cleaned.length === 14) {
    return cleaned.slice(3);
  }
  if (cleaned.startsWith("880") && cleaned.length === 13) {
    return cleaned.slice(2);
  }
  return cleaned;
}

export const manualOrderZodSchema = z
  .object({
    customerName: z.string().trim().min(2, "গ্রাহকের নাম কমপক্ষে ২ অক্ষরের হতে হবে"),
    phone: z
      .string()
      .trim()
      .transform(normalizeBdPhoneInput)
      .refine((v) => BD_PHONE_REGEX.test(v), {
        message: "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)",
      }),
    email: z
      .string()
      .trim()
      .email("সঠিক ইমেইল দিন")
      .optional()
      .or(z.literal("")),
    districtId: z.number().int().positive("জেলা নির্বাচন করুন"),
    thanaId: z.number().int().positive("থানা/উপজেলা নির্বাচন করুন"),
    address: z.string().trim().min(5, "বাসা/রোড/এলাকার বিস্তারিত ঠিকানা লিখুন"),
    deliveryNote: z.string().trim().optional(),
    paymentMethod: z.enum(["COD", "BKASH"]),
    paymentStatus: z.enum(["UNPAID", "PENDING_VERIFICATION", "PAID"]),
    bkashSenderNumber: z.string().trim().optional(),
    bkashTrxId: z.string().trim().optional(),
    orderSource: z.enum(["FACEBOOK", "WHATSAPP", "PHONE", "OTHER"]),
    orderStatus: z.enum(["PENDING", "CONFIRMED"]),
    adminNote: z.string().trim().optional(),
    overrideDelivery: z.boolean(),
    deliveryChargeOverride: z.string().trim().optional(),
    deliveryOverrideReason: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.paymentMethod === "BKASH") {
      if (data.bkashSenderNumber?.trim()) {
        const normalized = normalizeBdPhoneInput(data.bkashSenderNumber);
        if (!BD_PHONE_REGEX.test(normalized)) {
          ctx.addIssue({
            code: "custom",
            path: ["bkashSenderNumber"],
            message: "সঠিক ১১ ডিজিটের বিকাশ নম্বর দিন (01XXXXXXXXX)",
          });
        }
      }
      if (data.bkashTrxId?.trim()) {
        const trx = data.bkashTrxId.trim().toUpperCase();
        if (!BKASH_TRX_REGEX.test(trx)) {
          ctx.addIssue({
            code: "custom",
            path: ["bkashTrxId"],
            message: "সঠিক বিকাশ TrxID দিন (৮-১২ অক্ষরের ইংরেজি অক্ষর ও সংখ্যা)",
          });
        }
      }
    }

    if (data.overrideDelivery) {
      const raw = (data.deliveryChargeOverride || "").trim();
      const parsed = Number(raw);
      if (!raw || !Number.isInteger(parsed) || parsed < 0) {
        ctx.addIssue({
          code: "custom",
          path: ["deliveryChargeOverride"],
          message: "সঠিক ডেলিভারি চার্জ (০ বা বেশি পূর্ণসংখ্যা) লিখুন",
        });
      }
      if (!data.deliveryOverrideReason?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["deliveryOverrideReason"],
          message: "ডেলিভারি চার্জ পরিবর্তন করলে কারণ উল্লেখ করা আবশ্যক",
        });
      }
    }
  });

export type ManualOrderFormValues = z.infer<typeof manualOrderZodSchema>;
