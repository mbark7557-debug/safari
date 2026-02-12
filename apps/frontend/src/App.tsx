import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider, useToast } from './contexts/ToastContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { LanguageProvider } from './i18n';
import { AppRouter } from './navigation/AppRouter';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SmartAssistant } from './components/SmartAssistant';
import { useLocation, useNavigate, BrowserRouter } from 'react-router-dom';
import { ExitModal } from './components/Common';
import { notificationApi } from './services/api';
import {
    initializePushNotifications,
    requestNotificationPermission,
    isPushNotificationsAvailable,
    cleanupPushNotifications
} from './services/pushNotifications';
import { systemApi } from './services/api';
import { MaintenanceScreen } from './components/MaintenanceScreen';

// ===========================================================================
// 🎓 درس رقم 1: المكون الداخلي (Inner Component)
// ===========================================================================
// قمنا بفصل هذا الجزء عن الـ App الرئيسي لأننا نحتاج لاستخدام useAuth و useNavigate
// وهذه الدوال (Hooks) لا تعمل إلا *داخل* الـ Providers (التي سنراها في الأسفل).
const AppContent: React.FC = () => {
    // 🎣 Hooks: أدوات React السحرية
    // useAuth: لجلب بيانات المستخدم (هل هو مسجل دخول؟)
    const { isLoading, user } = useAuth();
    const { showToast } = useToast();

    // useState: ذاكرة المكون.
    // showSplash: هل نعرض شاشة الترحيب (اللوجو)؟ نبدأ بـ true.
    const [showSplash, setShowSplash] = useState(true);

    // showExitModal: هل نعرض نافذة "هل تريد الخروج"؟
    const [showExitModal, setShowExitModal] = useState(false);

    // useLocation: لنعرف في أي صفحة نحن الآن.
    const location = useLocation();

    // useNavigate: للانتقال بين الصفحات برمجياً.
    // useNavigate: للانتقال بين الصفحات برمجياً.
    const navigate = useNavigate();

    // حالة الصيانة
    const [isMaintenance, setIsMaintenance] = useState(false);
    const [maintenanceCheckDone, setMaintenanceCheckDone] = useState(false);

    useEffect(() => {
        const checkMaintenance = async () => {
            try {
                const status = await systemApi.getMaintenanceStatus();
                // If user is admin (check lowercase as per AuthContext mapping), allow access
                // Also check uppercase just in case, casting to string to avoid type error
                const role = user?.role as string;

                // Only block if active AND user is not admin AND (browsing is not allowed OR we are in a hard block mode)
                // For now, if allowBrowsing is true, we don't show the full screen blocker.
                if (status?.active && !status.allowBrowsing && role !== 'admin' && role !== 'ADMIN') {
                    setIsMaintenance(true);
                } else {
                    setIsMaintenance(false);
                }
            } catch (e) {
                console.error("Failed to check maintenance status", e);
            } finally {
                setMaintenanceCheckDone(true);
            }
        };
        checkMaintenance();
        // Check every minute
        const interval = setInterval(checkMaintenance, 60000);
        return () => clearInterval(interval);
    }, [user]);

    if (!maintenanceCheckDone && !showSplash) {
        // يمكن عرض لودر هنا إذا أردنا الانتظار
    }



    // ===========================================================================
    // 🎓 درس رقم 2: شاشة الترحيب (Splash Screen Logic)
    // ===========================================================================
    // useEffect: دالة تعمل عند حدوث شيء معين.
    // هنا القائمة الفارغة [] تعني: "نفذ هذا الكود مرة واحدة فقط عند تشغيل التطبيق".
    useEffect(() => {
        // نضبط مؤقت لمدة 2.5 ثانية (2500 ملي ثانية)
        const timer = setTimeout(() => setShowSplash(false), 2500);

        // تنظيف: إذا أغلق المستخدم التطبيق قبل انتهاء الوقت، نلغي المؤقت لمنع الأخطاء.
        return () => clearTimeout(timer);
    }, []);

    // ===========================================================================
    // 🔔 تهيئة الإشعارات (Push Notifications)
    // ===========================================================================
    useEffect(() => {
        // لا نفعل شيء إذا لم يكن هناك مستخدم أو إذا كنا على الويب
        if (!user || !isPushNotificationsAvailable()) return;

        const setupPushNotifications = async () => {
            try {
                // 1. طلب إذن الإشعارات من المستخدم
                const granted = await requestNotificationPermission();
                if (!granted) return;

                // 2. تهيئة مستمعي الإشعارات
                initializePushNotifications(
                    // عند الحصول على Device Token
                    async (token) => {
                        console.log('📱 Registering device token with server...');
                        try {
                            await notificationApi.registerDevice(token);
                            console.log('✅ Device registered successfully');
                        } catch (error) {
                            console.error('❌ Failed to register device:', error);
                        }
                    },
                    // عند استقبال إشعار (التطبيق مفتوح)
                    (notification) => {
                        console.log('📬 Notification received in foreground:', notification.title);
                        // 🔔 عرض Toast للمستخدم عند استقبال إشعار
                        showToast(`📬 ${notification.title || 'إشعار جديد'}`, 'info');
                        // 🔄 تحديث القائمة فوراً
                        import('./utils/events').then(({ events }) => {
                            events.emit('new_notification', notification);
                        });
                    },
                    // عند الضغط على إشعار
                    (action) => {
                        console.log('👆 User tapped notification:', action.notification.title);
                        // يمكن التوجيه لصفحة معينة بناءً على نوع الإشعار
                    }
                );
            } catch (error) {
                console.error('Push notification setup error:', error);
            }
        };

        setupPushNotifications();

        // تنظيف عند الخروج
        return () => {
            cleanupPushNotifications();
        };
    }, [user]);

    // ===========================================================================
    // 🎓 درس رقم 3: زر الرجوع في الأندرويد (Back Button Handling)
    // ===========================================================================
    useEffect(() => {
        let lastBackPress = 0; // متى ضغط المستخدم زر الرجوع آخر مرة؟

        const handleBackButton = async () => {
            const now = Date.now();
            // الصفحات الرئيسية التي نعتبرها "بداية" التطبيق
            const isRoot = ['/app/home', '/auth', '/'].includes(location.pathname);

            // إذا كانت نافذة الخروج مفتوحة، وضغط رجوع، نغلق النافذة فقط.
            if (showExitModal) {
                setShowExitModal(false);
                return;
            }

            // إذا كنا في صفحة رئيسية
            if (isRoot) {
                // إذا ضغط مرتين بسرعة (خلال ثانيتين)
                if (now - lastBackPress < 2000) {
                    setShowExitModal(true); // نعرض نافذة تأكيد الخروج
                } else {
                    lastBackPress = now; // نسجل وقت الضغطة الأولى
                    // يمكننا هنا إضافة رسالة "اضغط مرة أخرى للخروج"
                }
            } else {
                // إذا كنا في صفحة فرعية، نرجع للصفحة السابقة بشكل طبيعي
                navigate(-1);
            }
        };

        // نستورد مكتبة Capacitor للتعامل مع أزرار الموبايل الحقيقية
        import('@capacitor/app').then(({ App }) => {
            App.addListener('backButton', handleBackButton);
        });

        // تنظيف المستمعين عند إغلاق المكون
        return () => {
            import('@capacitor/app').then(({ App }) => {
                App.removeAllListeners();
            });
        };
    }, [location, navigate, showExitModal]);

    // ===========================================================================
    // 🎓 درس رقم 4: الرسم (Rendering) - شاشة الترحيب
    // ===========================================================================
    if (showSplash || isLoading) {
        return (
            // تنسيقات Tailwind CSS:
            // fixed inset-0: يغطي كامل الشاشة
            // z-[100]: يظهر فوق كل شيء
            <div className="fixed inset-0 bg-mesh-light dark:bg-slate-900 flex flex-col items-center justify-center z-[100]">
                <div className="relative flex flex-col items-center">
                    {/* حاوية اللوجو مع تأثيرات بصرية */}
                    <div className="relative w-64 h-64 flex items-center justify-center mb-2">
                        {/* خلفية متوهجة (Glow Effect) */}
                        <div className="absolute inset-0 bg-purple-500/30 blur-[80px] rounded-full animate-pulse-slow"></div>
                        <img
                            src="/logo.png"
                            alt="Safarak Logo"
                            className="w-40 h-40 object-contain drop-shadow-2xl animate-scale-in relative z-10 rounded-3xl"
                        />
                    </div>

                    {/* اسم التطبيق */}
                    <div className="text-center -mt-4 relative z-20">
                        <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-700 via-fuchsia-600 to-purple-700 dark:from-purple-400 dark:via-fuchsia-400 dark:to-purple-400 tracking-tight animate-slide-up pb-2" style={{ fontFamily: 'Tajawal, sans-serif' }}>
                            سفرك
                        </h1>
                        <div className="flex items-center justify-center gap-2 mt-1 animate-slide-up opacity-0" style={{ animationDelay: '0.2s', animationFillMode: 'forwards' }}>
                            <div className="h-[1px] w-8 bg-purple-200 dark:bg-purple-700"></div>
                            <p className="text-purple-400 dark:text-purple-300 font-bold text-xs tracking-[0.2em] uppercase">Premium Travel</p>
                            <div className="h-[1px] w-8 bg-purple-200 dark:bg-purple-700"></div>
                        </div>
                    </div>

                    {/* دائرة التحميل (Spinner) */}
                    <div className="mt-8 animate-fade-in opacity-0" style={{ animationDelay: '0.4s', animationFillMode: 'forwards' }}>
                        <Loader2 className="text-purple-600 dark:text-purple-400 animate-spin" size={32} />
                    </div>
                </div >
            </div >
        );
    }

    if (isMaintenance) {
        return <MaintenanceScreen onRetry={() => window.location.reload()} />;
    }

    // ===========================================================================
    // 🎓 درس رقم 5: التطبيق الفعلي
    // ===========================================================================
    return (
        <>
            {/* مدير التنقل: يقرر أي صفحة تظهر */}
            <AppRouter />

            {/* المساعد الذكي: يظهر فقط إذا كان المستخدم مسجل دخول */}
            {user && <SmartAssistant />}

            {/* نافذة الخروج (تكون مخفية افتراضياً) */}
            <ExitModal
                isOpen={showExitModal}
                onClose={() => setShowExitModal(false)}
                onConfirm={() => {
                    // أمر إغلاق التطبيق نهائياً
                    import('@capacitor/app').then(({ App }) => {
                        App.exitApp();
                    });
                }}
            />
        </>
    );
};

