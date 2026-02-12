import { describe, it, expect, vi, beforeEach } from 'vitest';
import { listUserBookings } from './booking.service';
import prisma from '../../lib/prisma';

vi.mock('../../lib/prisma', () => ({
    default: {
        reservation: {
            findMany: vi.fn(),
        },
    },
}));

describe('BookingService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('listUserBookings', () => {
        it('should return a list of bookings for a user', async () => {
            const mockBookings = [
                { id: '1', userId: 'user1', tripId: 'trip1' },
                { id: '2', userId: 'user1', tripId: 'trip2' },
            ];

            (prisma.reservation.findMany as any).mockResolvedValue(mockBookings);

            const result = await listUserBookings('user1');

            expect(prisma.reservation.findMany).toHaveBeenCalledWith({
                where: { userId: 'user1' },
                include: expect.any(Object),
                orderBy: { reservationDate: 'desc' },
            });
            expect(result).toEqual(mockBookings);
        });
    });
});
