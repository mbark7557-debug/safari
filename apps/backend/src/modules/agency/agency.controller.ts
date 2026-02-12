import type { Request, Response } from "express";
import { createHttpError } from "../../utils/httpError";
import { createTripSchema } from "../trip/trip.schema"; // Add import
import {
  getAgencyContext,
  getAgencyEmployees,
  addAgencyEmployee,
  removeAgencyEmployee,
  getAgencyBuses,
  addAgencyBus,
  deleteAgencyBus,
  getAgencyTrips,
  createAgencyTrip,
  updateAgencyTrip,
  cancelAgencyTrip,
  getAgencyStats,
  getTripManifest,
} from "./agency.service";

export const listEmployeesController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const context = await getAgencyContext(req.user.id);
  const employees = await getAgencyEmployees(context.agencyId!);
  res.json({ success: true, data: employees });
};

export const addEmployeeController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  if (req.user.role !== "AGENCY_MANAGER") {
    throw createHttpError(403, "فقط مدير الوكالة يمكنه إضافة موظفين");
  }
  const context = await getAgencyContext(req.user.id);
  const { fullName, username, password } = req.body;
  if (!fullName || !username || !password) {
    throw createHttpError(400, "الرجاء إدخال جميع البيانات");
  }
  const employee = await addAgencyEmployee(context.agencyId!, { fullName, username, password });
  res.status(201).json({ success: true, data: employee });
};

export const removeEmployeeController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  if (req.user.role !== "AGENCY_MANAGER") {
    throw createHttpError(403, "فقط المدير يمكنه حذف موظف");
  }
  const context = await getAgencyContext(req.user.id);
  await removeAgencyEmployee(context.agencyId!, req.params.id);
  res.json({ success: true });
};

export const listBusesController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const context = await getAgencyContext(req.user.id);
  const buses = await getAgencyBuses(context.agencyId!);
  res.json({ success: true, data: buses });
};

export const addBusController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const context = await getAgencyContext(req.user.id);
  const bus = await addAgencyBus(context.agencyId!, req.body);
  res.status(201).json({ success: true, data: bus });
};

export const deleteBusController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const context = await getAgencyContext(req.user.id);
  await deleteAgencyBus(context.agencyId!, req.params.id);
  res.json({ success: true });
};

export const listAgencyTripsController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const context = await getAgencyContext(req.user.id);
  const trips = await getAgencyTrips(context.agencyId!);
  res.json({ success: true, data: trips });
};

export const addAgencyTripController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");

  // Validate and parse the request body
  const parsed = createTripSchema.safeParse(req.body);
  if (!parsed.success) {
    throw createHttpError(400, "بيانات غير صالحة", parsed.error.flatten());
  }

  const context = await getAgencyContext(req.user.id);
  const trip = await createAgencyTrip(context.agencyId!, parsed.data);
  res.status(201).json({ success: true, data: trip });
};

export const updateAgencyTripController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const context = await getAgencyContext(req.user.id);
  const trip = await updateAgencyTrip(context.agencyId!, req.params.id, req.body);
  res.json({ success: true, data: trip });
};

export const cancelAgencyTripController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const context = await getAgencyContext(req.user.id);
  await cancelAgencyTrip(context.agencyId!, req.params.id);
  res.json({ success: true });
};

export const agencyStatsController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const context = await getAgencyContext(req.user.id);
  const stats = await getAgencyStats(context.agencyId!);
  res.json({ success: true, data: stats });
};

export const manifestController = async (req: Request, res: Response) => {
  if (!req.user) throw createHttpError(401, "Unauthorized");
  const context = await getAgencyContext(req.user.id);
  const manifest = await getTripManifest(context.agencyId!, req.params.tripId);
  res.json({ success: true, data: manifest });
};