// ===========================================================================
// 🎓 درس رقم 6: المكون الرئيسي (Root Component)
// ===========================================================================
// هذا هو "الغلاف" (Wrapper) الذي يحيط بالتطبيق.
// الترتيب هنا مهم جداً! (مثل طبقات البصل)
function App() {
    return (
        // 1. ErrorBoundary: يمسك أي خطأ كارثي يوقف التطبيق ويعرض رسالة لطيفة بدلاً من شاشة بيضاء.
        <ErrorBoundary>
            {/* 2. ThemeProvider: لإدارة الوضع الليلي/النهاري */}
            <ThemeProvider>
                {/* 3. LanguageProvider: لإدارة اللغة (عربي/إنجليزي) */}
                <LanguageProvider>
                    {/* 4. ToastProvider: لعرض الإشعارات المنبثقة (نجح الحجز، حدث خطأ، إلخ) */}
                    <ToastProvider>
                        {/* 5. BrowserRouter: لتفعيل نظام التنقل (Routing) */}
                        <BrowserRouter>
                            {/* 6. AuthProvider: لإدارة حالة المستخدم (تسجيل الدخول/الخروج) */}
                            <AuthProvider>
                                <AppContent />
                            </AuthProvider>
                        </BrowserRouter>
                    </ToastProvider>
                </LanguageProvider>
            </ThemeProvider>
        </ErrorBoundary>
    );
}

export default App;
