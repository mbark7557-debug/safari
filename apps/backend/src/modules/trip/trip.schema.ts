import { z } from "zod";

// Relaxed: accepts Arabic, English letters, underscores, hyphens, and spaces
const cityKeyRegex = /^[\u0600-\u06FFa-zA-Z0-9_\-\s]+$/;

const baseTripSchema = z.object({
    busId: z.string().min(1, "معرف البص مطلوب"),
    origin: z.string().min(2).regex(cityKeyRegex, "المدينة غير صالحة"),
    destination: z.string().min(2).regex(cityKeyRegex, "المدينة غير صالحة"),
    departureTime: z.coerce.date().refine(date => date > new Date(), { message: "تاريخ المغادرة يجب أن يكون في المستقبل" }),
    arrivalTime: z.coerce.date(),
    price: z.coerce.number().int().positive("السعر يجب أن يكون أكبر من صفر"),
    recurrence: z.object({
        frequency: z.enum(["daily", "weekly"]),
        count: z.coerce.number().int().min(2).max(30)
    }).optional(),
});

export const createTripSchema = baseTripSchema.refine(data => data.arrivalTime > data.departureTime, {
    message: "تاريخ الوصول يجب أن يكون بعد تاريخ المغادرة",
    path: ["arrivalTime"]
});

export const updateTripSchema = baseTripSchema.partial();
