import React from 'react';
import {
  Car,
  ShieldCheck,
  CheckCircle2,
  Cpu,
  Database,
  Server,
  Layers,
  QrCode,
  CreditCard,
  Zap
} from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
          Smart Parking System Architecture & Operations
        </h1>
        <p className="text-xs text-slate-500 mt-2">
          Technical specifications, hardware simulation models, database relational schemas, and operations workflow.
        </p>
      </div>

      {/* System Flow Diagram */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Layers className="w-5 h-5 text-blue-600" />
          End-to-End System Workflow
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[11px] mb-2">1</span>
            <h3 className="font-bold text-slate-900 mb-1">Live Bay Discovery</h3>
            <p className="text-slate-600">
              Driver checks live visual map for open slots across Area A, Area B, or Area C.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[11px] mb-2">2</span>
            <h3 className="font-bold text-slate-900 mb-1">Reservation & QR Pass</h3>
            <p className="text-slate-600">
              Booking is recorded in SQLite. Slot shifts to Reserved (Yellow) and cryptographic QR pass is generated.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[11px] mb-2">3</span>
            <h3 className="font-bold text-slate-900 mb-1">Gate Check-In</h3>
            <p className="text-slate-600">
              Vehicle arrives at gate, scanner verifies booking ID. Bay status shifts to Occupied (Red). Timer starts.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[11px] mb-2">4</span>
            <h3 className="font-bold text-slate-900 mb-1">Exit & Settlement</h3>
            <p className="text-slate-600">
              Check-out calculates exact duration (rounded up to full hrs), payment processed, tax invoice issued, and bay returns to Available (Green).
            </p>
          </div>
        </div>
      </div>

      {/* Color Code Reference Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Official Bay Status Standards
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="flex items-center gap-2 font-bold text-emerald-800 mb-1">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <span>GREEN = Available</span>
            </div>
            <p className="text-emerald-700">
              Ready for immediate booking or drive-in parking. Sensor indicates bay is clear.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
            <div className="flex items-center gap-2 font-bold text-rose-800 mb-1">
              <span className="w-3 h-3 rounded-full bg-rose-500" />
              <span>RED = Occupied</span>
            </div>
            <p className="text-rose-700">
              Vehicle is actively parked in this spot. Hardware ultrasonic sensor beam broken.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
            <div className="flex items-center gap-2 font-bold text-amber-800 mb-1">
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              <span>YELLOW = Reserved</span>
            </div>
            <p className="text-amber-700">
              Reserved in advance by customer. Barrier holds bay until arrival.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-100 border border-slate-200">
            <div className="flex items-center gap-2 font-bold text-slate-800 mb-1">
              <span className="w-3 h-3 rounded-full bg-slate-500" />
              <span>GREY = Maintenance</span>
            </div>
            <p className="text-slate-600">
              Undergoing charger maintenance or asphalt striping. Temporarily locked from bookings.
            </p>
          </div>
        </div>
      </div>

      {/* Database Schema Reference */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2 text-blue-400">
          <Database className="w-5 h-5" />
          Relational Database Entities (SQLite)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs font-mono">
          <div className="p-3 rounded-xl bg-slate-800 border border-slate-700">
            <span className="text-blue-400 font-bold block">1. users</span>
            <span className="text-slate-400 text-[11px]">id, name, email, phone, password_hash, vehicle_number, role, is_active</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800 border border-slate-700">
            <span className="text-blue-400 font-bold block">2. parking_slots</span>
            <span className="text-slate-400 text-[11px]">id, slot_number, area_id, floor_id, vehicle_type, status, hourly_rate, is_charging_slot</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800 border border-slate-700">
            <span className="text-blue-400 font-bold block">3. bookings</span>
            <span className="text-slate-400 text-[11px]">id, user_id, slot_id, vehicle_number, start_time, expected_end_time, actual_checkin_time, status, qr_code_hash</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800 border border-slate-700">
            <span className="text-blue-400 font-bold block">4. payments</span>
            <span className="text-slate-400 text-[11px]">id, booking_id, user_id, amount, payment_method, transaction_ref, paid_at</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800 border border-slate-700">
            <span className="text-blue-400 font-bold block">5. parking_rates</span>
            <span className="text-slate-400 text-[11px]">id, vehicle_type, rate_per_hour, updated_at</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-800 border border-slate-700">
            <span className="text-blue-400 font-bold block">6. notifications</span>
            <span className="text-slate-400 text-[11px]">id, user_id, title, message, type, is_read, created_at</span>
          </div>
        </div>
      </div>
    </div>
  );
};
