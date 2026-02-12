import cron from "node-cron";
import prisma from "../lib/prisma";
import { logger } from "../utils/logger";

export const startSeatLockCleanupJob = () => {
    // Run every minute
    cron.schedule("* * * * *", async () => {
        try {
            const result = await prisma.seatLock.deleteMany({
                where: {
                    expiresAt: {
                        lt: new Date(),
                    },
                },
            });
            if (result.count > 0) {
                logger.info(`🧹 Cleaned up ${result.count} expired seat locks`);
            }
        } catch (error) {
            logger.error("Failed to cleanup seat locks", error);
        }
    });
};
