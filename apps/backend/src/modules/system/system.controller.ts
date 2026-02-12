import type { Request, Response } from "express";
import { getSystemSettings, updateSystemSettings, isMaintenanceMode } from "./system.service";
import { createHttpError } from "../../utils/httpError";

// ===========================================================================
// 🔧 وحدة تحكم إعدادات النظام (System Settings Controller)
// ===========================================================================

/**
 * 📖 جلب إعدادات النظام (للـ Admin فقط)
 */
export const getSettingsController = async (req: Request, res: Response) => {
    if (!req.user || req.user.role !== "ADMIN") {
        throw createHttpError(403, "Forbidden: Admins only");
    }

    const settings = await getSystemSettings();
    res.json({ success: true, data: settings });
};

/**
 * 🔄 تحديث إعدادات النظام (للـ Admin فقط)
 */
export const updateSettingsController = async (req: Request, res: Response) => {
    if (!req.user || req.user.role !== "ADMIN") {
        throw createHttpError(403, "Forbidden: Admins only");
    }

    const { maintenanceMode, maintenanceMessage, allowBrowsingInMaint, blockBookingInMaint, blockWalletInMaint } = req.body;

    const settings = await updateSystemSettings({
        maintenanceMode,
        maintenanceMessage,
        allowBrowsingInMaint,
        blockBookingInMaint,
        blockWalletInMaint,
    });

    res.json({ success: true, data: settings, message: "Settings updated successfully" });
};

/**
 * 🛠️ جلب حالة الصيانة (للجميع)
 */
export const getMaintenanceStatusController = async (req: Request, res: Response) => {
    const status = await isMaintenanceMode();
    res.json({ success: true, data: status });
};
