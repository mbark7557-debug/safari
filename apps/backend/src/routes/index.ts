import { Router } from "express";
import { healthRouter } from "./health.route";
import { authRouter } from "../modules/auth/auth.route";
import { tripRouter } from "../modules/trip/trip.route";
import { walletRouter } from "../modules/wallet/wallet.route";
import { bookingRouter } from "../modules/booking/booking.route";
import { agencyRouter } from "../modules/agency/agency.route";
import { adminRouter } from "../modules/admin/admin.route";
import { notificationRouter } from "../modules/notification/notification.route";
import { systemRouter } from "../modules/system/system.route";
import uploadRouter from "../modules/upload/upload.routes";
import { handleChat } from "../controllers/chatController";

const router = Router();

router.use("/health", healthRouter);
router.use("/auth", authRouter);
router.use("/trips", tripRouter);
router.use("/wallet", walletRouter);
router.use("/bookings", bookingRouter);
router.use("/agency", agencyRouter);
router.use("/admin", adminRouter);
router.use("/notifications", notificationRouter);
router.use("/system", systemRouter); // 🔧 إعدادات النظام ووضع الصيانة
router.use("/upload", uploadRouter);
router.post("/chat", handleChat);

export const apiRouter = router;

