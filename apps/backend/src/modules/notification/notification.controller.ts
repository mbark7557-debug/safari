import type { Request, Response } from "express";
import { getUserNotifications, markNotificationsRead } from "./notification.service";
import prisma from "../../lib/prisma";
import { createHttpError } from "../../utils/httpError";

export const getNotificationsController = async (req: Request, res: Response) => {
    if (!req.user) {
        throw createHttpError(401, "Unauthorized");
    }
    const notifications = await getUserNotifications(req.user.id);
    res.json({ success: true, data: notifications });
};

export const markReadController = async (req: Request, res: Response) => {
    if (!req.user) {
        throw createHttpError(401, "Unauthorized");
    }
    await markNotificationsRead(req.user.id);
    res.json({ success: true });
};

export const getUnreadCountController = async (req: Request, res: Response) => {
    if (!req.user) {
        throw createHttpError(401, "Unauthorized");
    }
    const count = await prisma.notification.count({
        where: { userId: req.user.id, read: false },
    });
    res.json({ success: true, data: { count } });
};

export const sendNotificationController = async (req: Request, res: Response) => {
    if (!req.user || req.user.role !== 'ADMIN') {
        throw createHttpError(403, "Forbidden: Admins only");
    }
    const { title, message } = req.body;
    if (!title || !message) {
        throw createHttpError(400, "Title and message are required");
    }

    // Import dynamically to avoid circular dependency issues if any, or just use the imported one
    const { broadcastNotification } = require("./notification.service");
    await broadcastNotification(title, message);

    res.json({ success: true, message: "Notification sent to all users" });
};

// ===========================================================================
// 📱 تسجيل Device Token لاستقبال الإشعارات
// ===========================================================================
export const registerDeviceController = async (req: Request, res: Response) => {
    if (!req.user) {
        throw createHttpError(401, "Unauthorized");
    }

    const { fcmToken, platform = 'android' } = req.body;
    if (!fcmToken || typeof fcmToken !== 'string') {
        throw createHttpError(400, "fcmToken is required");
    }

    // حفظ الـ Token في جدول DeviceToken (أو تحديثه إذا موجود)
    await prisma.deviceToken.upsert({
        where: { token: fcmToken },
        update: {
            userId: req.user.id,
            platform,
            updatedAt: new Date(),
        },
        create: {
            userId: req.user.id,
            token: fcmToken,
            platform,
        },
    });

    console.log(`📱 Device registered for user ${req.user.id}: ${fcmToken.substring(0, 20)}...`);
    res.json({ success: true, message: "Device registered successfully" });
};
