import type { Request, Response } from "express";
import { createHttpError } from "../../utils/httpError";
import { getWalletSummary, creditWallet } from "./wallet.service";
import { topUpSchema } from "./wallet.schema";

export const walletSummaryController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const summary = await getWalletSummary(req.user.id);
  res.json({ success: true, data: summary });
};

export const walletTopUpController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const parsed = topUpSchema.safeParse(req.body);
  if (!parsed.success) {
    throw createHttpError(400, "بيانات غير صالحة", parsed.error.flatten());
  }
  const balance = await creditWallet(
    req.user.id,
    parsed.data.amount,
    parsed.data.description || "شحن محفظة",
  );
  res.json({ success: true, data: { balance } });
};

