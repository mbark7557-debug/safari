import bcrypt from "bcrypt";
import prisma from "../../lib/prisma";
import { createHttpError } from "../../utils/httpError";
import { UserRole } from "@prisma/client";

const SALT_ROUNDS = 10;

export const getSystemStats = async () => {
  // =====================================================
  // 🚀 نظام التقارير المتقدم - أرباح المنصة الحقيقية
  // =====================================================

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

  // 1. جلب جميع الوكالات مع العمولات
  const agencies = await prisma.agency.findMany({
    select: {
      id: true,
      name: true,
      status: true,
      commissionRate: true,
    },
  });

  // 2. جلب جميع الحجوزات المؤكدة مع تفاصيل كاملة
  const bookings = await prisma.reservation.findMany({
    where: { status: "confirmed" },
    include: {
      trip: {
        include: {
          bus: {
            include: { agency: true },
          },
        },
      },
      seats: true,
    },
  });

  // 3. جلب عدد المستخدمين والرحلات النشطة
  const [totalUsers, activeTrips, totalBuses] = await Promise.all([
    prisma.user.count({ where: { role: UserRole.PASSENGER } }),
    prisma.trip.count({ where: { departureTime: { gt: new Date() }, status: "SCHEDULED" } }),
    prisma.bus.count(),
  ]);

  // 4. حساب أرباح كل وكالة بالتفصيل
  const agencyBreakdown = agencies.map((agency) => {
    const agencyBookings = bookings.filter(
      (b) => b.trip?.bus?.agencyId === agency.id
    );

    const totalSales = agencyBookings.reduce((sum, b) => sum + b.totalAmount, 0);
    const platformRevenue = Math.round(totalSales * (agency.commissionRate / 100));
    const agencyNetRevenue = totalSales - platformRevenue;
    const bookingsCount = agencyBookings.length;
    const seatsCount = agencyBookings.reduce((sum, b) => sum + b.seats.length, 0);

    // حجوزات اليوم
    const todayBookings = agencyBookings.filter(
      (b) => new Date(b.reservationDate) >= today
    );
    const todaySales = todayBookings.reduce((sum, b) => sum + b.totalAmount, 0);

    return {
      agencyId: agency.id,
      agencyName: agency.name,
      status: agency.status,
      commissionRate: agency.commissionRate,
      totalSales,
      platformRevenue,
      agencyNetRevenue,
      bookingsCount,
      seatsCount,
      todaySales,
      todayBookings: todayBookings.length,
    };
  });

  // 5. ترتيب الوكالات حسب المبيعات
  const sortedAgencies = agencyBreakdown
    .filter((a) => a.totalSales > 0)
    .sort((a, b) => b.totalSales - a.totalSales);

  // 6. حساب الإجماليات
  const totalPlatformRevenue = agencyBreakdown.reduce((sum, a) => sum + a.platformRevenue, 0);
  const totalSales = agencyBreakdown.reduce((sum, a) => sum + a.totalSales, 0);
  const totalBookings = agencyBreakdown.reduce((sum, a) => sum + a.bookingsCount, 0);
  const todayTotalSales = agencyBreakdown.reduce((sum, a) => sum + a.todaySales, 0);
  const todayTotalBookings = agencyBreakdown.reduce((sum, a) => sum + a.todayBookings, 0);

  // 7. حساب اتجاه الإيرادات (7 أيام)
  const dailyRevenue: number[] = [];
  for (let i = 6; i >= 0; i--) {
    const dayStart = new Date(today);
    dayStart.setDate(dayStart.getDate() - i);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setHours(23, 59, 59, 999);

    const dayBookings = bookings.filter((b) => {
      const date = new Date(b.reservationDate);
      return date >= dayStart && date <= dayEnd;
    });

    const dayTotal = dayBookings.reduce((sum, b) => {
      const agency = agencies.find((a) => a.id === b.trip?.bus?.agencyId);
      const commission = agency ? agency.commissionRate : 10;
      return sum + Math.round(b.totalAmount * (commission / 100));
    }, 0);

    dailyRevenue.push(dayTotal);
  }

  // 8. حساب نسبة النمو
  const thisWeekRevenue = dailyRevenue.slice(-7).reduce((a, b) => a + b, 0);
  const prevWeekRevenue = dailyRevenue.slice(0, 7).reduce((a, b) => a + b, 0) || 1;
  const growthRate = Math.round(((thisWeekRevenue - prevWeekRevenue) / prevWeekRevenue) * 100);

  return {
    // الإحصائيات الرئيسية
    totalPlatformRevenue,
    totalSales,
    totalAgencies: agencies.length,
    activeAgencies: agencies.filter((a) => a.status === "active").length,
    totalUsers,
    activeTrips,
    totalBuses,
    totalBookings,

    // إحصائيات اليوم
    todayTotalSales,
    todayTotalBookings,
    todayPlatformRevenue: Math.round(todayTotalSales * 0.1), // متوسط تقريبي

    // تفصيل الوكالات
    agencyBreakdown: sortedAgencies,
    topAgencies: sortedAgencies.slice(0, 5),

    // الاتجاهات
    dailyRevenue,
    growthRate,

    // للتوافق مع الكود القديم
    totalRevenue: totalPlatformRevenue,
  };
};

