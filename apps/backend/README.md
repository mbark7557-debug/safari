# Safari - نظام حجز البصات 🚌

نظام متكامل لحجز تذاكر البصات لمصر والسودان

## 🚀 التشغيل السريع

### Backend
```bash
cd apps/backend
npm install
npm run seed    # ملء قاعدة البيانات ببيانات تجريبية
npm run dev     # تشغيل السيرفر على المنفذ 4000
```

### Frontend
```bash
cd apps/frontend
npm install
npm run dev     # تشغيل التطبيق على المنفذ 5173
```

## 📋 المتطلبات

- Node.js 18+
- PostgreSQL (Neon Database)
- npm أو yarn

## 🔐 الإعدادات

### Backend (.env)
```env
DATABASE_URL=postgresql://...
JWT_ACCESS_SECRET=your_secret
JWT_REFRESH_SECRET=your_secret
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:4000/api
VITE_GEMINI_API_KEY=your_gemini_api_key
VITE_APP_NAME=Safari
```

## 👥 المستخدمون الافتراضيون

بعد تشغيل `npm run seed`:

| الدور | اسم المستخدم | كلمة المرور |
|------|--------------|-------------|
| Admin | Safari | Akakamara$45Safari |
| Manager | manager | 123456 |
| Staff | staff | 123456 |
| Passenger | ahmed | 123456 |

## 🔥 إعداد Firebase (للإشعارات)

1. أنشئ مشروع على https://console.firebase.google.com
2. احصل على Service Account Key
3. ضعه في `apps/backend/firebase-service-account.json`
4. أعد تشغيل Backend

## 📱 المنافذ

- Backend: http://localhost:4000
- Frontend: http://localhost:5173

## 🛠️ التقنيات المستخدمة

**Backend:**
- Node.js + Express
- TypeScript
- Prisma ORM
- PostgreSQL (Neon)
- Firebase Admin (Push Notifications)
- JWT Authentication

**Frontend:**
- React + TypeScript
- Vite
- TailwindCSS
- React Router
- Capacitor (للموبايل)

## 📄 الترخيص

هذا المشروع خاص ومملوك بالكامل لصاحبه.
