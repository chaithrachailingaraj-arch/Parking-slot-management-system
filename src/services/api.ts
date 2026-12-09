import {
  User,
  ParkingSlot,
  ParkingArea,
  ParkingFloor,
  ParkingRate,
  Booking,
  Payment,
  NotificationItem,
  DashboardStats
} from '../types/index.ts';

const API_BASE = '/api';

function getHeaders(): HeadersInit {
  const token = localStorage.getItem('smart_parking_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...getHeaders(),
      ...(options.headers || {}),
    },
  });

  const contentType = res.headers.get('content-type') || '';

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    if (contentType.includes('application/json')) {
      try {
        const data = await res.json();
        if (data && data.error) {
          errMsg = data.error;
        }
      } catch {
        // ignore
      }
    } else {
      try {
        const text = await res.text();
        if (text && !text.includes('<!doctype')) {
          errMsg = text.slice(0, 150);
        }
      } catch {
        // ignore
      }
    }
    throw new Error(errMsg);
  }

  if (!contentType.includes('application/json')) {
    throw new Error(`Expected JSON response but received ${contentType || 'non-JSON'}`);
  }

  return res.json() as Promise<T>;
}

export const api = {
  // Auth & Profile
  register: (payload: any) => request<{ message: string; token: string; user: User }>('/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  login: (payload: any) => request<{ message: string; token: string; user: User }>('/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  adminLogin: (payload: { email: string; password: string }) => request<{ message: string; token: string; user: User }>('/admin/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  logout: () => request<{ message: string }>('/logout', { method: 'POST' }),
  getMe: () => request<{ user: User; stats: { total_bookings: number; total_spent: number }; activeBooking: Booking | null }>('/me'),
  updateProfile: (data: any) => request<{ message: string; user: User }>('/profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  changePassword: (data: any) => request<{ message: string }>('/profile/password', {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  forgotPassword: (email: string) => request<{ message: string; resetToken?: string; email?: string }>('/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  }),
  resetPassword: (data: any) => request<{ message: string }>('/reset-password', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  // Parking
  getSlots: (params?: { area?: string; floor?: string; vehicle_type?: string; status?: string; parking_type?: string }) => {
    const search = new URLSearchParams();
    if (params?.area) search.set('area', params.area);
    if (params?.floor) search.set('floor', params.floor);
    if (params?.vehicle_type) search.set('vehicle_type', params.vehicle_type);
    if (params?.status) search.set('status', params.status);
    if (params?.parking_type) search.set('parking_type', params.parking_type);
    return request<ParkingSlot[]>(`/parking/slots?${search.toString()}`);
  },
  getAvailableSlots: (params?: { vehicle_type?: string; area_id?: string; parking_type?: string }) => {
    const search = new URLSearchParams();
    if (params?.vehicle_type) search.set('vehicle_type', params.vehicle_type);
    if (params?.area_id) search.set('area_id', params.area_id);
    if (params?.parking_type) search.set('parking_type', params.parking_type);
    return request<ParkingSlot[]>(`/parking/available?${search.toString()}`);
  },
  getAreas: () => request<{ areas: ParkingArea[]; floors: ParkingFloor[] }>('/parking/areas'),
  getRates: () => request<ParkingRate[]>('/parking/rates'),
  createSlot: (data: any) => request<{ message: string; slotId: string }>('/parking/slots', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateSlot: (id: string, data: any) => request<{ message: string }>(`/parking/slots/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteSlot: (id: string) => request<{ message: string }>(`/parking/slots/${id}`, {
    method: 'DELETE',
  }),
  updateRates: (rates: { id?: string; vehicle_type: string; parking_type?: string; rate_per_hour: number }[]) =>
    request<{ message: string }>('/parking/rates', {
      method: 'PUT',
      body: JSON.stringify({ rates }),
    }),

  // Bookings & Calculations
  calculateFee: (data: { slot_id: string; start_time: string; expected_end_time: string; valet_requested?: boolean }) =>
    request<{
      slot_id: string;
      slot_number: string;
      parking_type: string;
      hourly_rate: number;
      duration_hours: number;
      base_parking_fee: number;
      valet_fee: number;
      total_amount: number;
      currency: string;
    }>('/bookings/calculate-fee', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  createBooking: (data: any) => request<{ message: string; booking: Booking; qrCodeDataUrl: string }>('/bookings', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  getBookings: (params?: { status?: string; parking_type?: string; search?: string; limit?: number }) => {
    const search = new URLSearchParams();
    if (params?.status) search.set('status', params.status);
    if (params?.parking_type) search.set('parking_type', params.parking_type);
    if (params?.search) search.set('search', params.search);
    if (params?.limit) search.set('limit', String(params.limit));
    return request<Booking[]>(`/bookings?${search.toString()}`);
  },
  getBookingById: (id: string) => request<{ booking: Booking; payment: Payment | null }>(`/bookings/${id}`),
  cancelBooking: (id: string) => request<{ message: string }>(`/bookings/${id}/cancel`, {
    method: 'PUT',
  }),
  checkinBooking: (id: string, vehicle_number?: string) => request<{ message: string; checkin_time: string; slot_number: string; vehicle_number: string }>(`/bookings/${id}/checkin`, {
    method: 'POST',
    body: JSON.stringify({ vehicle_number }),
  }),
  verifyQrCode: (booking_id: string, vehicle_number?: string) => request<{ message: string; booking: Booking }>('/bookings/verify-qr', {
    method: 'POST',
    body: JSON.stringify({ booking_id, vehicle_number }),
  }),
  checkoutBooking: (id: string) => request<{
    booking_id: string;
    parking_type?: string;
    slot_number: string;
    vehicle_number: string;
    checkin_time: string;
    checkout_time: string;
    duration_minutes: number;
    billed_hours: number;
    hourly_rate: number;
    base_amount: number;
    valet_fee: number;
    final_amount: number;
    ready_for_payment: boolean;
  }>(`/bookings/${id}/checkout`, {
    method: 'POST',
  }),

  // Payments
  processPayment: (data: { booking_id: string; amount: number; payment_method: string; simulate_failure?: boolean }) =>
    request<{ message: string; payment: Payment }>('/payments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getPayments: () => request<Payment[]>('/payments'),
  getPaymentReceipt: (id: string) => request<Payment>(`/payments/${id}`),

  // Notifications
  getNotifications: () => request<{ notifications: NotificationItem[]; unreadCount: number }>('/notifications'),
  markNotificationRead: (id: string) => request<{ message: string }>(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllNotificationsRead: () => request<{ message: string }>('/notifications/mark-all-read', { method: 'POST' }),

  // Admin
  getAdminDashboard: () => request<DashboardStats>('/admin/dashboard'),
  getAdminUsers: () => request<User[]>('/admin/users'),
  toggleUserStatus: (id: string) => request<{ message: string; is_active: number }>(`/admin/users/${id}/toggle-status`, {
    method: 'PUT',
  }),
  getAdminAnalytics: () => request<{
    dailyData: { date: string; bookings_count: number; revenue: number }[];
    vehicleDistribution: { vehicle_type: string; count: number }[];
    peakHours: { hour: string; count: number }[];
    topSlots: { slot_number: string; parking_type: string; area_name: string; booking_count: number; total_revenue: number }[];
    areaOccupancy: { area_name: string; area_code: string; total_slots: number; busy_slots: number; free_slots: number }[];
  }>('/admin/analytics'),
  simulateSensor: (slot_id: string, target_status?: string, vehicle_number?: string) =>
    request<{ message: string; slot_id: string; new_status: string }>('/admin/simulate-sensor', {
      method: 'POST',
      body: JSON.stringify({ slot_id, target_status, vehicle_number }),
    }),
  exportCsvUrl: (type: 'bookings' | 'payments') => `${API_BASE}/admin/export-csv?type=${type}`,
};
