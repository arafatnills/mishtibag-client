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
  })
  .superRefine((data, ctx) => {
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
