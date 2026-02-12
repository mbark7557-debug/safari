import type { NextFunction, Request, Response } from "express";
import { createHttpError } from "../utils/httpError";
import { verifyAccessToken } from "../utils/token";
import prisma from "../lib/prisma";

export const requireAuth = async (req: Request, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    throw createHttpError(401, "Missing or invalid Authorization header");
  }

  const token = authHeader.split(" ")[1];

  try {
    const payload = verifyAccessToken(token);

    // جلب بيانات المستخدم مع الوكالة
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { agency: true }
    });

    if (!user) {
      throw createHttpError(401, "User not found");
    }

    // 🚫 التحقق من حالة الوكالة - منع المستخدمين من الوكالات المعلقة
    if (user.agency && (user.agency as any).status === 'suspended') {
      throw createHttpError(403, "عذراً، تم تعليق الوكالة. الرجاء التواصل مع إدارة المنصة.");
    }

    req.user = { id: payload.userId, role: payload.role as any };
    return next();
  } catch (error: any) {
    // إعادة رمي الخطأ إذا كان من نوع HttpError
    if (error.statusCode) {
      throw error;
    }
    throw createHttpError(401, "Invalid or expired token", error);
  }
};

export const requireRoles = (...roles: string[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw createHttpError(401, "Unauthorized");
    }
    if (!roles.includes(req.user.role)) {
      throw createHttpError(403, "Forbidden");
    }
    next();
  };
};
