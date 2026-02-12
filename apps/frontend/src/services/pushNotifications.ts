import { Capacitor } from '@capacitor/core';
import { PushNotifications, Token, PushNotificationSchema, ActionPerformed } from '@capacitor/push-notifications';

// ===========================================================================
// 🎓 درس: خدمة الإشعارات (Push Notification Service)
// ===========================================================================
// هذا الملف يدير كل ما يتعلق بالإشعارات على الهاتف:
// - طلب الإذن من المستخدم
// - الحصول على Device Token (معرف الجهاز)
// - استقبال الإشعارات

// 🔑 Token الجهاز - سنرسله للسيرفر ليعرف كيف يرسل لنا إشعارات
let deviceToken: string | null = null;

// 📱 التحقق من أن التطبيق يعمل على هاتف (وليس متصفح)
export const isPushNotificationsAvailable = (): boolean => {
    return Capacitor.isNativePlatform();
};

// 🔔 طلب إذن الإشعارات من المستخدم
export const requestNotificationPermission = async (): Promise<boolean> => {
    if (!isPushNotificationsAvailable()) {
        console.log('📱 Push notifications not available on web');
        return false;
    }

    try {
        // نطلب الإذن من المستخدم
        const permission = await PushNotifications.requestPermissions();

        if (permission.receive === 'granted') {
            // ✅ المستخدم وافق! نسجل الجهاز
            await PushNotifications.register();
            return true;
        } else {
            console.log('❌ User denied push notification permission');
            return false;
        }
    } catch (error) {
        console.error('Error requesting notification permission:', error);
        return false;
    }
};

// 📲 تهيئة الإشعارات عند بدء التطبيق
export const initializePushNotifications = (
    onTokenReceived: (token: string) => void,
    onNotificationReceived?: (notification: PushNotificationSchema) => void,
    onNotificationAction?: (action: ActionPerformed) => void
): void => {
    if (!isPushNotificationsAvailable()) {
        console.log('📱 Push notifications not available');
        return;
    }

    // 🎫 عندما نحصل على Token من Firebase
    PushNotifications.addListener('registration', (token: Token) => {
        console.log('✅ Push registration success, token:', token.value);
        deviceToken = token.value;
        onTokenReceived(token.value);
    });

    // ❌ في حالة فشل التسجيل
    PushNotifications.addListener('registrationError', (error) => {
        console.error('❌ Push registration failed:', error);
    });

    // 📬 عندما يصل إشعار والتطبيق مفتوح (Foreground)
    PushNotifications.addListener('pushNotificationReceived', (notification) => {
        console.log('📬 Notification received:', notification);
        if (onNotificationReceived) {
            onNotificationReceived(notification);
        }
    });

    // 👆 عندما يضغط المستخدم على الإشعار
    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
        console.log('👆 Notification action:', action);
        if (onNotificationAction) {
            onNotificationAction(action);
        }
    });
};

// 🔑 الحصول على Token الحالي
export const getDeviceToken = (): string | null => {
    return deviceToken;
};

// 🧹 تنظيف المستمعين (عند الخروج)
export const cleanupPushNotifications = (): void => {
    PushNotifications.removeAllListeners();
};
