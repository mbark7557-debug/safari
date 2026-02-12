// ===========================================================================
// 💰 تنسيق المبالغ المالية (Money Formatting)
// ===========================================================================
// يحول الأرقام الكبيرة لصيغة مختصرة:
// 1,000 → 1K | 1,500,000 → 1.5M | 1,000,000,000 → 1B
// مع دعم العربية والإنجليزية

type FormatOptions = {
    locale?: 'ar' | 'en';
    currency?: string;
    showCurrency?: boolean;
    decimals?: number;
    compact?: boolean; // استخدام k/m/b
};

const defaultOptions: FormatOptions = {
    locale: 'ar',
    currency: 'SDG',
    showCurrency: true,
    decimals: 0,
    compact: true,
};

/**
 * 🎯 تنسيق المبلغ المالي
 * @param amount - المبلغ بالأرقام
 * @param options - خيارات التنسيق
 * @returns المبلغ منسق كنص
 */
export const formatMoney = (
    amount: number | string | null | undefined,
    options: Partial<FormatOptions> = {}
): string => {
    // التعامل مع القيم الفارغة
    if (amount === null || amount === undefined || amount === '') {
        return options.locale === 'en' ? '0' : '٠';
    }

    // تحويل لرقم
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;

    if (isNaN(num)) {
        return options.locale === 'en' ? '0' : '٠';
    }

    const opts = { ...defaultOptions, ...options };

    // إذا كان الرقم صغير (أقل من 1000) نعرضه كاملاً
    if (!opts.compact || Math.abs(num) < 1000) {
        const formatted = num.toLocaleString(opts.locale === 'ar' ? 'ar-SA' : 'en-US', {
            minimumFractionDigits: opts.decimals,
            maximumFractionDigits: opts.decimals,
        });
        return opts.showCurrency ? `${formatted} ${opts.currency}` : formatted;
    }

    // تحويل لصيغة مختصرة (k/m/b)
    let suffix = '';
    let value = num;

    if (Math.abs(num) >= 1_000_000_000) {
        // مليارات
        value = num / 1_000_000_000;
        suffix = 'B';
    } else if (Math.abs(num) >= 1_000_000) {
        // ملايين
        value = num / 1_000_000;
        suffix = 'M';
    } else if (Math.abs(num) >= 1_000) {
        // آلاف
        value = num / 1_000;
        suffix = 'K';
    }

    // تحديد عدد الخانات العشرية بناءً على الحجم
    let decimalPlaces = 0;
    if (value < 10) {
        decimalPlaces = 1; // 1.5K, 2.3M
    } else if (value < 100) {
        decimalPlaces = 1; // 15.5K, 23.4M
    }

    // تنسيق الرقم
    const formattedValue = value.toFixed(decimalPlaces).replace(/\.0$/, '');

    // النتيجة النهائية
    const result = `${formattedValue}${suffix}`;
    return opts.showCurrency ? `${result} ${opts.currency}` : result;
};

/**
 * 🎯 تنسيق المبلغ بالكامل (بدون اختصار)
 */
export const formatMoneyFull = (
    amount: number | string | null | undefined,
    options: Partial<FormatOptions> = {}
): string => {
    return formatMoney(amount, { ...options, compact: false });
};

/**
 * 🎯 تنسيق المبلغ بدون عملة
 */
export const formatNumber = (
    amount: number | string | null | undefined,
    options: Partial<FormatOptions> = {}
): string => {
    return formatMoney(amount, { ...options, showCurrency: false });
};

/**
 * 🎯 تحويل نص مبلغ لرقم
 */
export const parseMoney = (value: string): number => {
    // إزالة العملة والفواصل
    const cleaned = value
        .replace(/[^\d.-]/g, '')
        .replace(/,/g, '');
    return parseFloat(cleaned) || 0;
};

/**
 * 🎯 التحقق من صحة مبلغ
 */
export const isValidMoney = (value: string | number): boolean => {
    const num = typeof value === 'string' ? parseMoney(value) : value;
    return !isNaN(num) && num >= 0;
};

// تصدير افتراضي
export default formatMoney;
