import React, { useState, useEffect } from 'react';
import {
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  AlertTriangle,
  QrCode,
  ArrowRight,
  LogOut,
  LogIn,
  RefreshCw,
  Sparkles,
  Zap,
  Crown,
  ShieldCheck,
  User as UserIcon,
  Phone,
  BookmarkCheck,
  ChevronRight,
  ParkingCircle
} from 'lucide-react';
import { ParkingSlot, Booking } from '../types/index.ts';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { ParkingLotVisualizer } from '../components/ParkingLotVisualizer.tsx';

interface UserDashboardProps {
  onSelectSlot: (slot: ParkingSlot) => void;
  onOpenCheckinCheckout: (mode: 'checkin' | 'checkout', booking?: Booking) => void;
  onViewPass: (booking: Booking) => void;
  onNavigate?: (tab: string) => void;
  onOpenBookingModal?: (slot: ParkingSlot) => void;
}

export const UserDashboard: React.FC<UserDashboardProps> = ({
  onSelectSlot,
  onOpenCheckinCheckout,
  onViewPass,
  onNavigate,
  onOpenBookingModal
}) => {
  const { user, activeBooking, refreshUser, logout, isAuthenticated } = useAuth();
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({ total_bookings: 0, total_spent: 0, total_hours: 0 });

  const loadDashboardData = async () => {
    try {
      // Slots can be viewed publicly
      const slotsData = await api.getSlots();
      setSlots(slotsData || []);
    } catch (err) {
      console.error('Failed to load slots:', err);
    }

    // Only fetch /me when authenticated
    if (isAuthenticated) {
      try {
        const meData = await api.getMe();
        if (meData?.stats) {
          setStats({
            total_bookings: meData.stats.total_bookings || 0,
            total_spent: meData.stats.total_spent || 0,
            total_hours: Math.round((meData.stats.total_spent || 0) / 25) || (meData.stats.total_bookings * 2) || 0
          });
        }
      } catch (err) {
        // Token might be expired or not logged in
        console.warn('Could not load user stats:', err);
      }
    }

    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    loadDashboardData();
  }, [isAuthenticated]);

  const handleRefresh = () => {
    setRefreshing(true);
    refreshUser();
    loadDashboardData();
  };

  const totalSlots = slots.length;
  const availableSlots = slots.filter(s => s.status === 'available').length;
  const occupiedSlots = slots.filter(s => s.status === 'occupied').length;
  const reservedSlots = slots.filter(s => s.status === 'reserved').length;

  const vipSlots = slots.filter(s => s.parking_type === 'vip');
  const availableVipSlots = vipSlots.filter(s => s.status === 'available').length;
  const standardSlots = slots.filter(s => s.parking_type !== 'vip');
  const availableStandardSlots = standardSlots.filter(s => s.status === 'available').length;

  // Handle quick booking directly from category cards
  const handleQuickBook = (type: 'standard' | 'vip') => {
    const candidate = slots.find(s => (type === 'vip' ? s.parking_type === 'vip' : s.parking_type !== 'vip') && s.status === 'available');
    if (candidate) {
      if (onOpenBookingModal) {
        onOpenBookingModal(candidate);
      } else {
        onSelectSlot(candidate);
      }
    } else {
      alert(`No ${type.toUpperCase()} slots are currently available. Please inspect the lot visualizer below.`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & User Profile Bar */}
      <div className="bg-[#101828] text-white p-6 rounded-3xl border border-slate-800 shadow-xl relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#7957FF]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#7957FF] to-indigo-600 text-white flex items-center justify-center font-bold text-xl shadow-lg shadow-[#7957FF]/30 shrink-0">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-wider font-semibold text-[#7957FF] bg-[#7957FF]/15 px-2.5 py-0.5 rounded-full border border-[#7957FF]/30">
                  {user?.role === 'admin' ? 'System Administrator' : 'Verified Driver'}
                </span>
                <span className="text-xs text-slate-400">· Active Session</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1 tracking-tight">
                Welcome back, {user?.name || 'Driver'}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 mt-1.5 font-medium">
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {user?.phone || user?.mobile_number || 'Mobile not provided'}
                </span>
                <span>·</span>
                <span className="flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-[#7957FF]" />
                  Plate: <strong className="font-mono text-white">{user?.vehicle_number || 'KA-01-AB-1234'}</strong>
                </span>
                <span>·</span>
                <span className="capitalize text-slate-400">
                  Type: <span className="text-slate-200">{user?.vehicle_type?.replace('_', ' ') || 'Car'}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Quick Action Navigation */}
          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            {onNavigate && (
              <button
                onClick={() => onNavigate('user-profile')}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/10"
              >
                <UserIcon className="w-3.5 h-3.5 text-[#7957FF]" />
                Edit Profile
              </button>
            )}

            {onNavigate && (
              <button
                onClick={() => onNavigate('my-bookings')}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/10"
              >
                <BookmarkCheck className="w-3.5 h-3.5 text-emerald-400" />
                My Bookings
              </button>
            )}

            <button
              onClick={handleRefresh}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors border border-white/10"
              title="Refresh Slots"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-[#7957FF]' : ''}`} />
            </button>

            <button
              onClick={logout}
              className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-colors border border-rose-500/20"
              title="Log Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Active Booking Alert Banner (If user has ongoing parking session) */}
      {activeBooking && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-[#101828] via-[#1a233b] to-[#101828] text-white shadow-xl border border-indigo-500/30">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-mono font-extrabold text-2xl shrink-0 shadow-md ${activeBooking.parking_type === 'vip' ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950' : activeBooking.status === 'active' ? 'bg-emerald-500 text-white' : 'bg-[#7957FF] text-white'}`}>
                {activeBooking.slot_number}
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${activeBooking.status === 'active' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'}`}>
                    {activeBooking.status === 'active' ? '● Vehicle Parked (Active Session)' : '● Reservation Confirmed (Upcoming)'}
                  </span>
                  {activeBooking.parking_type === 'vip' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400/20 text-amber-300 border border-amber-400/40 flex items-center gap-1">
                      <Crown className="w-3 h-3 text-amber-400" /> VIP Bay
                    </span>
                  )}
                  <span className="text-xs font-mono text-slate-400">
                    ID: {activeBooking.id}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mt-1">
                  Bay {activeBooking.slot_number} · {activeBooking.area_name || 'Main Wing'}
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 mt-1 font-medium">
                  <span>Plate: <strong className="font-mono text-white">{activeBooking.vehicle_number}</strong></span>
                  <span>·</span>
                  <span>
                    {activeBooking.status === 'active'
                      ? `Checked in at ${new Date(activeBooking.actual_checkin_time || activeBooking.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                      : `Entry Window: ${new Date(activeBooking.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                  </span>
                  {activeBooking.valet_requested === 1 && (
                    <>
                      <span>·</span>
                      <span className="text-amber-300 font-semibold">Valet Parking Requested (+₹100)</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
              <button
                onClick={() => onViewPass(activeBooking)}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-2 transition-colors border border-white/10"
              >
                <QrCode className="w-4 h-4 text-[#7957FF]" />
                Show QR Entry Pass
              </button>

              {activeBooking.status === 'confirmed' ? (
                <button
                  onClick={() => onOpenCheckinCheckout('checkin', activeBooking)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  Check In Vehicle
                </button>
              ) : (
                <button
                  onClick={() => onOpenCheckinCheckout('checkout', activeBooking)}
                  className="px-5 py-2.5 rounded-xl bg-[#7957FF] hover:bg-[#6844f5] text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-[#7957FF]/30 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Check Out & Settle Fee
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Standard vs Premium VIP Parking Showcase Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card A: Standard Parking */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                <ParkingCircle className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {availableStandardSlots} Bays Available
              </span>
            </div>
            <h3 className="text-xl font-bold text-slate-900 tracking-tight">
              Standard Parking
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Affordable, convenient automated parking across Areas A, B and C. Suitable for everyday commuting.
            </p>
            <ul className="mt-4 space-y-2 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Automated barrier sensor entry & instant QR pass</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Dedicated EV charging and Two-Wheeler zones</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Flexible hourly rates starting at ₹10 – ₹20/hr</span>
              </li>
            </ul>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 block">Starting From</span>
              <span className="text-lg font-bold font-mono text-slate-900 tabular-nums">₹20<span className="text-xs font-normal text-slate-500">/hr</span></span>
            </div>
            <button
              onClick={() => handleQuickBook('standard')}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <span>Book Standard Bay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Card B: Premium VIP Parking (Luxury Gold & Navy Theme) */}
        <div className="bg-gradient-to-br from-[#101828] via-[#161f36] to-[#0b101c] text-white rounded-3xl border border-amber-500/30 p-6 shadow-xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center font-bold shadow-lg shadow-amber-500/20">
                <Crown className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40">
                ★ {availableVipSlots} VIP Bays Free
              </span>
            </div>
            <h3 className="text-xl font-bold text-amber-300 tracking-tight flex items-center gap-2">
              Premium VIP Parking
              <Sparkles className="w-4 h-4 text-amber-400" />
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              Executive-grade parking with prime entrance proximity, extra-wide bays, and optional valet concierge.
            </p>
            <ul className="mt-4 space-y-2 text-xs text-slate-200">
              <li className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Prime Ground Deck bays (VIP-101 to VIP-106)</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>24/7 Dedicated CCTV & guarded surveillance</span>
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Optional Valet Concierge service (+₹100 flat)</span>
              </li>
            </ul>
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-slate-700/60 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 block">Executive Tariff</span>
              <span className="text-lg font-bold font-mono text-amber-400 tabular-nums">₹50<span className="text-xs font-normal text-slate-300">/hr</span></span>
            </div>
            <button
              onClick={() => handleQuickBook('vip')}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-lg shadow-amber-500/20"
            >
              <span>Book VIP Parking</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 5 Modern Stat Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Card 1: Total Slots */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Total Bays</span>
            <Car className="w-4 h-4 text-[#7957FF]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
              {totalSlots}
            </span>
            <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
              {availableSlots} Free
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Standard & VIP Decks
          </p>
        </div>

        {/* Card 2: Occupied Slots */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Occupied Bays</span>
            <div className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
              {occupiedSlots}
            </span>
            <span className="text-[11px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded">
              {totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0}% Filled
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Active parked vehicles
          </p>
        </div>

        {/* Card 3: Reserved Bays */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Reserved Bays</span>
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
              {reservedSlots}
            </span>
            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
              Pending
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Drivers en route
          </p>
        </div>

        {/* Card 4: Parking Hours */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Total Hours</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
              {stats.total_hours}h
            </span>
            <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
              Logged
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Across {stats.total_bookings} reservations
          </p>
        </div>

        {/* Card 5: User Total Spent */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Total Spent</span>
            <CreditCard className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono text-[#7957FF] tabular-nums">
              ₹{stats.total_spent}
            </span>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
              Verified
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            Completed tax settlements
          </p>
        </div>
      </div>

      {/* Visual Parking Lot Bay Grid */}
      <ParkingLotVisualizer
        slots={slots}
        onSelectSlot={onSelectSlot}
        onRefresh={handleRefresh}
        loading={refreshing}
      />
    </div>
  );
};
