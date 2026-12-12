import z from "zod";

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;
const BKASH_TRX_REGEX = /^[A-Za-z0-9]{8,12}$/;

const normalizePhone = (val: string) => {
  const cleaned = val.replace(/[\s-]/g, "");
  if (cleaned.startsWith("+880") && cleaned.length === 14)
    return cleaned.slice(3);
  if (cleaned.startsWith("880") && cleaned.length === 13)
    return cleaned.slice(2);
  return cleaned;
};

export const checkoutZodSchema = z
  .object({
    customerName: z.string().trim().min(2, "আপনার পুরো নাম লিখুন (কমপক্ষে ২ অক্ষর)"),
    phone: z
      .string()
      .trim()
      .transform(normalizePhone)
      .refine((v) => BD_PHONE_REGEX.test(v), {
        message: "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)",
      }),
    email: z
      .string()
      .trim()
      .email("সঠিক ইমেইল লিখুন")
      .optional()
      .or(z.literal("")),
    districtId: z.number().int().positive("জেলা নির্বাচন করুন"),
    thanaId: z.number().int().positive("থানা/উপজেলা নির্বাচন করুন"),
    address: z.string().trim().min(5, "বাসা/রোড/এলাকার বিস্তারিত ঠিকানা লিখুন"),
    deliveryNote: z.string().trim().optional(),
    paymentMethod: z.enum(["COD", "BKASH"]),
    bkashSenderNumber: z.string().trim().optional(),
    bkashTrxId: z.string().trim().optional(),
    isGift: z.boolean().optional(),
    giftMessage: z.string().trim().max(300, "সর্বোচ্চ ৩০০ অক্ষর").optional(),
    giftHidePrices: z.boolean().optional(),
    giftWrapSelected: z.boolean().optional(),
    giftRecipientName: z.string().trim().optional(),
    giftRecipientPhone: z.string().trim().optional(),
    giftRecipientAddress: z.string().trim().optional(),
    giftRecipientDistrictId: z.number().int().optional(),
    giftRecipientThanaId: z.number().int().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.isGift) {
      if (!data.giftRecipientName || data.giftRecipientName.trim().length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["giftRecipientName"],
          message: "প্রাপকের নাম লিখুন (কমপক্ষে ২ অক্ষর)",
        });
      }
      const normGiftPhone = normalizePhone(data.giftRecipientPhone || "");
      if (!BD_PHONE_REGEX.test(normGiftPhone)) {
        ctx.addIssue({
          code: "custom",
          path: ["giftRecipientPhone"],
          message: "প্রাপকের সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন",
        });
      }
      if (
        !data.giftRecipientAddress ||
        data.giftRecipientAddress.trim().length < 5
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["giftRecipientAddress"],
          message: "প্রাপকের বিস্তারিত ঠিকানা লিখুন",
        });
      }
      if (!data.giftRecipientDistrictId || data.giftRecipientDistrictId <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["giftRecipientDistrictId"],
          message: "প্রাপকের জেলা নির্বাচন করুন",
        });
      }
      if (!data.giftRecipientThanaId || data.giftRecipientThanaId <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["giftRecipientThanaId"],
          message: "প্রাপকের থানা/উপজেলা নির্বাচন করুন",
        });
      }
    }
    if (data.paymentMethod === "BKASH") {
      const normalized = normalizePhone(data.bkashSenderNumber || "");
      if (!BD_PHONE_REGEX.test(normalized)) {
        ctx.addIssue({
          code: "custom",
          path: ["bkashSenderNumber"],
          message: "যে নম্বর থেকে বিকাশ করেছেন সেই ১১ ডিজিটের নম্বর দিন",
        });
      }
      const trx = (data.bkashTrxId || "").trim();
      if (!BKASH_TRX_REGEX.test(trx)) {
        ctx.addIssue({
          code: "custom",
          path: ["bkashTrxId"],
          message: "সঠিক বিকাশ TrxID দিন (৮-১২ অক্ষরের ইংরেজি অক্ষর ও সংখ্যা)",
        });
      }
    }
  });

export type CheckoutFormValues = z.infer<typeof checkoutZodSchema>;