export const listAgencies = () => prisma.agency.findMany({ orderBy: { createdAt: "desc" } });

export const createAgencyWithManager = async (data: {
  name: string;
  contact?: string;
  phone?: string;
  address?: string;
  managerName: string;
  managerUsername: string;
  managerPassword: string;
}) => {
  // التحقق من وجود اسم المستخدم
  const existingUser = await prisma.user.findUnique({
    where: { username: data.managerUsername },
  });
  if (existingUser) {
    throw createHttpError(400, "اسم المستخدم موجود مسبقاً، الرجاء اختيار اسم آخر");
  }

  // التحقق من وجود اسم الوكالة
  const existingAgency = await prisma.agency.findUnique({
    where: { name: data.name },
  });
  if (existingAgency) {
    throw createHttpError(400, "اسم الوكالة موجود مسبقاً");
  }

  const hashedPassword = await bcrypt.hash(data.managerPassword, SALT_ROUNDS);

  return prisma.$transaction(async (tx) => {
    const agency = await tx.agency.create({
      data: {
        name: data.name,
        contact: data.contact,
        phone: data.phone,
        address: data.address,
      },
    });

    await tx.user.create({
      data: {
        fullName: data.managerName,
        username: data.managerUsername,
        email: `${data.managerUsername}@safark.com`,
        hashedPassword,
        role: UserRole.AGENCY_MANAGER,
        agencyId: agency.id,
      },
    });

    return agency;
  });
};

export const deleteAgencyCascade = async (agencyId: string) => {
  const agency = await prisma.agency.findUnique({ where: { id: agencyId } });
  if (!agency) throw createHttpError(404, "الوكالة غير موجودة");

  await prisma.$transaction(async (tx) => {
    const buses = await tx.bus.findMany({ where: { agencyId }, select: { id: true } });
    const busIds = buses.map((b) => b.id);
    const trips = await tx.trip.findMany({ where: { busId: { in: busIds } }, select: { id: true } });
    const tripIds = trips.map((t) => t.id);

    await tx.reservationSeat.deleteMany({ where: { reservation: { tripId: { in: tripIds } } } });
    await tx.reservation.deleteMany({ where: { tripId: { in: tripIds } } });
    await tx.trip.deleteMany({ where: { id: { in: tripIds } } });
    await tx.bus.deleteMany({ where: { id: { in: busIds } } });
    await tx.user.deleteMany({ where: { agencyId } });
    await tx.agency.delete({ where: { id: agencyId } });
  });
};

export const updateAgency = async (agencyId: string, data: { commissionRate?: number }) => {
  const agency = await prisma.agency.findUnique({ where: { id: agencyId } });
  if (!agency) throw createHttpError(404, "الوكالة غير موجودة");

  return prisma.agency.update({
    where: { id: agencyId },
    data: {
      commissionRate: data.commissionRate,
    },
  });
};

export const toggleAgencyStatus = async (agencyId: string) => {
  const agency = await prisma.agency.findUnique({ where: { id: agencyId } });
  if (!agency) throw createHttpError(404, "الوكالة غير موجودة");

  const newStatus = agency.status === "active" ? "suspended" : "active";
  return prisma.agency.update({
    where: { id: agencyId },
    data: { status: newStatus },
  });
};
