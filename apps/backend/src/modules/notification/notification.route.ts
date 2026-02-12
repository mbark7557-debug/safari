import { Router } from "express";
import { getNotificationsController, markReadController, getUnreadCountController, sendNotificationController, registerDeviceController } from "./notification.controller";
import { requireAuth } from "../../middleware/authMiddleware";

const router = Router();

router.get("/", requireAuth, getNotificationsController);
router.post("/read", requireAuth, markReadController);
router.get("/unread-count", requireAuth, getUnreadCountController);
router.post("/send", requireAuth, sendNotificationController);
router.post("/register-device", requireAuth, registerDeviceController); // 📱 تسجيل Device Token

export const notificationRouter = router;
