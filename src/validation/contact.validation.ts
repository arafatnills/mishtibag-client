import z from "zod";

export const contactZodSchema = z.object({
  name: z.string().trim().min(2, "আপনার নাম লিখুন"),
  phone: z
    .string()
    .trim()
    .regex(/^(?:\+?88)?01[3-9]\d{8}$/, "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন"),
  email: z.string().trim().email("সঠিক ইমেইল দিন").optional().or(z.literal("")),
  subject: z.string().trim().optional(),
  message: z.string().trim().min(5, "কমপক্ষে ৫ অক্ষরের বার্তা লিখুন"),
});

export type ContactFormValues = z.infer<typeof contactZodSchema>;
