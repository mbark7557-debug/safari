import type { NextFunction, Request, Response } from "express";

// واجهة مخصصة للأخطاء
export interface ApiError extends Error {
  status?: number;
  details?: unknown;
  code?: string;
}

export const errorHandler = (
  err: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const statusCode = err.status || 500;
  const message = err.message || "Internal Server Error";

  // تسجيل الخطأ في بيئة التطوير فقط أو عبر خدمة logging
  if (process.env.NODE_ENV !== "production") {
    console.error(`[Error] ${req.method} ${req.url}:`, err);
  }

  const response = {
    success: false,
    message,
    ...(err.details ? { details: err.details } : {}),
    ...(process.env.NODE_ENV !== "production" ? { stack: err.stack } : {}),
  };

  res.status(statusCode).json(response);
};
