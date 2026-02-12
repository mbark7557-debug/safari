import { Router } from "express";
import {
  createBookingController,
  listMyBookingsController,
  cancelBookingController,
  tripSeatsController,
  cashBookingController,
  manifestController,
  lockSeatController,
  unlockSeatController,
  getLockedSeatsController,
  verifyBookingController,
} from "./booking.controller";
import { requireAuth } from "../../middleware/authMiddleware";

const router = Router();

router.get("/me", requireAuth, listMyBookingsController);
router.post("/", requireAuth, createBookingController);
router.post("/:id/cancel", requireAuth, cancelBookingController);
router.post("/cash", requireAuth, cashBookingController);
router.get("/trip/:tripId/seats", requireAuth, tripSeatsController);
router.get("/trip/:tripId/manifest", requireAuth, manifestController);
router.post("/lock", requireAuth, lockSeatController);
router.post("/unlock", requireAuth, unlockSeatController);
router.get("/trip/:tripId/locks", getLockedSeatsController);
router.get("/verify/:id", verifyBookingController);

export const bookingRouter = router;

