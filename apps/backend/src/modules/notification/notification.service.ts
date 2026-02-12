import prisma from "../../lib/prisma";
import { sendPushNotification, broadcastPushNotification } from "../../lib/firebase";

export const getUserNotifications = async (userId: string) => {
    return prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
    });
};

export const markNotificationsRead = async (userId: string) => {
    await prisma.notification.updateMany({
        where: { userId, read: false },
        data: { read: true },
    });
};

export const createNotification = async (userId: string, title: string, message: string, type: string = "system") => {
    // 1. حفظ الإشعار في قاعدة البيانات
    const notification = await prisma.notification.create({
        data: {
            userId,
            title,
            message,
            type,
        },
    });

    // 2. إرسال Push Notification للمستخدم
    await sendPushNotification(userId, title, message, {
        notificationId: notification.id,
        type
    });

    return notification;
};

export const broadcastNotification = async (title: string, message: string, type: string = "system") => {
    const users = await prisma.user.findMany({ select: { id: true } });
    if (users.length === 0) return;

    // 1. حفظ الإشعارات في قاعدة البيانات
    await prisma.notification.createMany({
        data: users.map(user => ({
            userId: user.id,
            title,
            message,
            type,
            read: false
        }))
    });

    // 2. إرسال Push Notifications لجميع الأجهزة
    await broadcastPushNotification(title, message, { type });
};

