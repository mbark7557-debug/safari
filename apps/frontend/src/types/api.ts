export interface ApiResponse<T> {
    success: boolean;
    data: T;
    message?: string;
    details?: Record<string, string[]>;
}

export interface User {
    id: string;
    username: string;
    fullName: string;
    email: string;
    role: 'PASSENGER' | 'AGENCY_MANAGER' | 'EMPLOYEE' | 'ADMIN';
    agencyId?: string;
    agency?: Agency;
    walletBalance?: number;
}

export interface Agency {
    id: string;
    name: string;
    phone: string;
    location: string;
}

export interface Bus {
    id: string;
    plate: string;
    model: string;
    capacity: number;
    agencyId: string;
    agency?: Agency;
}

export interface Trip {
    id: string;
    origin: string;
    destination: string;
    departureTime: string;
    arrivalTime: string;
    price: number;
    busId: string;
    bus?: Bus;
}

export interface Reservation {
    id: string;
    tripId: string;
    userId: string;
    status: 'confirmed' | 'cancelled';
    seats: { seatNumber: number }[];
    trip?: Trip;
}
