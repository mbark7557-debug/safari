import { Router } from "express";
import { walletSummaryController, walletTopUpController } from "./wallet.controller";
import { requireAuth } from "../../middleware/authMiddleware";

const router = Router();

router.get("/", requireAuth, walletSummaryController);
router.post("/topup", requireAuth, walletTopUpController);

export const walletRouter = router;

