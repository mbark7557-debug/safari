import { z } from "zod";

export const topUpSchema = z.object({
  amount: z.number().int().positive(),
  description: z.string().optional(),
});

export type TopUpInput = z.infer<typeof topUpSchema>;

