import type { Request, Response } from "express";
import { registerSchema, loginSchema, updateProfileSchema, changePasswordSchema } from "./auth.schema";
import {
    registerPassenger,
    validateUserCredentials,
    createSession,
    rotateRefreshToken,
    revokeRefreshToken,
    issueTokens,
    getUserProfile,
    updateUserProfile,
    changePassword,
} from "./auth.service";
import { createHttpError } from "../../utils/httpError";
import { env } from "../../config/env";

// ===========================================================================
// 🎓 درس رقم 1: إعداد الكوكيز (Cookies Setup)
// ===========================================================================
// الكوكيز هي ملفات صغيرة يحفظها المتصفح. سنستخدمها لحفظ "مفتاح التجديد" (Refresh Token).
const REFRESH_COOKIE_NAME = "refresh_token";

const refreshCookieOptions = {
    httpOnly: true, // 🔒 أمان عالي: يمنع الجافاسكريبت من قراءة الكوكيز (حماية من XSS)
    secure: env.NODE_ENV === "production", // في الإنتاج، نستخدم HTTPS فقط
    // في الإنتاج نستخدم "none" لأن الـ frontend على دومين مختلف (cross-origin)
    // في التطوير نستخدم "lax" لأن كل شيء على localhost
    sameSite: (env.NODE_ENV === "production" ? "none" : "lax") as "none" | "lax",
    path: "/", // الكوكي متاح لكل صفحات الموقع
};

// ===========================================================================
// 🎓 درس رقم 2: التسجيل (Registration)
// ===========================================================================
export const registerController = async (req: Request, res: Response) => {
    // 1. التحقق من البيانات (Validation)
    // نستخدم مكتبة Zod للتأكد من أن الإيميل صحيح وكلمة المرور قوية.
    const result = registerSchema.safeParse(req.body);
    if (!result.success) {
        // إذا كانت البيانات ناقصة أو خاطئة، نرفض الطلب فوراً.
        throw createHttpError(400, "بيانات غير صالحة", result.error.flatten());
    }

    // 2. إنشاء المستخدم في قاعدة البيانات
    // نستدعي الخدمة (Service) المسؤولة عن التخزين.
    const user = await registerPassenger(result.data);

    // 3. الرد بنجاح (201 Created)
    res.status(201).json({ success: true, data: user });
};

// ===========================================================================
// 🎓 درس رقم 3: تسجيل الدخول (Login) - "أهم دالة"
// ===========================================================================
export const loginController = async (req: Request, res: Response) => {
    // 1. التحقق من المدخلات
    const result = loginSchema.safeParse(req.body);
    if (!result.success) {
        throw createHttpError(400, "بيانات غير صالحة", result.error.flatten());
    }

    // 2. التأكد من صحة كلمة المرور
    // هذه الدالة تقارن كلمة المرور المدخلة مع المشفرة في قاعدة البيانات.
    const user = await validateUserCredentials(result.data);

    // 3. إصدار التصاريح (Tokens)
    // Access Token: مفتاح قصير العمر (15 دقيقة) للدخول السريع.
    const accessToken = issueTokens(user);

    // Refresh Token: مفتاح طويل العمر (7 أيام) محفوظ في قاعدة البيانات.
    const session = await createSession(user.id, req.headers["user-agent"], req.ip);

    // 4. إرسال الرد
    res
        .cookie(REFRESH_COOKIE_NAME, session.tokenValue, {
            ...refreshCookieOptions,
            expires: session.expiresAt, // متى تنتهي صلاحية الكوكي
        })
        .json({
            success: true,
            data: {
                accessToken, // نرسل المفتاح القصير في الـ JSON
                user: { // نرسل بيانات المستخدم ليعرضها التطبيق (الاسم، الصورة، إلخ)
                    id: user.id,
                    username: user.username,
                    fullName: user.fullName,
                    role: user.role,
                    agencyId: user.agencyId,
                    agency: user.agency,
                },
            },
        });
};

// ===========================================================================
// 🎓 درس رقم 4: تجديد الجلسة (Refresh Token)
// ===========================================================================
// عندما ينتهي الـ Access Token، يأتي التطبيق هنا ليطلب واحداً جديداً.
export const refreshController = async (req: Request, res: Response) => {
    // نحاول قراءة الـ Refresh Token من الكوكيز
    const refreshToken = req.cookies[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
    if (!refreshToken) {
        throw createHttpError(401, "رمز التحديث غير موجود");
    }

    // نستبدل التوكن القديم بآخر جديد (Rotation) لزيادة الأمان.
    // إذا سرق أحدهم التوكن القديم، لن يعمل معه.
    const { session, user } = await rotateRefreshToken(refreshToken, req.headers["user-agent"]);
    const accessToken = issueTokens(user);

    res
        .cookie(REFRESH_COOKIE_NAME, session.tokenValue, {
            ...refreshCookieOptions,
            expires: session.expiresAt,
        })
        .json({
            success: true,
            data: { accessToken },
        });
};

// ===========================================================================
// 🎓 درس رقم 5: تسجيل الخروج (Logout)
// ===========================================================================
export const logoutController = async (req: Request, res: Response) => {
    const refreshToken = req.cookies[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
    if (refreshToken) {
        // نحذف الجلسة من قاعدة البيانات
        await revokeRefreshToken(refreshToken);
    }
    // ونحذف الكوكي من المتصفح
    res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions).json({ success: true });
};

// ===========================================================================
// 🎓 درس رقم 6: من أنا؟ (Me Endpoint)
// ===========================================================================
// يستخدمها التطبيق ليعرف بيانات المستخدم الحالي بناءً على التوكن المرسل.
export const meController = async (req: Request, res: Response) => {
    // req.user يأتي من الـ Middleware الذي فحص التوكن قبل الوصول لهنا.
    if (!req.user) {
        throw createHttpError(401, "Unauthorized");
    }
    const profile = await getUserProfile(req.user.id);
    res.json({ success: true, data: profile });
};

// تحديث البيانات الشخصية
export const updateProfileController = async (req: Request, res: Response) => {
    if (!req.user) {
        throw createHttpError(401, "Unauthorized");
    }

    const result = updateProfileSchema.safeParse(req.body);
    if (!result.success) {
        throw createHttpError(400, "بيانات غير صالحة", result.error.flatten());
    }

    const updatedUser = await updateUserProfile(req.user.id, result.data);
    res.json({ success: true, data: updatedUser });
};

// تغيير كلمة المرور
export const changePasswordController = async (req: Request, res: Response) => {
    if (!req.user) throw createHttpError(401, "Unauthorized");

    const result = changePasswordSchema.safeParse(req.body);
    if (!result.success) {
        throw createHttpError(400, "بيانات غير صالحة", result.error.flatten());
    }

    await changePassword(req.user.id, result.data);
    res.json({ success: true, message: "تم تغيير كلمة المرور بنجاح" });
};
