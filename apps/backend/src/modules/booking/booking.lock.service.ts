import prisma from "../../lib/prisma";
import createHttpError from "http-errors";

const LOCK_DURATION_MINUTES = 5;

export const lockSeat = async (tripId: string, seatNumber: number, userId: string) => {
    // 1. Check if seat is already booked
    const existingReservation = await prisma.reservationSeat.findFirst({
        where: {
            seatNumber,
            reservation: {
                tripId,
                status: { not: 'cancelled' }
            }
        }
    });

    if (existingReservation) {
        throw createHttpError(400, "المقعد محجوز بالفعل");
    }

    // 2. Check if seat is locked by someone else
    const existingLock = await prisma.seatLock.findUnique({
        where: {
            tripId_seatNumber: {
                tripId,
                seatNumber
            }
        }
    });

    if (existingLock) {
        if (existingLock.userId === userId) {
            // Refresh lock
            const expiresAt = new Date(Date.now() + LOCK_DURATION_MINUTES * 60 * 1000);
            return prisma.seatLock.update({
                where: { id: existingLock.id },
                data: { expiresAt }
            });
        }

        if (existingLock.expiresAt > new Date()) {
            throw createHttpError(400, "المقعد محجوز مؤقتاً لمستخدم آخر");
        } else {
            // Lock expired, delete it and allow new lock
            await prisma.seatLock.delete({ where: { id: existingLock.id } });
        }
    }

    // 3. Create new lock
    const expiresAt = new Date(Date.now() + LOCK_DURATION_MINUTES * 60 * 1000);
    return prisma.seatLock.create({
        data: {
            tripId,
            seatNumber,
            userId,
            expiresAt
        }
    });
};

export const unlockSeat = async (tripId: string, seatNumber: number, userId: string) => {
    const lock = await prisma.seatLock.findUnique({
        where: {
            tripId_seatNumber: {
                tripId,
                seatNumber
            }
        }
    });

    if (!lock) return;

    if (lock.userId !== userId) {
        throw createHttpError(403, "لا يمكنك إلغاء قفل مقعد ليس محجوزاً لك");
    }

    await prisma.seatLock.delete({
        where: { id: lock.id }
    });
};

export const getLockedSeats = async (tripId: string) => {
    // Clean up expired locks first
    await prisma.seatLock.deleteMany({
        where: {
            expiresAt: { lt: new Date() }
        }
    });

    return prisma.seatLock.findMany({
        where: {
            tripId,
            expiresAt: { gt: new Date() }
        }
    });
};
