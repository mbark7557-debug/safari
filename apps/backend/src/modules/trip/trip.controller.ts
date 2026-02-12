import type { Request, Response } from "express";
import { createTripSchema, updateTripSchema } from "./trip.schema";
import { createTrip, listTrips, updateTrip } from "./trip.service";
import { createHttpError } from "../../utils/httpError";

export const listTripsController = async (req: Request, res: Response) => {
    const { origin, destination } = req.query;
    const trips = await listTrips({
        origin: typeof origin === "string" && origin !== "" ? origin : undefined,
        destination: typeof destination === "string" && destination !== "" ? destination : undefined,
    });
    res.json({ success: true, data: trips });
};

export const createTripController = async (req: Request, res: Response) => {
    if (!req.user) throw createHttpError(401, "Unauthorized");
    const parsed = createTripSchema.safeParse(req.body);
    if (!parsed.success) {
        throw createHttpError(400, "بيانات غير صالحة", parsed.error.flatten());
    }

    const trip = await createTrip(parsed.data, req.user.role);
    res.status(201).json({ success: true, data: trip });
};

export const updateTripController = async (req: Request, res: Response) => {
    if (!req.user) throw createHttpError(401, "Unauthorized");
    const parsed = updateTripSchema.safeParse(req.body);
    if (!parsed.success) {
        throw createHttpError(400, "بيانات غير صالحة", parsed.error.flatten());
    }

    const trip = await updateTrip(req.params.id, parsed.data, req.user.role);
    res.json({ success: true, data: trip });
};
