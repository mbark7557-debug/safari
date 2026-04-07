import { z } from "zod";

const nameRegex = /^[\u0600-\u06FFa-zA-Z\s]+$/;

export const createBookingSchema = z.object({
  tripId: z.string().cuid(),
  seats: z.array(z.number().int().positive()).min(1, "يجب اختيار مقعد واحد على الأقل"),
  paymentMethod: z.enum(["CASH", "ELECTRONIC"]).default("ELECTRONIC"),
  passengerName: z.string().min(3).regex(nameRegex, "الاسم يجب أن يحتوي على أحرف فقط").optional(),
});

export const cancelBookingSchema = z.object({
  reason: z.string().optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

