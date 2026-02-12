import prisma from "../../lib/prisma";
import { createHttpError } from "../../utils/httpError";
import type { UserRole } from "@prisma/client";

export const listTrips = async (filters?: { origin?: string; destination?: string }) => {
    return prisma.trip.findMany({
        where: {
            departureTime: {
                gte: new Date(),
            },
            ...(filters?.origin ? { origin: filters.origin } : {}),
            ...(filters?.destination ? { destination: filters.destination } : {}),
        },
        include: {
            bus: {
                include: {
                    agency: true
                }
            },
        },
        orderBy: {
            departureTime: "asc",
        },
    });
};

export const createTrip = async (
    data: {
        busId: string;
        origin: string;
        destination: string;
        departureTime: Date;
        arrivalTime: Date;
        price: number;
    },
    userRole: UserRole,
) => {
    if (userRole === "PASSENGER") {
        throw createHttpError(403, "التصريح غير كافٍ");
    }

    if (data.departureTime <= new Date()) {
        throw createHttpError(400, "تاريخ الرحلة يجب أن يكون في المستقبل");
    }

    const { recurrence, ...tripData } = data as any;

    if (recurrence) {
        const tripsToCreate = [];
        const { frequency, count } = recurrence;

        for (let i = 0; i < count; i++) {
            const departure = new Date(tripData.departureTime);
            const arrival = new Date(tripData.arrivalTime);

            if (frequency === 'daily') {
                departure.setDate(departure.getDate() + i);
                arrival.setDate(arrival.getDate() + i);
            } else if (frequency === 'weekly') {
                departure.setDate(departure.getDate() + (i * 7));
                arrival.setDate(arrival.getDate() + (i * 7));
            }

            tripsToCreate.push({
                ...tripData,
                departureTime: departure,
                arrivalTime: arrival
            });
        }

        return prisma.$transaction(
            tripsToCreate.map(t => prisma.trip.create({ data: t }))
        );
    }

    return prisma.trip.create({ data });
};

export const updateTrip = async (
    tripId: string,
    data: Partial<{
        busId: string;
        origin: string;
        destination: string;
        departureTime: Date;
        arrivalTime: Date;
        price: number;
    }>,
    userRole: UserRole,
) => {
    if (userRole === "PASSENGER") {
        throw createHttpError(403, "التصريح غير كافٍ");
    }

    const existing = await prisma.trip.findUnique({ where: { id: tripId } });
    if (!existing) throw createHttpError(404, "الرحلة غير موجودة");

    return prisma.trip.update({
        where: { id: tripId },
        data,
    });
};
