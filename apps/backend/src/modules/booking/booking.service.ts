import prisma from "../../lib/prisma";
import { createHttpError } from "../../utils/httpError";
import type { CreateBookingInput } from "./booking.schema";
import { createNotification } from "../notification/notification.service";
import { Prisma } from "@prisma/client";

// Define PaymentMethod locally since it's missing from the generated client
enum PaymentMethod {
  CASH = "CASH",
  ELECTRONIC = "ELECTRONIC"
}

export const listUserBookings = async (userId: string) => {
  return prisma.reservation.findMany({
    where: { userId },
    include: {
      trip: {
        select: {
          id: true,
          origin: true,
          destination: true,
          departureTime: true,
          arrivalTime: true,
          price: true,
          bus: {
            select: {
              plate: true,
              model: true,
              agency: {
                select: {
                  name: true,
                  phone: true
                }
              }
            }
          }
        }
      },
      seats: true,
    },
    orderBy: { reservationDate: "desc" },
  });
};

export const listTripTakenSeats = async (tripId: string) => {
  const seats = await prisma.reservationSeat.findMany({
    where: {
      reservation: {
        tripId,
        status: { not: "cancelled" },
      },
    },
    select: { seatNumber: true },
  });
  return seats.map((s: { seatNumber: number }) => s.seatNumber);
};

const prepareSeats = async (tripId: string, seats: number[], tx: Prisma.TransactionClient) => {
  const takenSeats = await tx.reservationSeat.findMany({
    where: {
      reservation: {
        tripId,
        status: { not: "cancelled" },
      },
    },
    select: { seatNumber: true },
  });
  const conflicts = takenSeats.map((s: { seatNumber: number }) => s.seatNumber).filter((seat: number) => seats.includes(seat));
  if (conflicts.length > 0) {
    throw createHttpError(409, `المقاعد ${conflicts.join(", ")} محجوزة بالفعل`);
  }
};

export const createBookingForUser = async (userId: string, input: CreateBookingInput) => {
  const seats = Array.from(new Set(input.seats));
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const trip = await tx.trip.findUnique({
      where: { id: input.tripId },
      include: { bus: true },
    });
    if (!trip) throw createHttpError(404, "الرحلة غير موجودة");
    if (trip.departureTime <= new Date()) {
      throw createHttpError(400, "لا يمكن الحجز لرحلة منتهية");
    }

    await prepareSeats(input.tripId, seats, tx);

    const totalAmount = trip.price * seats.length;

    let resStatus = "confirmed";
    let messageText = "تم تأكيد الحجز ✅";
    let messageBody = `تم حجز رحلة إلى ${trip.destination} بنجاح.`;

    if (input.paymentMethod === "ELECTRONIC") {
      resStatus = "pending_payment";
      messageText = "حجز بانتظار الدفع ⏳";
      messageBody = `حجزك محفوظ، يرجى إرسال المبلغ لرقم حسابنا البنكي ورفع الإيصال في غضون ساعتين.`;
    } else if (input.paymentMethod === "CASH") {
      resStatus = "pending_payment";
      messageText = "حجز نقدي 💵";
      messageBody = `حجزك محفوظ، يرجى التوجه لمكتب الوكالة للدفع نقداً.`;
    }

    const user = await tx.user.findUnique({ where: { id: userId }, select: { fullName: true } });

    const reservation = await tx.reservation.create({
      data: {
        tripId: trip.id,
        userId,
        passengerName: input.passengerName || user?.fullName || "راكب",
        paymentMethod: input.paymentMethod as PaymentMethod,
        totalAmount,
        status: resStatus,
        seats: {
          create: seats.map((seatNumber) => ({ seatNumber, tripId: trip.id })),
        },
      },
      include: {
        trip: { include: { bus: true } },
        seats: true,
      },
    });

    // Notify User
    await createNotification(
      userId,
      messageText,
      `${messageBody} رقم الحجز: ${reservation.id.slice(-6)}`,
      "booking"
    );

    return reservation;
  });
};

export const cancelBookingForUser = async (userId: string, reservationId: string) => {
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const reservation = await tx.reservation.findUnique({
      where: { id: reservationId },
    });
    if (!reservation || reservation.userId !== userId) {
      throw createHttpError(404, "الحجز غير موجود");
    }
    if (reservation.status === "cancelled") {
      throw createHttpError(400, "الحجز ملغى مسبقاً");
    }

    await tx.reservation.update({
      where: { id: reservationId },
      data: { status: "cancelled" },
    });



    await createNotification(
      userId,
      "تم إلغاء الحجز ❌",
      `تم إلغاء حجزك للرحلة واسترداد المبلغ إلى محفظتك.`,
      "booking"
    );
  });
};

export const createCashBooking = async (
  employeeId: string,
  agencyId: string,
  input: CreateBookingInput,
) => {
  const seats = Array.from(new Set(input.seats));
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const trip = await tx.trip.findUnique({
      where: { id: input.tripId },
      include: { bus: true },
    });
    if (!trip) throw createHttpError(404, "الرحلة غير موجودة");
    if (trip.bus.agencyId !== agencyId) {
      throw createHttpError(403, "غير مخول بالوصول لهذه الرحلة");
    }
    if (trip.departureTime <= new Date()) {
      throw createHttpError(400, "لا يمكن الحجز لرحلة منتهية");
    }

    await prepareSeats(input.tripId, seats, tx);

    const totalAmount = trip.price * seats.length;

    const reservation = await tx.reservation.create({
      data: {
        tripId: trip.id,
        passengerName: input.passengerName || "راكب",
        paymentMethod: PaymentMethod.CASH,
        totalAmount,
        bookedById: employeeId,
        seats: {
          create: seats.map((seatNumber) => ({ seatNumber, tripId: trip.id })),
        },
      },
      include: {
        trip: { include: { bus: true } },
        seats: true,
      },
    });

    return reservation;
  });
};

export const getTripManifestForAgency = async (agencyId: string, tripId: string) => {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: { bus: true },
  });
  if (!trip || trip.bus.agencyId !== agencyId) {
    throw createHttpError(404, "الرحلة غير موجودة أو غير تابعة لك");
  }
  return prisma.reservation.findMany({
    where: { tripId, status: "confirmed" },
    include: { seats: true },
    orderBy: { passengerName: "asc" },
  });
};

export const getBookingById = async (reservationId: string) => {
  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: {
      trip: {
        select: {
          origin: true,
          destination: true,
          departureTime: true,
          bus: {
            select: {
              plate: true,
              agency: { select: { name: true } }
            }
          }
        }
      },
      seats: true,
    },
  });
  if (!reservation) throw createHttpError(404, "الحجز غير موجود");
  return reservation;
};

