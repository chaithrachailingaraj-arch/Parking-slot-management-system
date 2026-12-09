export type VehicleType = 'Car' | 'Bike' | 'SUV' | 'Luxury Car' | 'two_wheeler' | 'four_wheeler' | 'electric_vehicle' | string;
export type ParkingType = 'standard' | 'vip';
export type SlotStatus = 'available' | 'occupied' | 'reserved' | 'maintenance';
export type BookingStatus = 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled';
export type PaymentMethod = 'upi' | 'credit_card' | 'debit_card' | 'net_banking' | 'cash';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  mobile_number?: string;
  vehicle_number: string;
  vehicle_type: VehicleType;
  role: 'user' | 'admin';
  is_active: number;
  created_at?: string;
  booking_count?: number;
  total_spent?: number;
}

export interface ParkingArea {
  id: string;
  code: string;
  name: string;
  description: string;
  total_floors: number;
  total_slots?: number;
  available_slots?: number;
  occupied_slots?: number;
  reserved_slots?: number;
  maintenance_slots?: number;
  vip_slots?: number;
  standard_slots?: number;
}

export interface ParkingFloor {
  id: string;
  area_id: string;
  floor_number: number;
  floor_name: string;
}

export interface ParkingSlot {
  id: string;
  slot_number: string;
  area_id: string;
  floor_id: string;
  vehicle_type: VehicleType;
  parking_type: ParkingType;
  status: SlotStatus;
  hourly_rate: number;
  is_charging_slot: number;
  valet_available?: number;
  occupied_by_vehicle?: string | null;
  sensor_battery?: number;
  area_name?: string;
  area_code?: string;
  floor_name?: string;
  floor_number?: number;
  updated_at?: string;
}

export interface ParkingRate {
  id: string;
  vehicle_type: VehicleType;
  parking_type: ParkingType;
  rate_per_hour: number;
  updated_at?: string;
}

export interface Booking {
  id: string;
  user_id: string;
  slot_id: string;
  parking_type: ParkingType;
  vehicle_number: string;
  vehicle_type: VehicleType;
  start_time: string;
  expected_end_time: string;
  actual_checkin_time?: string | null;
  actual_checkout_time?: string | null;
  valet_requested?: number;
  amenity_fee?: number;
  estimated_amount: number;
  final_amount?: number | null;
  status: BookingStatus;
  qr_code_hash: string;
  qr_verified?: number;
  qr_verified_at?: string | null;
  created_at: string;
  slot_number?: string;
  hourly_rate?: number;
  slot_parking_type?: ParkingType;
  area_name?: string;
  area_code?: string;
  floor_name?: string;
  user_name?: string;
  user_email?: string;
  user_phone?: string;
}

export interface Payment {
  id: string;
  booking_id: string;
  user_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_status: 'paid' | 'pending' | 'failed' | 'refunded';
  transaction_ref: string;
  paid_at: string;
  parking_type?: ParkingType;
  valet_requested?: number;
  amenity_fee?: number;
  vehicle_number?: string;
  vehicle_type?: VehicleType;
  slot_number?: string;
  area_name?: string;
  user_name?: string;
  user_email?: string;
  start_time?: string;
  expected_end_time?: string;
  actual_checkin_time?: string;
  actual_checkout_time?: string;
  qr_code_hash?: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'booking' | 'checkin' | 'checkout' | 'cancellation' | 'payment' | 'system';
  is_read: number;
  created_at: string;
}

export interface DashboardStats {
  slotStats: {
    total_slots: number;
    available_slots: number;
    occupied_slots: number;
    reserved_slots: number;
    maintenance_slots: number;
    total_vip_slots?: number;
    total_standard_slots?: number;
    available_vip_slots?: number;
    available_standard_slots?: number;
  };
  userCount: number;
  totalBookings: number;
  activeBookings?: number;
  todayRevenue: number;
  monthlyRevenue: number;
  occupancyRate: number;
  recentBookings: Booking[];
  recentLogs: { id: string; slot_id: string; event_type: string; description: string; created_at: string }[];
}
