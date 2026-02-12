import {
    Agency,
    Bus,
    Trip,
    User,
    UserRole,
    Reservation,
    Notification,
    SystemStats,
    Transaction,
    BusLayout
} from "../types";
import { hashPassword } from "./security";
import { adminApi, agencyApi, bookingApi, tripApi, authApi, walletApi, notificationApi } from "./api";
import { ApiResponse } from "../types/api";

// Helper to convert backend role to frontend role
const mapRoleFromApi = (role: string): UserRole => {
    const roleMap: Record<string, UserRole> = {
        'PASSENGER': 'passenger',
        'AGENCY_MANAGER': 'agency_manager',
        'EMPLOYEE': 'employee',
        'ADMIN': 'admin',
    };
    return roleMap[role] || (role?.toLowerCase() as UserRole) || 'passenger';
};

const mapTripStatusFromApi = (status: string): 'scheduled' | 'delayed' | 'departed' | 'cancelled' => {
    const statusMap: Record<string, 'scheduled' | 'delayed' | 'departed' | 'cancelled'> = {
        'SCHEDULED': 'scheduled',
        'DELAYED': 'delayed',
        'DEPARTED': 'departed',
        'CANCELLED': 'cancelled',
    };
    return statusMap[status] || (status?.toLowerCase() as any) || 'scheduled';
};

const mapTripFromApi = (trip: any): Trip => ({
    trip_id: trip.id,
    bus_id: trip.busId,
    origin: trip.origin,
    destination: trip.destination,
    departure_time: trip.departureTime,
    arrival_time: trip.arrivalTime,
    price: trip.price,
    status: mapTripStatusFromApi(trip.status),
    bus: trip.bus ? {
        bus_id: trip.bus.id,
        agency_id: trip.bus.agencyId,
        plate_number: trip.bus.plateNumber,
        model: trip.bus.model,
        capacity: trip.bus.capacity,
        layout: trip.bus.layout as BusLayout,
        status: trip.bus.status
    } : undefined,
    agency: trip.bus?.agency ? {
        agency_id: trip.bus.agency.id,
        name: trip.bus.agency.name,
        address: trip.bus.agency.location,
        phone_number: trip.bus.agency.phone,
        contact_person: trip.bus.agency.managerName
    } : undefined
});

