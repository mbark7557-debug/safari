import type { Request, Response } from "express";
import { createBookingSchema } from "./booking.schema";
import {
  createBookingForUser,
  listUserBookings,
  cancelBookingForUser,
  listTripTakenSeats,
  createCashBooking,
  getTripManifestForAgency,
} from "./booking.service";
import prisma from "../../lib/prisma";
import { createHttpError } from "../../utils/httpError";

export const listMyBookingsController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const bookings = await listUserBookings(req.user.id);
  res.json({ success: true, data: bookings });
};

export const createBookingController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    throw createHttpError(400, "بيانات غير صالحة", parsed.error.flatten());
  }
  // Removed restriction: Passengers can now book with CASH (Pay at Office)
  const booking = await createBookingForUser(req.user.id, parsed.data);
  res.status(201).json({ success: true, data: booking });
};

export const cancelBookingController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  await cancelBookingForUser(req.user.id, req.params.id);
  res.json({ success: true });
};

export const cashBookingController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  if (!["EMPLOYEE", "AGENCY_MANAGER"].includes(req.user.role)) {
    throw createHttpError(403, "الصلاحيات غير كافية");
  }
  const employee = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { agencyId: true },
  });
  if (!employee?.agencyId) throw createHttpError(400, "غير مرتبط بأي وكالة");

  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    throw createHttpError(400, "بيانات غير صالحة", parsed.error.flatten());
  }

  const booking = await createCashBooking(req.user.id, employee.agencyId, parsed.data);
  res.status(201).json({ success: true, data: booking });
};

export const tripSeatsController = async (req: Request, res: Response) => {
  const seats = await listTripTakenSeats(req.params.tripId);
  res.json({ success: true, data: seats });
};

export const manifestController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  if (!["EMPLOYEE", "AGENCY_MANAGER"].includes(req.user.role)) {
    throw createHttpError(403, "الصلاحيات غير كافية");
  }
  const employee = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { agencyId: true },
  });
  if (!employee?.agencyId) throw createHttpError(400, "غير مرتبط بأي وكالة");
  const manifest = await getTripManifestForAgency(employee.agencyId, req.params.tripId);
  res.json({ success: true, data: manifest });
};

import { lockSeat, unlockSeat, getLockedSeats } from "./booking.lock.service";

export const lockSeatController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const { tripId, seatNumber } = req.body;
  if (!tripId || !seatNumber) throw createHttpError(400, "بيانات غير مكتملة");

  const lock = await lockSeat(tripId, Number(seatNumber), req.user.id);
  res.json({ success: true, data: lock });
};

export const unlockSeatController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const { tripId, seatNumber } = req.body;

  await unlockSeat(tripId, Number(seatNumber), req.user.id);
  res.json({ success: true });
};

export const getLockedSeatsController = async (req: Request, res: Response) => {
  const locks = await getLockedSeats(req.params.tripId);
  res.json({ success: true, data: locks });
};

export const verifyBookingController = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const booking = await prisma.reservation.findUnique({
      where: { id },
      include: {
        trip: {
          include: {
            bus: true,
          },
        },
        seats: true,
        user: {
          select: {
            fullName: true,
          },
        },
      },
    });

    if (!booking) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>حجز غير موجود - سفرك</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; background: #f9fafb; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
            .card { background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); text-align: center; max-width: 90%; width: 400px; }
            h1 { color: #ef4444; margin-bottom: 1rem; }
            p { color: #6b7280; }
          </style>
        </head>
        <body>
          <div class="card">
            <h1>❌ حجز غير موجود</h1>
            <p>عذراً، لم يتم العثور على بيانات لهذا الحجز.</p>
          </div>
        </body>
        </html>
      `);
    }

    const isCancelled = booking.status === "CANCELLED";
    const isCompleted = booking.status === "COMPLETED"; // Assuming you have this status
    const statusColor = isCancelled ? "#ef4444" : isCompleted ? "#6b7280" : "#10b981";
    const statusText = isCancelled ? "ملغي" : isCompleted ? "مكتمل" : "مؤكد";

    const html = `
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>تحقق من الحجز - سفرك</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; background: #f3f4f6; padding: 20px; margin: 0; }
          .container { max-width: 500px; margin: 0 auto; background: white; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1); }
          .header { background: linear-gradient(to right, #4f46e5, #7c3aed); padding: 30px 20px; text-align: center; color: white; }
          .status-badge { background: white; color: ${statusColor}; padding: 8px 16px; border-radius: 50px; font-weight: bold; display: inline-block; margin-top: 10px; }
          .content { padding: 30px 20px; }
          .row { display: flex; justify-content: space-between; margin-bottom: 15px; border-bottom: 1px solid #f3f4f6; padding-bottom: 15px; }
          .row:last-child { border-bottom: none; }
          .label { color: #6b7280; font-size: 0.9rem; }
          .value { font-weight: bold; color: #111827; }
          .footer { background: #f9fafb; padding: 15px; text-align: center; color: #9ca3af; font-size: 0.8rem; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h2 style="margin:0">تذكرة سفرك</h2>
            <div class="status-badge">${statusText}</div>
          </div>
          <div class="content">
            <div class="row">
              <span class="label">المسافر</span>
              <span class="value">${booking.passengerName || booking.user?.fullName || "غير محدد"}</span>
            </div>
            <div class="row">
              <span class="label">من</span>
              <span class="value">${booking.trip.origin}</span>
            </div>
            <div class="row">
              <span class="label">إلى</span>
              <span class="value">${booking.trip.destination}</span>
            </div>
            <div class="row">
              <span class="label">التاريخ</span>
              <span class="value">${new Date(booking.trip.departureTime).toLocaleDateString('ar-EG')}</span>
            </div>
            <div class="row">
              <span class="label">الوقت</span>
              <span class="value">${new Date(booking.trip.departureTime).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div class="row">
              <span class="label">رقم البص</span>
              <span class="value">${booking.trip.bus.plate}</span>
            </div>
            <div class="row">
              <span class="label">المقاعد</span>
              <span class="value" dir="ltr">${booking.seats.map((s: any) => s.seatNumber).join(', ')}</span>
            </div>
          </div>
          <div class="footer">
            تم التحقق بواسطة نظام سفرك
          </div>
        </div>
      </body>
      </html>
    `;

    res.send(html);
  } catch (error) {
    console.error(error);
    res.status(500).send("حدث خطأ في الخادم");
  }
};
