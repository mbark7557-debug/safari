import prisma from "../../lib/prisma";
import { createHttpError } from "../../utils/httpError";

export const uploadPaymentReceiptService = async (reservationId: string, receiptUrl: string) => {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({
      where: { id: reservationId },
    });

    if (!reservation) throw createHttpError(404, "الحجز غير موجود");
    if (reservation.status !== "pending_payment") {
      throw createHttpError(400, "هذا الحجز لا ينتظر دفع إلكتروني يدوي");
    }

    // تأكد من عدم وجود إيصال مسبق
    const existing = await tx.paymentReceipt.findUnique({
      where: { reservationId }
    });

    if (existing) {
      throw createHttpError(400, "تم رفع إيصال لهذا الحجز مسبقاً وهو قيد المراجعة");
    }

    const paymentReceipt = await tx.paymentReceipt.create({
      data: {
        reservationId,
        receiptUrl,
        status: "PENDING_VERIFICATION"
      }
    });

    await tx.reservation.update({
      where: { id: reservationId },
      data: { status: "PENDING_VERIFICATION" }
    });

    return paymentReceipt;
  });
};

export const approvePaymentReceiptService = async (receiptId: string, adminId: string) => {
  return prisma.$transaction(async (tx) => {
    const receipt = await tx.paymentReceipt.update({
      where: { id: receiptId },
      data: {
        status: "APPROVED",
        reviewedById: adminId,
        reviewedAt: new Date(),
      }
    });

    await tx.reservation.update({
      where: { id: receipt.reservationId },
      data: { status: "confirmed" }
    });

    return receipt;
  });
};

export const rejectPaymentReceiptService = async (receiptId: string, adminId: string, note?: string) => {
  return prisma.$transaction(async (tx) => {
    const receipt = await tx.paymentReceipt.update({
      where: { id: receiptId },
      data: {
        status: "REJECTED",
        note,
        reviewedById: adminId,
        reviewedAt: new Date(),
      }
    });

    await tx.reservation.update({
      where: { id: receipt.reservationId },
      data: { status: "cancelled" }
    });

    return receipt;
  });
};

export const listPendingReceiptsService = async () => {
  return prisma.paymentReceipt.findMany({
    where: { status: "PENDING_VERIFICATION" },
    include: {
      reservation: {
        include: { 
          user: { select: { fullName: true, phone: true } }, 
          trip: { include: { bus: true } } 
        }
      }
    },
    orderBy: { createdAt: "asc" }
  });
};
