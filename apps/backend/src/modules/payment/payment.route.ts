import { Router } from "express";
import { requireAuth } from "../../middleware/authMiddleware";
import { upload } from "../upload/multer.config";
import { 
  uploadReceiptController, 
  approveReceiptController, 
  rejectReceiptController, 
  listPendingController 
} from "./payment.controller";

export const paymentRouter = Router();

// مسار المستخدم العادي لرفع الإيصال
// نستخدم نفس الدالة الجاهزة in the upload module لرفع الصور
paymentRouter.post("/upload", requireAuth, upload.single("image"), uploadReceiptController);

// مسارات الأدمن/الوكالة (يجب إضافة middleware تحقق من الصلاحيات للأدمن لاحقاً إن لزم)
paymentRouter.get("/pending", requireAuth, listPendingController);
paymentRouter.post("/:id/approve", requireAuth, approveReceiptController);
paymentRouter.post("/:id/reject", requireAuth, rejectReceiptController);
