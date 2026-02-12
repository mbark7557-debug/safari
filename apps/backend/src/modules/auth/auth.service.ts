import bcrypt from "bcrypt";
import { UserRole } from "@prisma/client";
import prisma from "../../lib/prisma";
import { createHttpError } from "../../utils/httpError";
import type { LoginInput, RegisterInput, UpdateProfileInput } from "./auth.schema";
import { createRefreshTokenValue, generateAccessToken } from "../../utils/token";

const SALT_ROUNDS = 10;
const REFRESH_TOKEN_TTL = 1000 * 60 * 60 * 24 * 30; // 30 days

const sanitizeUser = (user: any) => {
    const { hashedPassword, ...rest } = user;
    return rest;
};

export const registerPassenger = async (input: RegisterInput) => {
    // Check if username already exists
    const existingUsername = await prisma.user.findUnique({
        where: { username: input.username },
    });
    if (existingUsername) {
        throw createHttpError(400, "اسم المستخدم مستخدم بالفعل");
    }

    // Check if email already exists
    const existingEmail = await prisma.user.findUnique({
        where: { email: input.email },
    });
    if (existingEmail) {
        throw createHttpError(400, "البريد الإلكتروني مستخدم بالفعل");
    }

    // Check if phone already exists (if provided)
    if (input.phone) {
        const existingPhone = await prisma.user.findUnique({
            where: { phone: input.phone },
        });
        if (existingPhone) {
            throw createHttpError(400, "رقم الهاتف مسجل مسبقاً");
        }
    }

    const hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS);

    const user = await prisma.user.create({
        data: {
            username: input.username,
            email: input.email,
            phone: input.phone,
            fullName: input.fullName,
            hashedPassword,
            role: UserRole.PASSENGER,
        },
    });

    return sanitizeUser(user);
};

export const validateUserCredentials = async ({ username, password }: LoginInput) => {
    const user = await prisma.user.findUnique({
        where: { username },
        include: { agency: true }
    });

    if (!user) {
        throw createHttpError(401, "اسم المستخدم أو كلمة المرور غير صحيحة");
    }

    const match = await bcrypt.compare(password, user.hashedPassword);
    if (!match) {
        throw createHttpError(401, "اسم المستخدم أو كلمة المرور غير صحيحة");
    }

    // 🚫 التحقق من حالة الوكالة - منع موظفي ومدراء الوكالات المعلقة
    if (user.agency && (user.agency as any).status === 'suspended') {
        throw createHttpError(403, "عذراً، تم تعليق الوكالة. الرجاء التواصل مع إدارة المنصة.");
    }

    return user;
};

export const createSession = async (userId: string, userAgent?: string | null, ip?: string) => {
    const tokenValue = createRefreshTokenValue();
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL);

    await prisma.refreshToken.create({
        data: {
            userId,
            token: tokenValue,
            userAgent: userAgent || undefined,
            ip: ip || undefined,
            expiresAt,
        },
    });

    return { tokenValue, expiresAt };
};

export const rotateRefreshToken = async (tokenValue: string, userAgent?: string | null) => {
    const existing = await prisma.refreshToken.findUnique({
        where: { token: tokenValue },
        include: { user: true },
    });

    if (!existing || existing.expiresAt < new Date()) {
        throw createHttpError(401, "انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى");
    }

    await prisma.refreshToken.delete({
        where: { token: tokenValue },
    });

    const session = await createSession(existing.userId, userAgent);
    return { session, user: existing.user };
};

export const revokeRefreshToken = async (tokenValue: string) => {
    await prisma.refreshToken.deleteMany({
        where: { token: tokenValue },
    });
};

export const issueTokens = (user: { id: string; role: UserRole }) => {
    const accessToken = generateAccessToken({ userId: user.id, role: user.role });
    return accessToken;
};

export const getUserProfile = async (userId: string) => {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { agency: true }
    });
    if (!user) {
        throw createHttpError(404, "المستخدم غير موجود");
    }
    return sanitizeUser(user);
};

export const updateUserProfile = async (userId: string, input: UpdateProfileInput) => {
    const data: any = { ...input };

    if (input.password) {
        data.hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS);
        delete data.password;
    }

    // Check email uniqueness if changing
    if (input.email) {
        const existing = await prisma.user.findFirst({
            where: {
                email: input.email,
                id: { not: userId }
            }
        });
        if (existing) throw createHttpError(400, "البريد الإلكتروني مستخدم بالفعل");
    }

    // Check phone uniqueness if changing
    if (input.phone) {
        const existing = await prisma.user.findFirst({
            where: {
                phone: input.phone,
                id: { not: userId }
            }
        });
        if (existing) throw createHttpError(400, "رقم الهاتف مسجل مسبقاً");
    }

    const user = await prisma.user.update({
        where: { id: userId },
        data,
        include: { agency: true }
    });

    return sanitizeUser(user);
};

export const changePassword = async (userId: string, input: { currentPassword: string; newPassword: string }) => {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw createHttpError(404, "المستخدم غير موجود");

    const match = await bcrypt.compare(input.currentPassword, user.hashedPassword);
    if (!match) throw createHttpError(401, "كلمة المرور الحالية غير صحيحة");

    const hashedPassword = await bcrypt.hash(input.newPassword, SALT_ROUNDS);

    await prisma.user.update({
        where: { id: userId },
        data: { hashedPassword },
    });

    return { success: true };
};
