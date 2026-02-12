import type { Request, Response } from "express";
import { getSystemStats, listAgencies, createAgencyWithManager, deleteAgencyCascade, updateAgency, toggleAgencyStatus } from "./admin.service";
import { createHttpError } from "../../utils/httpError";

export const systemStatsController = async (_req: Request, res: Response) => {
  const stats = await getSystemStats();
  res.json({ success: true, data: stats });
};

export const listAgenciesController = async (_req: Request, res: Response) => {
  const agencies = await listAgencies();
  res.json({ success: true, data: agencies });
};

export const createAgencyController = async (req: Request, res: Response) => {
  const { name, managerUsername, managerPassword, managerName, contact, phone, address } = req.body;
  if (!name || !managerUsername || !managerPassword) {
    throw createHttpError(400, "اسم الوكالة وبيانات المدير مطلوبة");
  }
  const agency = await createAgencyWithManager({
    name,
    contact,
    phone,
    address,
    managerName: managerName || managerUsername,
    managerUsername,
    managerPassword,
  });
  res.status(201).json({ success: true, data: agency });
};

export const deleteAgencyController = async (req: Request, res: Response) => {
  await deleteAgencyCascade(req.params.id);
  res.json({ success: true });
};

export const updateAgencyController = async (req: Request, res: Response) => {
  const { commissionRate } = req.body;
  const agency = await updateAgency(req.params.id, { commissionRate });
  res.json({ success: true, data: agency });
};

export const toggleAgencyStatusController = async (req: Request, res: Response) => {
  const agency = await toggleAgencyStatus(req.params.id);
  res.json({ success: true, data: agency });
};
