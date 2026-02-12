import prisma from "../../lib/prisma";

// ===========================================================================
// 🔧 خدمة إعدادات النظام (System Settings Service)
// ===========================================================================

// الإعدادات الافتراضية
const DEFAULT_SETTINGS = {
    id: "system",
    maintenanceMode: false,
    maintenanceMessage: "جاري إجراء صيانة مؤقتة. يمكنك التصفح ورؤية حجوزاتك، لكن لا يمكن إجراء حجوزات جديدة حالياً.",
    allowBrowsingInMaint: true,
    blockBookingInMaint: true,
    blockWalletInMaint: true,
};

/**
 * 📖 جلب إعدادات النظام
 */
export const getSystemSettings = async () => {
    let settings = await prisma.systemSettings.findUnique({
        where: { id: "system" },
    });

    // إذا لم توجد إعدادات، أنشئ الافتراضية
    if (!settings) {
        settings = await prisma.systemSettings.create({
            data: DEFAULT_SETTINGS,
        });
    }

    return settings;
};

/**
 * 🔄 تحديث إعدادات النظام
 */
export const updateSystemSettings = async (data: {
    maintenanceMode?: boolean;
    maintenanceMessage?: string;
    allowBrowsingInMaint?: boolean;
    blockBookingInMaint?: boolean;
    blockWalletInMaint?: boolean;
}) => {
    return await prisma.systemSettings.upsert({
        where: { id: "system" },
        update: data,
        create: {
            ...DEFAULT_SETTINGS,
            ...data,
        },
    });
};

/**
 * 🛠️ التحقق من وضع الصيانة
 */
export const isMaintenanceMode = async (): Promise<{
    active: boolean;
    message: string | null;
    allowBrowsing: boolean;
    blockBooking: boolean;
    blockWallet: boolean;
}> => {
    const settings = await getSystemSettings();

    return {
        active: settings.maintenanceMode,
        message: settings.maintenanceMessage,
        allowBrowsing: settings.allowBrowsingInMaint,
        blockBooking: settings.blockBookingInMaint,
        blockWallet: settings.blockWalletInMaint,
    };
};

/**
 * 💰 حساب العمولة للرحلة
 */
export const calculateCommission = async (tripId: string): Promise<{
    rate: number;
    source: 'trip' | 'agency' | 'default';
}> => {
    const trip = await prisma.trip.findUnique({
        where: { id: tripId },
        include: {
            bus: {
                include: {
                    agency: true,
                },
            },
        },
    });

    if (!trip) {
        return { rate: 10, source: 'default' };
    }

    // أولوية 1: عمولة مخصصة للرحلة
    if (trip.customCommissionRate !== null) {
        return { rate: trip.customCommissionRate, source: 'trip' };
    }

    // أولوية 2: عمولة الوكالة
    if (trip.bus?.agency?.commissionRate) {
        return { rate: trip.bus.agency.commissionRate, source: 'agency' };
    }

    // أولوية 3: العمولة الافتراضية
    return { rate: 10, source: 'default' };
};

/**
 * 💵 حساب مبلغ العمولة من السعر
 */
export const calculateCommissionAmount = async (tripId: string, price: number): Promise<{
    rate: number;
    amount: number;
    netAmount: number;
    source: 'trip' | 'agency' | 'default';
}> => {
    const { rate, source } = await calculateCommission(tripId);
    const amount = Math.round((price * rate) / 100);
    const netAmount = price - amount;

    return {
        rate,
        amount,
        netAmount,
        source,
    };
};
