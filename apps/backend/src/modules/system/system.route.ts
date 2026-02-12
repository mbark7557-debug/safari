import { Router } from "express";
import { getSettingsController, updateSettingsController, getMaintenanceStatusController } from "./system.controller";
import { requireAuth } from "../../middleware/authMiddleware";

const router = Router();

// 🔓 متاح للجميع - جلب حالة الصيانة
router.get("/maintenance-status", getMaintenanceStatusController);

// 🔒 للـ Admin فقط
router.get("/settings", requireAuth, getSettingsController);
router.patch("/settings", requireAuth, updateSettingsController);

export const systemRouter = router;
