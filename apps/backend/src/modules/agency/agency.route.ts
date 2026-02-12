import { Router } from "express";
import { requireAuth } from "../../middleware/authMiddleware";
import {
  addAgencyTripController,
  addBusController,
  addEmployeeController,
  agencyStatsController,
  cancelAgencyTripController,
  deleteBusController,
  listAgencyTripsController,
  listBusesController,
  listEmployeesController,
  manifestController,
  removeEmployeeController,
  updateAgencyTripController,
} from "./agency.controller";

const router = Router();

router.use(requireAuth);

router.get("/employees", listEmployeesController);
router.post("/employees", addEmployeeController);
router.delete("/employees/:id", removeEmployeeController);

router.get("/buses", listBusesController);
router.post("/buses", addBusController);
router.delete("/buses/:id", deleteBusController);

router.get("/trips", listAgencyTripsController);
router.post("/trips", addAgencyTripController);
router.patch("/trips/:id", updateAgencyTripController);
router.post("/trips/:id/cancel", cancelAgencyTripController);

router.get("/stats", agencyStatsController);
router.get("/trips/:tripId/manifest", manifestController);

export const agencyRouter = router;

