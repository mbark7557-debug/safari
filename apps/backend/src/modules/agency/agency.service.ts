import { Prisma, TripStatus, UserRole } from "@prisma/client";
import bcrypt from "bcrypt";
import prisma from "../../lib/prisma";
import { createHttpError } from "../../utils/httpError";
import { creditWallet } from "../wallet/wallet.service";
import { createBookingForUser } from "../booking/booking.service";

const SALT_ROUNDS = 10;

export const getAgencyContext = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { agencyId: true, role: true },
  });
  if (!user || !user.agencyId) {
    throw createHttpError(400, "المستخدم غير مرتبط بأي وكالة");
  }
  return user;
};

export const getAgencyEmployees = (agencyId: string) => {
  return prisma.user.findMany({
    where: { agencyId, role: UserRole.EMPLOYEE },
    select: {
      id: true,
      fullName: true,
      username: true,
      email: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
};

export const addAgencyEmployee = async (
  agencyId: string,
  data: { fullName: string; username: string; password: string },
) => {
  // التحقق من وجود اسم المستخدم
  const existingUser = await prisma.user.findUnique({
    where: { username: data.username },
  });
  if (existingUser) {
    throw createHttpError(400, "اسم المستخدم موجود مسبقاً، الرجاء اختيار اسم آخر");
  }

  const hashedPassword = await bcrypt.hash(data.password, SALT_ROUNDS);
  return prisma.user.create({
    data: {
      fullName: data.fullName,
      username: data.username,
      email: `${data.username}@agency.com`,
      hashedPassword,
      role: UserRole.EMPLOYEE,
      agencyId,
    },
    select: {
      id: true,
      fullName: true,
      username: true,
      email: true,
      createdAt: true,
    },
  });
};

export const removeAgencyEmployee = async (agencyId: string, employeeId: string) => {
  const employee = await prisma.user.findUnique({ where: { id: employeeId } });
  if (!employee || employee.agencyId !== agencyId || employee.role !== UserRole.EMPLOYEE) {
    throw createHttpError(404, "الموظف غير موجود");
  }
  await prisma.user.delete({ where: { id: employeeId } });
};

export const getAgencyBuses = (agencyId: string) => {
  return prisma.bus.findMany({
    where: { agencyId },
    orderBy: { createdAt: "desc" },
  });
};

export const addAgencyBus = (agencyId: string, data: { plate: string; model: string; capacity: number; layout: string }) => {
  return prisma.bus.create({
    data: {
      agencyId,
      plate: data.plate,
      model: data.model,
      capacity: data.capacity,
      layout: data.layout,
    },
  });
};

export const deleteAgencyBus = async (agencyId: string, busId: string) => {
  const bus = await prisma.bus.findUnique({ where: { id: busId } });
  if (!bus || bus.agencyId !== agencyId) {
    throw createHttpError(404, "البص غير موجود");
  }
  const hasFutureTrips = await prisma.trip.findFirst({
    where: { busId, departureTime: { gt: new Date() } },
  });
  if (hasFutureTrips) {
    throw createHttpError(400, "لا يمكن حذف البص المرتبط برحلات قادمة");
  }
  await prisma.bus.delete({ where: { id: busId } });
};

export const getAgencyTrips = (agencyId: string) => {
  return prisma.trip.findMany({
    where: { bus: { agencyId } },
    include: { bus: true },
    orderBy: { departureTime: "desc" },
  });
};

const ensureTripOwnership = async (tripId: string, agencyId: string) => {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: { bus: true },
  });
  if (!trip) throw createHttpError(404, "الرحلة غير موجودة");
  if (trip.bus.agencyId !== agencyId) {
    throw createHttpError(403, "لا تملك صلاحية على هذه الرحلة");
  }
  return trip;
};

export const createAgencyTrip = async (
  agencyId: string,
  data: {
    busId: string;
    origin: string;
    destination: string;
    departureTime: Date;
    arrivalTime: Date;
    price: number;
    recurrence?: { frequency: 'daily' | 'weekly', count: number };
  },
) => {
  const bus = await prisma.bus.findUnique({ where: { id: data.busId } });
  if (!bus || bus.agencyId !== agencyId) {
    throw createHttpError(400, "البص غير مرتبط بوكالتك");
  }

  if (data.departureTime <= new Date()) {
    throw createHttpError(400, "تاريخ الرحلة يجب أن يكون في المستقبل");
  }

  const { recurrence, ...tripData } = data;

  if (recurrence) {
    const tripsToCreate = [];
    const { frequency, count } = recurrence;

    for (let i = 0; i < count; i++) {
      const departure = new Date(tripData.departureTime);
      const arrival = new Date(tripData.arrivalTime);

      if (frequency === 'daily') {
        departure.setDate(departure.getDate() + i);
        arrival.setDate(arrival.getDate() + i);
      } else if (frequency === 'weekly') {
        departure.setDate(departure.getDate() + (i * 7));
        arrival.setDate(arrival.getDate() + (i * 7));
      }

      // Check conflict for each trip
      const conflict = await prisma.trip.findFirst({
        where: {
          busId: tripData.busId,
          departureTime: { lt: arrival },
          arrivalTime: { gt: departure },
          status: { not: 'CANCELLED' } // Ignore cancelled trips
        },
      });

      if (conflict) {
        throw createHttpError(400, `البص مشغول في تاريخ ${departure.toLocaleDateString()}`);
      }

      tripsToCreate.push({
        ...tripData,
        departureTime: departure,
        arrivalTime: arrival
      });
    }

    return prisma.$transaction(
      tripsToCreate.map(t => prisma.trip.create({ data: t }))
    );
  }

  const conflict = await prisma.trip.findFirst({
    where: {
      busId: data.busId,
      departureTime: { lt: data.arrivalTime },
      arrivalTime: { gt: data.departureTime },
      status: { not: 'CANCELLED' }
    },
  });
  if (conflict) {
    throw createHttpError(400, "البص مشغول في هذه الفترة");
  }

  return prisma.trip.create({ data: tripData });
};

export const updateAgencyTrip = async (
  agencyId: string,
  tripId: string,
  update: Partial<{
    busId: string;
    origin: string;
    destination: string;
    departureTime: Date;
    arrivalTime: Date;
    price: number;
    status: TripStatus;
  }>,
) => {
  const trip = await ensureTripOwnership(tripId, agencyId);
  if (update.busId && update.busId !== trip.busId) {
    const bus = await prisma.bus.findUnique({ where: { id: update.busId } });
    if (!bus || bus.agencyId !== agencyId) {
      throw createHttpError(400, "البص الجديد غير مرتبط بوكالتك");
    }
  }
  return prisma.trip.update({
    where: { id: tripId },
    data: update,
    include: { bus: true },
  });
};

export const cancelAgencyTrip = async (agencyId: string, tripId: string) => {
  const trip = await ensureTripOwnership(tripId, agencyId);
  return prisma.$transaction(async (tx) => {
    const reservations = await tx.reservation.findMany({
      where: { tripId, status: "confirmed" },
    });
    for (const booking of reservations) {
      if (booking.paymentMethod === "WALLET" && booking.userId) {
        await creditWallet(
          booking.userId,
          booking.totalAmount,
          `استرداد بسبب إلغاء رحلة ${trip.origin}-${trip.destination}`,
          tx as any,
        );
      }
      await tx.reservation.update({
        where: { id: booking.id },
        data: { status: "cancelled" },
      });
    }
    await tx.trip.update({
      where: { id: tripId },
      data: { status: TripStatus.CANCELLED },
    });
  });
};

export const getAgencyStats = async (agencyId: string) => {
  // =====================================================
  // 🚀 نظام التقارير المتقدم - تقارير مدير الوكالة
  // =====================================================

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // 1. جلب بيانات الوكالة مع العمولة
  const agency = await prisma.agency.findUnique({
    where: { id: agencyId },
    select: { id: true, name: true, commissionRate: true },
  });

  if (!agency) {
    throw createHttpError(404, "الوكالة غير موجودة");
  }

  // 2. جلب جميع الحجوزات المؤكدة مع التفاصيل
  const bookings = await prisma.reservation.findMany({
    where: {
      trip: { bus: { agencyId } },
      status: "confirmed",
    },
    include: {
      trip: {
        select: {
          id: true,
          origin: true,
          destination: true,
          price: true,
          departureTime: true,
          bus: { select: { capacity: true } },
        },
      },
      bookedBy: { select: { id: true, fullName: true } },
      seats: true,
    },
  });

  // 3. جلب الموظفين والرحلات
  const [employees, trips] = await Promise.all([
    prisma.user.findMany({
      where: { agencyId, role: UserRole.EMPLOYEE },
      select: { id: true, fullName: true },
    }),
    prisma.trip.findMany({
      where: { bus: { agencyId } },
      include: {
        bus: { select: { capacity: true } },
        reservations: {
          where: { status: "confirmed" },
          include: { seats: true },
        },
      },
    }),
  ]);

  // =====================================================
  // 💰 حساب الإيرادات والأرباح
  // =====================================================

  const totalSales = bookings.reduce((sum, b) => sum + b.totalAmount, 0);
  const platformFee = Math.round(totalSales * (agency.commissionRate / 100));
  const netProfit = totalSales - platformFee;

  // حجوزات اليوم
  const todayBookings = bookings.filter(
    (b) => new Date(b.reservationDate) >= today
  );
  const todaySales = todayBookings.reduce((sum, b) => sum + b.totalAmount, 0);
  const todayNetProfit = todaySales - Math.round(todaySales * (agency.commissionRate / 100));

  // =====================================================
  // 👥 أداء الموظفين
  // =====================================================

  const employeeStats = employees.map((emp) => {
    const empBookings = bookings.filter((b) => b.bookedById === emp.id);
    const empSales = empBookings.reduce((sum, b) => sum + b.totalAmount, 0);
    const empBookingsCount = empBookings.length;
    const empSeats = empBookings.reduce((sum, b) => sum + b.seats.length, 0);

    // مبيعات اليوم
    const empTodayBookings = empBookings.filter(
      (b) => new Date(b.reservationDate) >= today
    );
    const empTodaySales = empTodayBookings.reduce((sum, b) => sum + b.totalAmount, 0);

    return {
      id: emp.id,
      name: emp.fullName,
      totalSales: empSales,
      bookingsCount: empBookingsCount,
      seatsCount: empSeats,
      todaySales: empTodaySales,
      todayBookings: empTodayBookings.length,
      avgBookingValue: empBookingsCount > 0 ? Math.round(empSales / empBookingsCount) : 0,
    };
  }).sort((a, b) => b.totalSales - a.totalSales);

  // =====================================================
  // 🛣️ تحليل المسارات
  // =====================================================

  const routeStats: Record<string, { name: string; sales: number; bookings: number; seats: number }> = {};

  bookings.forEach((b) => {
    if (b.trip) {
      const routeKey = `${b.trip.origin} → ${b.trip.destination}`;
      if (!routeStats[routeKey]) {
        routeStats[routeKey] = { name: routeKey, sales: 0, bookings: 0, seats: 0 };
      }
      routeStats[routeKey].sales += b.totalAmount;
      routeStats[routeKey].bookings += 1;
      routeStats[routeKey].seats += b.seats.length;
    }
  });

  const topRoutes = Object.values(routeStats)
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 5);

  // =====================================================
  // 📈 اتجاه المبيعات (7 أيام)
  // =====================================================

  const dailySales: number[] = [];
  const dailyLabels: string[] = [];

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

    const daySales = dayBookings.reduce((sum, b) => sum + b.totalAmount, 0);
    dailySales.push(daySales);

    // تسمية اليوم بالعربية
    const dayNames = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    dailyLabels.push(dayNames[dayStart.getDay()]);
  }

  // =====================================================
  // 🚌 نسبة الإشغال
  // =====================================================

  let totalCapacity = 0;
  let totalBookedSeats = 0;

  trips.forEach((trip) => {
    if (trip.departureTime > new Date()) {
      totalCapacity += trip.bus?.capacity || 0;
      const bookedSeats = trip.reservations.reduce((sum, r) => sum + r.seats.length, 0);
      totalBookedSeats += bookedSeats;
    }
  });

  const occupancyRate = totalCapacity > 0 ? Math.round((totalBookedSeats / totalCapacity) * 100) : 0;

  // =====================================================
  // 📊 النتائج
  // =====================================================

  return {
    // معلومات الوكالة
    agencyName: agency.name,
    commissionRate: agency.commissionRate,

    // الإيرادات الرئيسية
    totalSales,
    platformFee,
    netProfit,

    // إحصائيات اليوم
    todaySales,
    todayNetProfit,
    todayBookings: todayBookings.length,
    todaySeats: todayBookings.reduce((sum, b) => sum + b.seats.length, 0),

    // إجماليات
    totalBookings: bookings.length,
    totalSeats: bookings.reduce((sum, b) => sum + b.seats.length, 0),
    totalTrips: trips.length,
    activeTrips: trips.filter((t) => t.departureTime > new Date() && t.status !== "CANCELLED").length,

    // نسبة الإشغال
    occupancyRate,

    // أداء الموظفين
    topEmployees: employeeStats.slice(0, 10),
    totalEmployees: employees.length,

    // تحليل المسارات
    topRoutes,

    // اتجاه المبيعات
    dailySales,
    dailyLabels,

    // نسبة النمو (مقارنة أول 3 أيام بآخر 3 أيام)
    recentGrowth: (() => {
      const firstHalf = dailySales.slice(0, 3).reduce((a, b) => a + b, 0) || 1;
      const secondHalf = dailySales.slice(-3).reduce((a, b) => a + b, 0);
      return Math.round(((secondHalf - firstHalf) / firstHalf) * 100);
    })(),

    // للتوافق مع الكود القديم
    revenue: dailySales,
    totalRevenue: totalSales,
  };
};

export const getTripManifest = async (agencyId: string, tripId: string) => {
  await ensureTripOwnership(tripId, agencyId);
  return prisma.reservation.findMany({
    where: { tripId, status: "confirmed" },
    include: {
      seats: true,
    },
  });
};

