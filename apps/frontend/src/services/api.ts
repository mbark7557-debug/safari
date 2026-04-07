import { Capacitor } from '@capacitor/core';
import { ApiResponse } from "../types/api";

// ===========================================================================
// 🎓 درس رقم 1: إعداد الاتصال بالسيرفر (Base URL)
// ===========================================================================
const getBaseUrl = () => {
  // ===========================================================================
  // 🎓 شرح المشكلة السابقة:
  // كان الكود يفحص VITE_API_URL أولاً، مما يعني أن localhost:4001 من .env
  // كان يُستخدم حتى على الموبايل! الآن نفحص isNativePlatform() أولاً.
  // ===========================================================================

  // 1. 📱 موبايل؟ نستخدم سيرفر الإنتاج دائماً (لا يستخدم .env)
  if (Capacitor.isNativePlatform()) {
    return "https://safark-backend.onrender.com/api";
  }

  // 2. 🌟 للويب: هل حدد المطور رابطاً يدوياً في ملف .env؟
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  // 3. 🌐 المتصفح (Web)
  const hostname = window.location.hostname;

  // 💻 Localhost
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return "http://localhost:4000/api";
  }

  // 🏠 شبكة منزلية
  if (hostname.startsWith('192.168.') || hostname.startsWith('10.')) {
    return `http://${hostname}:4000/api`;
  }

  // 🚀 الإنتاج
  return "https://safark-backend.onrender.com/api";
};

export const API_BASE_URL = getBaseUrl();

// ===========================================================================
// 🎓 درس رقم 2: إدارة مفتاح الدخول
// ===========================================================================
const ACCESS_TOKEN_KEY = "safark_access_token";
let accessToken = localStorage.getItem(ACCESS_TOKEN_KEY) || "";
let refreshPromise: Promise<string | null> | null = null;

const setAccessToken = (token: string | null) => {
  accessToken = token || "";
  if (token) {
    localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
  }
};

// ===========================================================================
// 🎓 درس رقم 3: معالجة الرد
// ===========================================================================
const parseResponse = async (response: Response) => {
  const contentType = response.headers.get("content-type");
  const data = contentType?.includes("application/json") ? await response.json() : null;

  if (!response.ok) {
    let message = response.statusText || "حدث خطأ غير متوقع";
    if (data) {
      if (typeof data.message === "string") {
        message = data.message;
      } else if (data.error) {
        message = data.error;
      } else if (data.details) {
        const fieldErrors = Object.values(data.details).flat() as string[];
        if (fieldErrors.length > 0) message = fieldErrors[0];
      }
    }
    const error = new Error(message);
    (error as any).status = response.status;
    (error as any).details = data?.details;
    throw error;
  }
  return data;
};

// ===========================================================================
// 🎓 درس رقم 4: تجديد المفتاح
// ===========================================================================
const performRefresh = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
    });
    const data = await parseResponse(response);
    const token = data?.data?.accessToken || null;
    setAccessToken(token);
    return token;
  } catch (error) {
    setAccessToken(null);
    return null;
  } finally {
    refreshPromise = null;
  }
};

export const refreshAccessToken = () => {
  if (!refreshPromise) refreshPromise = performRefresh();
  return refreshPromise;
};

export interface ApiFetchOptions extends RequestInit {
  skipAuth?: boolean;
}

export const apiFetch = async <T = unknown>(path: string, options: ApiFetchOptions = {}): Promise<T> => {
  const { skipAuth, headers, ...rest } = options;
  const requestHeaders = new Headers(headers || {});

  if (!skipAuth && accessToken) {
    requestHeaders.set("Authorization", `Bearer ${accessToken}`);
  }

  const request = new Request(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: requestHeaders,
    credentials: "include",
  });

  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 120000);
    const response = await fetch(request, { ...rest, signal: controller.signal });
    clearTimeout(id);
    return await parseResponse(response);
  } catch (error: any) {
    if (error.status === 401 && !skipAuth) {
      const newToken = await refreshAccessToken();
      if (!newToken) throw error;
      requestHeaders.set("Authorization", `Bearer ${newToken}`);
      const retryResponse = await fetch(
        new Request(`${API_BASE_URL}${path}`, {
          ...rest,
          headers: requestHeaders,
          credentials: "include",
        }),
      );
      return await parseResponse(retryResponse);
    }
    throw error;
  }
};

