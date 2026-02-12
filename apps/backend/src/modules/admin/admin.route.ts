import { Router } from "express";
import { requireAuth, requireRoles } from "../../middleware/authMiddleware";
import {
  createAgencyController,
  deleteAgencyController,
  listAgenciesController,
  systemStatsController,
  updateAgencyController,
  toggleAgencyStatusController,
} from "./admin.controller";

const router = Router();

router.use(requireAuth, requireRoles("ADMIN"));

router.get("/stats", systemStatsController);
router.get("/agencies", listAgenciesController);
router.post("/agencies", createAgencyController);
router.patch("/agencies/:id", updateAgencyController);
router.patch("/agencies/:id/toggle-status", toggleAgencyStatusController);
router.delete("/agencies/:id", deleteAgencyController);

export const adminRouter = router;
