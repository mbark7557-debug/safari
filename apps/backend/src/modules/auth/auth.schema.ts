import { z } from "zod";

const nameRegex = /^[\u0600-\u06FFa-zA-Z\s]+$/;
// Regex supports:
// Egypt: 010, 011, 012, 015 (11 digits)
// Sudan: 09, 01 (10 digits)
const phoneRegex = /^((01[0125]\d{8})|(0[19]\d{8}))$/;

export const registerSchema = z.object({
    fullName: z.string().min(3, "الاسم يجب أن يكون 3 أحرف على الأقل").regex(nameRegex, "الاسم يجب أن يحتوي على أحرف فقط"),
    username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, "اسم المستخدم يجب أن يكون أحرف إنجليزية وأرقام فقط"),
    email: z.string().email("البريد الإلكتروني غير صالح"),
    phone: z.string().regex(phoneRegex, "رقم الهاتف يجب أن يكون مصري (11 خانة) أو سوداني (10 خانات)").optional(),
    password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
});

export const loginSchema = z.object({
    username: z.string().min(3),
    password: z.string().min(6),
});

export const refreshSchema = z.object({
    refreshToken: z.string().min(10),
});

export const updateProfileSchema = z.object({
    fullName: z.string().min(3).regex(nameRegex, "الاسم يجب أن يحتوي على أحرف فقط").optional(),
    email: z.string().email("البريد الإلكتروني غير صالح").optional(),
    phone: z.string().regex(phoneRegex, "رقم الهاتف يجب أن يكون مصري (11 خانة) أو سوداني (10 خانات)").optional(),
    password: z.string().min(6).optional(),
    bankAccountNumber: z.string().min(5, "رقم الحساب البنكي قصير جداً").max(30, "رقم الحساب البنكي طويل جداً").optional(),
});

export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, "كلمة المرور الحالية مطلوبة"),
    newPassword: z.string().min(6, "كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
