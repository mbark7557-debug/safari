
import React from 'react';

// Navigation
export enum Tab {
  HOME = 'HOME',
  TRIPS = 'TRIPS',
  CHAT = 'CHAT',
  PROFILE = 'PROFILE',
  DASHBOARD = 'DASHBOARD'
}

export type UserRole = 'admin' | 'agency_manager' | 'employee' | 'passenger';

export interface User {
  user_id: string;
  username: string;
  email: string;
  role: UserRole;
  agency_id?: string;
  agency?: Agency;
  full_name: string;
  wallet_balance?: number;
  phone?: string;
  bankAccountNumber?: string;
  password?: string;
  created_at?: string;
  profile_picture?: string; // Base64 string of the image
}

export interface Agency {
  agency_id: string;
  name: string;
  contact_person: string;
  phone_number: string;
  status?: 'active' | 'suspended';
  commissionRate?: number;
  bankAccountNumber?: string;
}

export type BusLayout = 'standard' | 'vip';

export interface Bus {
  bus_id: string;
  agency_id: string;
  plate_number: string;
  model: string;
  capacity: number;
  layout: BusLayout;
  status: 'active' | 'maintenance';
}

export interface Trip {
  trip_id: string;
  bus_id: string;
  origin: string;
  destination: string;
  departure_time: string;
  arrival_time: string;
  price: number;
  status: 'scheduled' | 'delayed' | 'departed' | 'cancelled';
  bus?: Bus;
  agency?: Agency;
}

export interface Reservation {
  reservation_id: string;
  user_id: string;
  passenger_name: string;
  trip_id: string;
  reservation_date: string;
  total_amount: number;
  status: 'confirmed' | 'cancelled' | 'pending';
  seats: number[];
  payment_method: 'cash' | 'electronic' | 'wallet';
  tripDetails?: Trip;
  booked_by?: string; // 'self' or 'employee_id'
}

export interface Transaction {
  id: string;
  user_id: string;
  amount: number;
  type: 'credit' | 'debit';
  description: string;
  date: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  isError?: boolean;
}

export interface StatCardProps {
  title: string;
  value: string;
  trend?: string;
  icon: React.ReactNode;
  color: string;
  bg?: string;
}

// Toast Notification Types
export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

export interface ToastContextType {
  showToast: (message: string, type: ToastType) => void;
}

// System Notifications
export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
  type: 'system' | 'booking' | 'promo';
}

export interface FilterOptions {
  sort: 'price_asc' | 'time_asc' | 'time_desc';
  agency?: string;
  busType?: BusLayout | '';
}

export interface AgencyBreakdown {
  agencyId: string;
  agencyName: string;
  status: string;
  commissionRate: number;
  totalSales: number;
  platformRevenue: number;
  agencyNetRevenue: number;
  bookingsCount: number;
  seatsCount: number;
  todaySales: number;
  todayBookings: number;
}

export interface SystemStats {
  // الإحصائيات الرئيسية
  totalPlatformRevenue: number;
  totalSales: number;
  totalAgencies: number;
  activeAgencies: number;
  totalUsers: number;
  activeTrips: number;
  totalBuses: number;
  totalBookings: number;

  // إحصائيات اليوم
  todayTotalSales: number;
  todayTotalBookings: number;
  todayPlatformRevenue: number;

  // تفصيل الوكالات
  agencyBreakdown: AgencyBreakdown[];
  topAgencies: AgencyBreakdown[];

  // الاتجاهات
  dailyRevenue: number[];
  growthRate: number;

  // للتوافق مع الكود القديم
  totalRevenue: number;
}

export interface AgencyStats {
  agencyName: string;
  commissionRate: number;
  totalSales: number;
  platformFee: number;
  netProfit: number;
  todaySales: number;
  todayNetProfit: number;
  todayBookings: number;
  todaySeats: number;
  totalBookings: number;
  totalSeats: number;
  totalTrips: number;
  activeTrips: number;
  occupancyRate: number;
  topEmployees: {
    id: string;
    name: string;
    totalSales: number;
    bookingsCount: number;
    seatsCount: number;
    todaySales: number;
    todayBookings: number;
    avgBookingValue: number;
  }[];
  totalEmployees: number;
  topRoutes: {
    name: string;
    sales: number;
    bookings: number;
    seats: number;
  }[];
  dailySales: number[];
  dailyLabels: string[];
  recentGrowth: number;
  revenue: number[];
  totalRevenue: number;
}

