import z from "zod";

export const loginUserZodSchema = z.object({
  email: z.email("সঠিক ইমেইল দিন"),
  password: z.string().min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে"),
});

export type LoginFormValues = z.infer<typeof loginUserZodSchema>;

export const changePasswordZodSchema = z
  .object({
    currentPassword: z.string().min(1, "বর্তমান পাসওয়ার্ড দিন"),
    newPassword: z
      .string()
      .min(8, "নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে")
      .regex(/[a-z]/, "কমপক্ষে ১টি ছোট হাতের অক্ষর থাকতে হবে")
      .regex(/[A-Z]/, "কমপক্ষে ১টি বড় হাতের অক্ষর থাকতে হবে")
      .regex(/[0-9]/, "কমপক্ষে ১টি সংখ্যা থাকতে হবে"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "নতুন পাসওয়ার্ড মিলছে না",
    path: ["confirmPassword"],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordZodSchema>;
