import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import helmet from "helmet";
import path from "path";
import { env } from "./config/env";
import { apiRouter } from "./routes";
import { errorHandler } from "./middleware/errorHandler";

import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger";

// ===========================================================================
// 🎓 درس رقم 1: مصنع التطبيق (App Factory)
// ===========================================================================
// بدلاً من إنشاء التطبيق مباشرة، نضعه داخل دالة `createApp`.
// هذا مفيد جداً في الاختبارات (Testing) لإنشاء نسخة نظيفة من التطبيق لكل اختبار.
export const createApp = () => {
  const app = express(); // إنشاء نسخة جديدة من Express

  // ===========================================================================
  // 🎓 درس رقم 2: البرمجيات الوسيطة (Middleware) - "حراس البوابة"
  // ===========================================================================
  // الـ Middleware هو كود يعمل *قبل* أن يصل الطلب إلى الكود الخاص بنا (Controllers).

  // 1. CORS (Cross-Origin Resource Sharing) 🌐
  // هذا الحارس يقرر من مسموح له بالاتصال بالسيرفر.
  app.use(
    cors({
      origin: (requestOrigin, callback) => {
        // 🔓 هنا سمحنا للجميع بالدخول (Permissive)
        // السبب: تطبيق الموبايل قد يأتي من عناوين IP مختلفة، ولتسهيل التطوير.
        // في المشاريع البنكية، نحدد روابط معينة فقط هنا.
        callback(null, true);
      },
      credentials: true, // 🍪 السماح بمرور الكوكيز (مهم جداً للـ Refresh Token)
    }),
  );

  // 2. Helmet 🛡️
  // يضيف ترويسات (Headers) أمنية للردود لحماية التطبيق من ثغرات مشهورة.
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" }, // للسماح بتحميل الصور من السيرفر
    })
  );

  // 📝 Serve Static Uploads
  // هذا يسمح للمتصفح والتطبيق بالوصول للصور المرفوعة
  app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

  // 3. Body Parsers 📦
  // Express لا يفهم الـ JSON افتراضياً. هذه الأسطر تعلمه كيف يقرأ البيانات القادمة.
  app.use(express.json({ limit: '10kb' })); // قراءة JSON (بحد أقصى 10 كيلوبايت لمنع الإغراق)
  app.use(express.urlencoded({ extended: true, limit: '10kb' })); // قراءة بيانات النماذج التقليدية
  app.use(cookieParser()); // 🍪 قراءة الكوكيز من طلب المستخدم

  // 4. Morgan 📝
  // يسجل كل طلب يصل للسيرفر في الـ Console (مثلاً: GET /api/trips 200)
  app.use(
    morgan(env.NODE_ENV === "production" ? "combined" : "dev", {
      skip: () => env.NODE_ENV === "test", // لا تزعجنا بالسجلات أثناء الاختبارات
    }),
  );

  // ===========================================================================
  // 🎓 درس رقم 3: التوجيه (Routing) - "إشارات المرور"
  // ===========================================================================

  // 📄 توثيق API (Swagger)
  // رابط يشرح للمبرمجين كيف يستخدمون الـ API الخاص بنا.
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // 🚦 الرابط الرئيسي
  // أي طلب يبدأ بـ /api سيذهب إلى `apiRouter` ليتم توجيهه للقسم المناسب (Auth, Trips, etc.)
  app.use("/api", apiRouter);

  // ❌ التعامل مع الروابط غير الموجودة (404)
  // إذا وصل الطلب إلى هنا، فهذا يعني أنه لم يجد أي Route يطابقه.
  app.use((_, res) => {
    res.status(404).json({ success: false, message: "Route not found" });
  });

  // 🚑 التعامل مع الأخطاء (Global Error Handler)
  // أي خطأ يحدث في أي مكان في التطبيق سيصل إلى هنا ليتم تنسيقه وإرساله للمستخدم بشكل لائق.
  app.use(errorHandler);

  return app;
};
