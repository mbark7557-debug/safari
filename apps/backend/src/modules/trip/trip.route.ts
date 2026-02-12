import { Router } from "express";
import {
    createTripController,
    listTripsController,
    updateTripController,
} from "./trip.controller";
import { requireAuth } from "../../middleware/authMiddleware";

const router = Router();

router.get("/", listTripsController);
router.post("/", requireAuth, createTripController);
router.patch("/:id", requireAuth, updateTripController);

export const tripRouter = router;