export const StorageService = {
    // Initialize (No-op for API based)
    init: () => {
        console.log('StorageService initialized with API backend');
    },

    // --- ONBOARDING ---
    hasSeenOnboarding: (): boolean => {
        return localStorage.getItem('safark_onboarding') === 'true';
    },

    setSeenOnboarding: (): void => {
        localStorage.setItem('safark_onboarding', 'true');
    },

    // --- AUTHENTICATION ---
    getUser: async (userId: string): Promise<User | undefined> => {
        try {
            const response = await authApi.me();
            return {
                user_id: response.id,
                username: response.username,
                full_name: response.fullName,
                email: response.email,
                phone: response.phone,
                role: mapRoleFromApi(response.role),
                agency_id: response.agencyId,
                wallet_balance: response.walletBalance || 0,
                password: ''
            };
        } catch (e) {
            return undefined;
        }
    },

    findUserByPhone: async (phone: string): Promise<User | undefined> => {
        // TODO: Implement API endpoint for finding user by phone
        // For now, we can't really find a user by phone without an admin endpoint
        console.warn("findUserByPhone not implemented in API");
        return undefined;
    },

    resetUserPassword: async (userId: string, newPassword: string): Promise<void> => {
        // TODO: Implement API endpoint for password reset
        console.warn("resetUserPassword not implemented in API");
    },

    login: async (username: string, password: string): Promise<User> => {
        try {
            const response = await authApi.login({ username, password });
            return {
                user_id: response.user.id,
                username: response.user.username,
                full_name: response.user.fullName,
                email: response.user.email,
                phone: response.user.phone,
                role: mapRoleFromApi(response.user.role),
                agency_id: response.user.agencyId,
                wallet_balance: response.user.walletBalance || 0,
                password: ''
            };
        } catch (error: any) {
            throw new Error("اسم المستخدم أو كلمة المرور غير صحيحة");
        }
    },

    registerPassenger: async (userData: Partial<User>): Promise<User> => {
        const response = await authApi.register({
            username: userData.username!,
            password: userData.password!,
            email: userData.email || `${userData.username}@safark.com`,
            fullName: userData.full_name!,
            phone: userData.phone
        });

        return {
            user_id: response.data.user.id,
            username: response.data.user.username,
            full_name: response.data.user.fullName,
            email: response.data.user.email,
            phone: response.data.user.phone,
            role: mapRoleFromApi(response.data.user.role),
            agency_id: response.data.user.agencyId,
            wallet_balance: response.data.user.walletBalance || 0,
            password: ''
        };
    },

    updateUser: async (user: User): Promise<User> => {
        const response = await authApi.updateProfile({
            fullName: user.full_name,
            email: user.email,
            phone: user.phone,
            // Password is not passed here usually, handled separately or if user.password is set
            password: user.password || undefined
        });

        return {
            user_id: response.id,
            username: response.username,
            full_name: response.fullName,
            email: response.email,
            phone: response.phone,
            role: mapRoleFromApi(response.role),
            agency_id: response.agencyId,
            wallet_balance: response.walletBalance || 0,
            password: ''
        };
    },

    changePassword: async (userId: string, oldPassword: string, newPassword: string): Promise<void> => {
        // TODO: Backend should verify oldPassword. For now we just update to new password.
        await authApi.updateProfile({ password: newPassword });
    },

    // --- EMPLOYEES ---
    getAgencyEmployees: async (agencyId?: string): Promise<User[]> => {
        const employees = await agencyApi.employees();
        return employees.map((e: any) => ({
            user_id: e.id,
            username: e.username,
            full_name: e.fullName,
            phone: e.phone,
            email: e.email,
            role: mapRoleFromApi(e.role),
            agency_id: e.agencyId,
            wallet_balance: 0,
            password: ''
        }));
    },

    addEmployee: async (employee: User): Promise<void> => {
        await agencyApi.addEmployee({
            fullName: employee.full_name,
            username: employee.username,
            password: employee.password || '123456'
        });
    },

    removeEmployee: async (employeeId: string): Promise<void> => {
        await agencyApi.removeEmployee(employeeId);
    },

    // --- AGENCIES ---
    getAgencies: async (): Promise<Agency[]> => {
        const agencies = await adminApi.agencies();
        return agencies.map((a: any) => ({
            agency_id: a.id,
            name: a.name,
            address: a.location,
            phone_number: a.phone,
            contact_person: a.managerName,
            commissionRate: a.commissionRate
        }));
    },

    addAgency: async (agency: Agency, manager: User): Promise<void> => {
        await adminApi.addAgency({
            name: agency.name,
            location: agency.address,
            phone: agency.phone_number,
            managerName: agency.contact_person,
            managerUsername: manager.username,
            managerPassword: manager.password
        });
    },

    deleteAgency: async (agencyId: string): Promise<void> => {
        await adminApi.deleteAgency(agencyId);
    },

    // --- BUSES ---
    getAgencyBuses: async (agencyId: string): Promise<Bus[]> => {
        const buses = await agencyApi.buses();
        return buses.map((b: any) => ({
            bus_id: b.id,
            agency_id: b.agencyId,
            plate_number: b.plate, // Backend returns 'plate', not 'plateNumber'
            model: b.model,
            capacity: b.capacity,
            layout: b.layout as BusLayout,
            status: b.status
        }));
    },

    addBus: async (bus: Bus): Promise<void> => {
        await agencyApi.addBus({
            plate: bus.plate_number,
            model: bus.model,
            capacity: bus.capacity,
            layout: bus.layout
        });
    },

    deleteBus: async (busId: string): Promise<void> => {
        await agencyApi.deleteBus(busId);
    },

    // --- TRIPS ---
    getAgencyTrips: async (agencyId?: string): Promise<Trip[]> => {
        const trips = await agencyApi.trips();
        const buses = await agencyApi.buses();

        return trips.map((t: any) => {
            const bus = buses.find((b: any) => b.id === t.busId);
            return {
                trip_id: t.id,
                bus_id: t.busId,
                origin: t.origin,
                destination: t.destination,
                departure_time: t.departureTime,
                arrival_time: t.arrivalTime,
                price: t.price,
                status: mapTripStatusFromApi(t.status),
                bus: bus ? {
                    bus_id: bus.id,
                    agency_id: bus.agencyId,
                    plate_number: bus.plateNumber,
                    model: bus.model,
                    capacity: bus.capacity,
                    layout: bus.layout as BusLayout,
                    status: bus.status
                } : undefined,
                agency: bus?.agency ? {
                    agency_id: bus.agency.id,
                    name: bus.agency.name,
                    address: bus.agency.location,
                    phone_number: bus.agency.phone,
                    contact_person: bus.agency.managerName
                } : undefined
            };
        });
    },

    getTrips: async (): Promise<Trip[]> => {
        // For now, return all trips via search
        return StorageService.searchTrips({});
    },

    searchTrips: async (params: { origin?: string; destination?: string; date?: string }): Promise<Trip[]> => {
        const trips = await tripApi.list(params);
        return trips.map(mapTripFromApi);
    },

    addTrip: async (trip: Partial<Trip>, recurrence?: { frequency: 'daily' | 'weekly', count: number }): Promise<Trip> => {
        try {
            const payload = {
                busId: trip.bus_id,
                origin: trip.origin,
                destination: trip.destination,
                departureTime: new Date(trip.departure_time!).toISOString(),
                arrivalTime: new Date(trip.arrival_time!).toISOString(),
                price: Number(trip.price),
                recurrence
            };
            const response = await agencyApi.addTrip(payload);
            return mapTripFromApi((response as any).data);
        } catch (error) {
            console.error('Failed to add trip:', error);
            throw error;
        }
    },

    updateTrip: async (tripId: string, updates: Partial<Trip>): Promise<void> => {
        await agencyApi.updateTrip(tripId, {
            busId: updates.bus_id,
            origin: updates.origin,
            destination: updates.destination,
            departureTime: updates.departure_time,
            arrivalTime: updates.arrival_time,
            price: updates.price
        });
    },

    cancelTrip: async (tripId: string): Promise<void> => {
        await agencyApi.cancelTrip(tripId);
    },

    // --- BOOKINGS ---
    getUserBookings: async (userId: string): Promise<Reservation[]> => {
        const bookings = await bookingApi.listMine();
        return bookings.map((b: any) => ({
            reservation_id: b.id,
            trip_id: b.tripId,
            user_id: b.userId,
            passenger_name: b.passengerName,
            seats: b.seats,
            total_amount: b.totalAmount,
            payment_method: b.paymentMethod,
            status: b.status,
            reservation_date: b.createdAt,
            booked_by: b.bookedBy,
            tripDetails: b.trip ? mapTripFromApi(b.trip) : undefined
        }));
    },

    getBookingsForTrip: async (tripId: string): Promise<Reservation[]> => {
        const seats = await bookingApi.takenSeats(tripId);
        // Return minimal booking info for seat selection
        return seats.map((seatNum: number) => ({
            reservation_id: `seat-${seatNum}`,
            trip_id: tripId,
            user_id: '',
            passenger_name: '',
            seats: [seatNum],
            total_amount: 0,
            payment_method: 'wallet',
            status: 'confirmed',
            reservation_date: new Date().toISOString()
        }));
    },

    createBooking: async (booking: Reservation): Promise<void> => {
        await bookingApi.create({
            tripId: booking.trip_id,
            seats: booking.seats,
            paymentMethod: booking.payment_method === 'cash' ? 'CASH' : 'WALLET',
            passengerName: booking.passenger_name
        });
    },

    // 💵 حجز نقدي للموظفين - يسجل bookedById تلقائياً
    createCashBooking: async (tripId: string, seats: number[], passengerName: string): Promise<any> => {
        return await bookingApi.cash({
            tripId,
            seats,
            passengerName
        });
    },

    cancelBooking: async (reservationId: string): Promise<void> => {
        await bookingApi.cancel(reservationId);
    },

    getManifest: async (tripId: string): Promise<Reservation[]> => {
        const manifest = await agencyApi.manifest(tripId);
        return manifest.map((b: any) => ({
            reservation_id: b.id,
            trip_id: b.tripId,
            user_id: b.userId,
            passenger_name: b.passengerName,
            seats: b.seats,
            total_amount: b.totalAmount,
            payment_method: b.paymentMethod,
            status: b.status,
            reservation_date: b.createdAt,
            booked_by: b.bookedBy
        }));
    },

    // --- STATS & WALLET ---
    getAgencyStats: async (agencyId?: string): Promise<any> => {
        // Fallback to API if available, but for now we implement local logic for the demo requirements if API fails or returns mock
        try {
            // Try API first
            const apiStats = await agencyApi.stats();
            if (apiStats) return apiStats;
        } catch (e) {
            console.log("API stats failed, calculating locally...");
        }

        // Local Calculation Logic (Fallback/Demo)
        const trips = await StorageService.getAgencyTrips(agencyId);
        const bookings = await StorageService.getUserBookings('all'); // This needs to fetch ALL bookings for agency, assuming we have a way or just filtering my bookings for demo

        // For this demo, we might not have access to ALL bookings via `getUserBookings`. 
        // We will approximate using `getManifest` for each trip if possible, or just use what we have.
        // Since `getManifest` is per trip, let's iterate.

        let totalRevenue = 0;
        let totalBookedSeats = 0;
        let totalCapacity = 0;
        const revenuePerRoute: Record<string, number> = {};

        for (const trip of trips) {
            const manifest = await StorageService.getManifest(trip.trip_id);
            const tripRevenue = manifest.reduce((sum, b) => sum + b.total_amount, 0);
            const bookedSeats = manifest.reduce((sum, b) => sum + b.seats.length, 0);

            totalRevenue += tripRevenue;
            totalBookedSeats += bookedSeats;
            totalCapacity += trip.bus?.capacity || 0;

            const route = `${trip.origin} - ${trip.destination}`;
            revenuePerRoute[route] = (revenuePerRoute[route] || 0) + tripRevenue;
        }

        const occupancyRate = totalCapacity > 0 ? Math.round((totalBookedSeats / totalCapacity) * 100) : 0;

        return {
            totalRevenue,
            activeTrips: trips.filter(t => t.status === 'scheduled' || t.status === 'delayed').length,
            occupancyRate,
            revenuePerRoute: Object.entries(revenuePerRoute).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
            totalBookings: totalBookedSeats
        };
    },

    // --- SYSTEM SETTINGS ---
    getSystemSettings: async (): Promise<{ maintenanceMode: boolean; commissionRate: number; allowBrowsing: boolean }> => {
        const settings = localStorage.getItem('safark_system_settings');
        return settings ? JSON.parse(settings) : { maintenanceMode: false, commissionRate: 5, allowBrowsing: true };
    },

    saveSystemSettings: async (settings: { maintenanceMode: boolean; commissionRate: number; allowBrowsing: boolean }): Promise<void> => {
        localStorage.setItem('safark_system_settings', JSON.stringify(settings));
    },

    getSystemStats: async (): Promise<SystemStats> => {
        return await adminApi.stats();
    },

    updateWallet: async (userId: string, amount: number, description: string): Promise<void> => {
        await walletApi.topUp(amount, description);
    },

    getTransactions: async (userId: string): Promise<Transaction[]> => {
        const summary = await walletApi.summary();
        return summary.transactions.map((t: any) => ({
            id: t.id,
            user_id: userId,
            amount: t.amount,
            type: t.amount > 0 ? 'credit' : 'debit',
            description: t.description,
            date: t.createdAt
        }));
    },

    // --- NOTIFICATIONS ---
    // --- NOTIFICATIONS ---
    getNotifications: async (userId: string): Promise<Notification[]> => {
        // Get API notifications
        let apiNotifications: Notification[] = [];
        try {
            const response = await notificationApi.list();
            apiNotifications = response.map((n: any) => ({
                id: n.id,
                user_id: userId,
                title: n.title,
                message: n.message,
                date: n.createdAt,
                read: n.read,
                type: 'system'
            }));
        } catch (e) {
            // Ignore API errors for notifications
        }

        // Get Local Notifications (Demo)
        const localNotifs = JSON.parse(localStorage.getItem('safark_notifications') || '[]');

        return [...localNotifs, ...apiNotifications].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    },

    markNotificationsRead: async (userId: string): Promise<void> => {
        try {
            await notificationApi.markRead();
        } catch (e) { }

        // Mark local as read (clear for now or update status)
        const localNotifs = JSON.parse(localStorage.getItem('safark_notifications') || '[]');
        const updated = localNotifs.map((n: any) => ({ ...n, read: true }));
        localStorage.setItem('safark_notifications', JSON.stringify(updated));
    },

    addNotification: async (notification: Notification): Promise<void> => {
        if (notification.user_id === 'all') {
            try {
                await notificationApi.send(notification.title, notification.message);
            } catch (e) {
                console.error("Failed to send broadcast notification", e);
                // Fallback to local for demo if API fails
                const localNotifs = JSON.parse(localStorage.getItem('safark_notifications') || '[]');
                localNotifs.unshift({
                    ...notification,
                    id: 'notif-' + Date.now(),
                    date: new Date().toISOString(),
                    read: false
                });
                localStorage.setItem('safark_notifications', JSON.stringify(localNotifs));
            }
        } else {
            // Local fallback for specific user (since we don't have a specific user send endpoint yet, or we assume 'all' is the main use case for admin)
            const localNotifs = JSON.parse(localStorage.getItem('safark_notifications') || '[]');
            localNotifs.unshift({
                ...notification,
                id: 'notif-' + Date.now(),
                date: new Date().toISOString(),
                read: false
            });
            localStorage.setItem('safark_notifications', JSON.stringify(localNotifs));
        }
    },
};
