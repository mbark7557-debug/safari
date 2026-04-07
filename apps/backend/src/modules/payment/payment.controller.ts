import type { Request, Response } from "express";
import { 
  uploadPaymentReceiptService, 
  approvePaymentReceiptService, 
  rejectPaymentReceiptService, 
  listPendingReceiptsService 
} from "./payment.service";
import { createHttpError } from "../../utils/httpError";

export const uploadReceiptController = async (req: Request, res: Response) => {
  const { reservationId } = req.body;
  if (!reservationId) throw createHttpError(400, "معرف الحجز مطلوب");
  if (!req.file) throw createHttpError(400, "يجب إرفاق صورة الإيصال");

  // بناء الرابط
  const receiptUrl = `/uploads/images/${req.file.filename}`;

  const receipt = await uploadPaymentReceiptService(reservationId, receiptUrl);
  
  res.status(201).json({ 
    success: true, 
    message: "تم رفع الإيصال بنجاح. الحجز قيد المراجعة.", 
    data: receipt 
  });
};

export const approveReceiptController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "غير مصرح");
  
  const receipt = await approvePaymentReceiptService(req.params.id, req.user.id);
  res.json({ success: true, message: "تم تأكيد الحجز بنجاح", data: receipt });
};

export const rejectReceiptController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "غير مصرح");
  
  const { note } = req.body;
  const receipt = await rejectPaymentReceiptService(req.params.id, req.user.id, note);
  res.json({ success: true, message: "تم إلغاء الإيصال والحجز", data: receipt });
};

export const listPendingController = async (req: Request, res: Response) => {
  const receipts = await listPendingReceiptsService();
  res.json({ success: true, data: receipts });
};