// ===========================================================================
// 📦 تجميع الوظائف (API Modules)
// ===========================================================================

export const authApi = {
  async login(payload: { username: string; password: string }) {
    const data = await apiFetch<ApiResponse<{ accessToken: string; user: any }>>(`/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      skipAuth: true,
    });
    setAccessToken(data.data.accessToken);
    return data.data;
  },
  async register(payload: { username: string; password: string; email: string; fullName: string; phone?: string; }) {
    return apiFetch<ApiResponse<{ user: any }>>(`/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      skipAuth: true,
    });
  },
  async logout() {
    await apiFetch(`/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    setAccessToken(null);
  },
  async me() {
    const data = await apiFetch<ApiResponse<any>>(`/auth/me`);
    return data.data;
  },
  async updateProfile(payload: { fullName?: string; email?: string; phone?: string; password?: string; bankAccountNumber?: string; }) {
    const data = await apiFetch<ApiResponse<any>>(`/auth/me`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return data.data;
  },
  async changePassword(payload: { currentPassword: string; newPassword: string }) {
    return apiFetch(`/auth/change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },
  async uploadProfilePicture(file: File) {
    const formData = new FormData();
    formData.append("image", file);

    // Direct fetch for FormData - don't use apiFetch wrapper
    // apiFetch may interfere with Content-Type boundary for multipart/form-data
    const response = await fetch(`${API_BASE_URL}/upload/profile`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        // DO NOT set Content-Type - browser will set it with boundary automatically
      },
      body: formData,
      credentials: "include",
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Upload failed' }));
      throw new Error(error.message || 'Failed to upload profile picture');
    }

    const data = await response.json();
    return data.data;
  },
};

// Alias for backward compatibility - Profile.tsx uses userApi
export const userApi = authApi;

export const tripApi = {
  async list(params?: { origin?: string; destination?: string }) {
    const query = new URLSearchParams();
    if (params?.origin) query.set("origin", params.origin);
    if (params?.destination) query.set("destination", params.destination);
    const suffix = query.toString() ? `?${query.toString()}` : "";
    const data = await apiFetch<ApiResponse<any[]>>(`/trips${suffix}`);
    return data.data.map(t => ({
      ...t,
      trip_id: t.id,
      bus_id: t.busId,
      departure_time: t.departureTime,
      arrival_time: t.arrivalTime,
      agency: t.bus?.agency ? {
        ...t.bus.agency,
        agency_id: t.bus.agency.id,
        phone_number: t.bus.agency.phone
      } : undefined,
      bus: t.bus ? {
        ...t.bus,
        bus_id: t.bus.id,
        agency_id: t.bus.agencyId,
        plate_number: t.bus.plate
      } : undefined
    }));
  },
};

export const bookingApi = {
  async listMine() {
    const data = await apiFetch<ApiResponse<any[]>>(`/bookings/me`);
    return data.data;
  },
  async create(payload: { tripId: string; seats: number[]; paymentMethod?: "WALLET" | "CASH"; passengerName?: string }) {
    const data = await apiFetch<{ data: any }>(`/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return data.data;
  },
  async cancel(reservationId: string) {
    return apiFetch(`/bookings/${reservationId}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
  },
  cash(payload: { tripId: string; seats: number[]; passengerName: string }) {
    return apiFetch(`/bookings/cash`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },
  async takenSeats(tripId: string) {
    const data = await apiFetch<{ data: number[] }>(`/bookings/trip/${tripId}/seats`);
    return data.data;
  },
  async lockSeat(tripId: string, seatNumber: number) {
    return apiFetch(`/bookings/lock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tripId, seatNumber }),
    });
  },
  async unlockSeat(tripId: string, seatNumber: number) {
    return apiFetch(`/bookings/unlock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tripId, seatNumber }),
    });
  },
  async getLockedSeats(tripId: string) {
    const data = await apiFetch<{ data: { seatNumber: number; userId: string }[] }>(`/bookings/trip/${tripId}/locks`);
    return data.data;
  },
};



