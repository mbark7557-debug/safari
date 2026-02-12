// 🔧 تحميل متغيرات البيئة أولاً - قبل أي استيرادات أخرى!
import { config } from "dotenv";
config();

import { createServer } from "http";
import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";

// ===========================================================================
// 🎓 درس رقم 1: نقطة الانطلاق (The Entry Point)
// ===========================================================================
// هذا الملف هو "مفتاح التشغيل" (Ignition Key) للسيرفر.
// عندما نكتب `npm run dev`، هذا هو أول ملف يتم تنفيذه.

// 1. تجهيز تطبيق Express (المطبخ)
const app = createApp();

// 2. إنشاء خادم HTTP (المبنى الذي يحتوي المطبخ)
// نستخدم `http.createServer` لنتمكن لاحقاً من إضافة ميزات متقدمة مثل WebSockets إذا احتجنا.
const server = createServer(app);

// استيراد وظيفة تنظيف المقاعد (سنشرحها في الأسفل)
import { startSeatLockCleanupJob } from "./jobs/seatLockCleanup";
// 🔥 Firebase Admin SDK للإشعارات
import { initializeFirebase } from "./lib/firebase";

// ===========================================================================
// 🎓 درس رقم 2: دالة التشغيل (Start Function)
// ===========================================================================
// نضع كود التشغيل داخل دالة `async` لنستطيع استخدام `await` إذا احتجنا،
// ولتنظيم التعامل مع الأخطاء (try/catch).
const start = async () => {
  try {
    // 🔥 تهيئة Firebase للإشعارات
    initializeFirebase();

    // 🧹 تشغيل عامل النظافة (Background Job)
    // هذه الوظيفة تعمل في الخلفية لفك حجز المقاعد التي حجزها أشخاص ولم يدفعوا ثمنها خلال 10 دقائق.
    startSeatLockCleanupJob();

    // 🚀 إطلاق السيرفر!
    // server.listen(PORT, HOST, callback)
    // - env.PORT: رقم المنفذ (غالباً 3000 أو 8000).
    // - '0.0.0.0': تعني "اسمع من أي مكان" (مهم جداً لكي يستطيع الموبايل الاتصال باللابتوب).
    server.listen(env.PORT, '0.0.0.0', () => {
      logger.info(`🚀 Backend listening on http://0.0.0.0:${env.PORT}`);
      // هذه الرسالة تظهر في الـ Terminal لتخبرنا أن كل شيء يعمل بسلام.
    });
  } catch (error) {
    // 💥 في حالة حدوث كارثة (مثلاً المنفذ مشغول)، نوقف البرنامج.
    logger.error("Failed to start server", error);
    process.exit(1); // رقم 1 يعني "خروج بسبب خطأ".
  }
};

// استدعاء الدالة لبدء العمل
void start();
