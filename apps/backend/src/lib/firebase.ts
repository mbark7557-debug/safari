import admin from 'firebase-admin';
import prisma from './prisma';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

// ===========================================================================
// 🔥 Firebase Admin SDK - لإرسال Push Notifications
// ===========================================================================

let firebaseInitialized = false;

/**
 * تهيئة Firebase Admin SDK
 * يحاول أولاً: Environment Variable (للـ Render)
 * ثم يحاول: firebase-service-account.json (للتطوير المحلي)
 */
export const initializeFirebase = () => {
    if (firebaseInitialized) return;

    try {
        let serviceAccount: any = null;

        // الخيار 1: Environment Variable (للـ Render والاستضافة)
        const envKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
        if (envKey) {
            try {
                serviceAccount = JSON.parse(envKey);
                console.log('📦 Loading Firebase credentials from environment variable');
            } catch (parseError) {
                console.warn('⚠️ Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY:', parseError);
            }
        }

        // الخيار 2: ملف JSON (للتطوير المحلي)
        if (!serviceAccount) {
            const serviceAccountPath = join(__dirname, '../../firebase-service-account.json');
            if (existsSync(serviceAccountPath)) {
                serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf-8'));
                console.log('📁 Loading Firebase credentials from file');
            }
        }

        // لم نجد أي مصدر
        if (!serviceAccount) {
            console.warn('⚠️ No Firebase credentials found. Push notifications disabled.');
            console.warn('   Set FIREBASE_SERVICE_ACCOUNT_KEY env var or add firebase-service-account.json');
            return;
        }

        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });

        firebaseInitialized = true;
        console.log('✅ Firebase Admin initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize Firebase:', error);
    }
};

/**
 * إرسال push notification لمستخدم معين
 */
export const sendPushNotification = async (
    userId: string,
    title: string,
    body: string,
    data?: Record<string, string>
): Promise<boolean> => {
    if (!firebaseInitialized) {
        console.log('📱 Firebase not initialized, skipping push notification');
        return false;
    }

    try {
        // جلب device tokens للمستخدم
        const devices = await prisma.deviceToken.findMany({
            where: { userId }
        });

        if (devices.length === 0) {
            console.log(`📱 No devices registered for user ${userId}`);
            return false;
        }

        const tokens = devices.map(d => d.token);

        const message: admin.messaging.MulticastMessage = {
            tokens,
            notification: {
                title,
                body,
            },
            // بسّطنا الرسالة لتتطابق مع Firebase Console
            android: {
                priority: 'high',
            }
        };

        const response = await admin.messaging().sendEachForMulticast(message);
        console.log(`📬 Push sent: ${response.successCount}/${tokens.length} successful`);

        // إزالة tokens الفاشلة
        const failedTokens: string[] = [];
        response.responses.forEach((resp, idx) => {
            if (!resp.success && resp.error?.code === 'messaging/registration-token-not-registered') {
                failedTokens.push(tokens[idx]);
            }
        });

        if (failedTokens.length > 0) {
            await prisma.deviceToken.deleteMany({
                where: { token: { in: failedTokens } }
            });
            console.log(`🗑️ Removed ${failedTokens.length} invalid tokens`);
        }

        return response.successCount > 0;
    } catch (error) {
        console.error('❌ Failed to send push notification:', error);
        return false;
    }
};

/**
 * إرسال push notification لجميع المستخدمين
 */
export const broadcastPushNotification = async (
    title: string,
    body: string,
    data?: Record<string, string>
): Promise<number> => {
    if (!firebaseInitialized) {
        console.log('📱 Firebase not initialized, skipping broadcast');
        return 0;
    }

    try {
        const allDevices = await prisma.deviceToken.findMany();

        if (allDevices.length === 0) {
            console.log('📱 No devices registered for broadcast');
            return 0;
        }

        const tokens = allDevices.map(d => d.token);

        // Firebase يسمح بـ 500 token في المرة الواحدة
        const chunks: string[][] = [];
        for (let i = 0; i < tokens.length; i += 500) {
            chunks.push(tokens.slice(i, i + 500));
        }

        let successCount = 0;

        for (const chunk of chunks) {
            const message: admin.messaging.MulticastMessage = {
                tokens: chunk,
                notification: { title, body },
                // بسّطنا الرسالة لتتطابق مع Firebase Console
                android: {
                    priority: 'high',
                }
            };

            const response = await admin.messaging().sendEachForMulticast(message);
            successCount += response.successCount;
        }

        console.log(`📬 Broadcast push sent: ${successCount}/${tokens.length} successful`);
        return successCount;
    } catch (error) {
        console.error('❌ Failed to broadcast push notification:', error);
        return 0;
    }
};