export const agencyApi = {
  async stats() {
    const data = await apiFetch<{ data: any }>(`/agency/stats`);
    return data.data;
  },
  async employees() {
    const data = await apiFetch<{ data: any[] }>(`/agency/employees`);
    return data.data;
  },
  addEmployee(payload: { fullName: string; username: string; password: string; bankAccountNumber?: string; }) {
    return apiFetch(`/agency/employees`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },
  removeEmployee(id: string) {
    return apiFetch(`/agency/employees/${id}`, { method: "DELETE" });
  },
  async buses() {
    const data = await apiFetch<{ data: any[] }>(`/agency/buses`);
    return data.data;
  },
  addBus(payload: { plate: string; model: string; capacity: number; layout: string }) {
    return apiFetch(`/agency/buses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },
  deleteBus(id: string) {
    return apiFetch(`/agency/buses/${id}`, { method: "DELETE" });
  },
  async trips() {
    const data = await apiFetch<{ data: any[] }>(`/agency/trips`);
    return data.data;
  },
  addTrip(payload: any) {
    return apiFetch(`/agency/trips`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },
  updateTrip(id: string, payload: any) {
    return apiFetch(`/agency/trips/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },
  cancelTrip(id: string) {
    return apiFetch(`/agency/trips/${id}/cancel`, { method: "POST" });
  },
  async manifest(tripId: string) {
    const data = await apiFetch<{ data: any[] }>(`/agency/trips/${tripId}/manifest`);
    return data.data;
  },
};

export const adminApi = {
  async stats() {
    const data = await apiFetch<{ data: any }>(`/admin/stats`);
    return data.data;
  },
  async agencies() {
    const data = await apiFetch<{ data: any[] }>(`/admin/agencies`);
    return data.data;
  },
  addAgency(payload: any) {
    return apiFetch(`/admin/agencies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },
  deleteAgency(id: string) {
    return apiFetch(`/admin/agencies/${id}`, { method: "DELETE" });
  },
  updateAgency(id: string, data: { commissionRate?: number }) {
    return apiFetch(`/admin/agencies/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },
  async toggleAgencyStatus(id: string) {
    const data = await apiFetch<{ data: any }>(`/admin/agencies/${id}/toggle-status`, {
      method: "PATCH",
    });
    return data.data;
  },
};

export const notificationApi = {
  async list() {
    const data = await apiFetch<{ data: any[] }>(`/notifications`);
    return data.data.map(n => ({
      ...n,
      date: n.createdAt
    }));
  },
  async markRead() {
    return apiFetch(`/notifications/read`, { method: "POST" });
  },
  markAllRead: () => apiFetch('/notifications/read-all', { method: "PUT" }),
  async unreadCount() {
    const data = await apiFetch<{ data: { count: number } }>(`/notifications/unread-count`);
    return data.data.count;
  },
  async send(title: string, message: string) {
    return apiFetch(`/notifications/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, message }),
    });
  },
  // 📱 تسجيل Device Token لاستقبال الإشعارات
  async registerDevice(token: string) {
    console.log('📱 Registering device token:', token.substring(0, 30) + '...');
    return apiFetch('/notifications/register-device', {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fcmToken: token, platform: Capacitor.getPlatform() }),
    });
  },
};

export const systemApi = {
  async getMaintenanceStatus() {
    const data = await apiFetch<{ data: { active: boolean; message: string; allowBrowsing: boolean } }>(`/system/maintenance-status`, { skipAuth: true });
    return data.data;
  },
  async getSettings() {
    const data = await apiFetch<{ data: any }>(`/system/settings`);
    return data.data;
  },
  async updateSettings(payload: any) {
    return apiFetch(`/system/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },
};

export const paymentApi = {
  async uploadReceipt(reservationId: string, file: File) {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("reservationId", reservationId);

    const token = tokenStore.get();
    const response = await fetch(`${API_BASE_URL}/payments/upload`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
      body: formData,
      credentials: "include",
    });

    if (!response.ok) {
        let msg = 'فشل الرفع';
        try {
            const errBody = await response.json();
            msg = errBody.message || errBody.error || msg;
        } catch(e) {}
        throw new Error(msg);
    }
    const data = await response.json();
    return data.data;
  },
  async getPending() {
    const data = await apiFetch<{ data: any[] }>(`/payments/pending`);
    return data.data;
  },
  async approveReceipt(id: string) {
    const data = await apiFetch<{ data: any }>(`/payments/${id}/approve`, { method: "POST" });
    return data.data;
  },
  async rejectReceipt(id: string, note?: string) {
    const data = await apiFetch<{ data: any }>(`/payments/${id}/reject`, { 
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note })
    });
    return data.data;
  }
};

export const tokenStore = {
  set: setAccessToken,
  clear: () => setAccessToken(null),
  get: () => accessToken,
};
