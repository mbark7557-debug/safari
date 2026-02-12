import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();
const PASSWORD = "123456"; // للمستخدمين العاديين
const ADMIN_PASSWORD = "Akakamara$45Safari"; // لمدير النظام Safari

async function main() {
    console.log("🌱 Seeding database for Egypt & Sudan...");

    // Clean up existing data first
    await prisma.$transaction([
        prisma.notification.deleteMany(),
        prisma.transaction.deleteMany(),
        prisma.reservationSeat.deleteMany(),
        prisma.reservation.deleteMany(),
        prisma.trip.deleteMany(),
        prisma.bus.deleteMany(),
        prisma.refreshToken.deleteMany(),
        prisma.user.deleteMany(),
        prisma.agency.deleteMany(),
    ]);

    const hashedPassword = await bcrypt.hash(PASSWORD, 10);
    const hashedAdminPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);

    // 1. Create Agencies
    const agencies = await Promise.all([
        prisma.agency.create({
            data: {
                name: "السهم الذهبي (مصر)",
                contact: "محمود المصري",
                phone: "+201012345678",
                address: "رمسيس، القاهرة",
            },
        }),
        prisma.agency.create({
            data: {
                name: "سفريات النيلين (السودان)",
                contact: "عثمان السوداني",
                phone: "+249912345678",
                address: "السوق الشعبي، الخرطوم",
            },
        }),
    ]);

    // 2. Create Buses
    const buses = await Promise.all([
        // Bus for Egyptian Agency
        prisma.bus.create({
            data: {
                agencyId: agencies[0].id,
                plate: "م ص ر 123",
                model: "Mercedes MCV 600",
                capacity: 50,
                layout: "vip",
            },
        }),
        // Bus for Sudanese Agency
        prisma.bus.create({
            data: {
                agencyId: agencies[1].id,
                plate: "خ 5678",
                model: "Yutong 2024",
                capacity: 45,
                layout: "standard",
            },
        }),
    ]);

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfter = new Date();
    dayAfter.setDate(tomorrow.getDate() + 1);

    // 3. Create Trips (Egypt <-> Sudan)
    await prisma.trip.createMany({
        data: [
            // International Trip: Cairo -> Khartoum
            {
                busId: buses[0].id,
                origin: "القاهرة",
                destination: "الخرطوم",
                departureTime: new Date(tomorrow.setHours(7, 0, 0, 0)),
                arrivalTime: new Date(dayAfter.setHours(7, 0, 0, 0)), // 24 hours trip
                price: 3500, // EGP approx
            },
            // International Trip: Khartoum -> Cairo
            {
                busId: buses[1].id,
                origin: "الخرطوم",
                destination: "القاهرة",
                departureTime: new Date(tomorrow.setHours(8, 0, 0, 0)),
                arrivalTime: new Date(dayAfter.setHours(8, 0, 0, 0)),
                price: 150000, // SDG approx
            },
            // Local Trip: Khartoum -> Madani (As requested)
            {
                busId: buses[1].id,
                origin: "الخرطوم",
                destination: "مدني",
                departureTime: new Date(tomorrow.setHours(10, 0, 0, 0)),
                arrivalTime: new Date(tomorrow.setHours(13, 0, 0, 0)),
                price: 25000, // SDG
            },
        ],
    });

    // 4. Create Users
    await prisma.user.createMany({
        data: [
            {
                username: "Safari",
                email: "admin@safari-system.com",
                fullName: "مدير النظام - Safari",
                hashedPassword: hashedAdminPassword,
                role: UserRole.ADMIN,
            },
            {
                username: "manager",
                email: "manager@agency.com",
                fullName: "مدير الوكالة",
                hashedPassword,
                role: UserRole.AGENCY_MANAGER,
                agencyId: agencies[0].id,
            },
            {
                username: "staff",
                email: "staff@agency.com",
                fullName: "موظف الكاونتر",
                hashedPassword,
                role: UserRole.EMPLOYEE,
                agencyId: agencies[0].id,
            },
            {
                username: "ahmed",
                email: "passenger@example.com",
                fullName: "أحمد مسافر",
                hashedPassword,
                role: UserRole.PASSENGER,
                phone: "+201123456789",
                walletBalance: 10000,
            },
        ],
    });

    console.log("✅ Seed completed successfully! (Egypt/Sudan Data)");
}

main()
    .catch((error) => {
        console.error("Seed failed", error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
