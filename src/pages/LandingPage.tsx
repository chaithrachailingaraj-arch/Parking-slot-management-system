import React, { useState, useEffect } from 'react';
import {
  Car,
  Zap,
  Bike,
  ShieldCheck,
  Clock,
  QrCode,
  CreditCard,
  ArrowRight,
  Sparkles,
  MapPin,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { ParkingSlot, ParkingRate } from '../types/index.ts';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';

interface LandingPageProps {
  onNavigate: (tab: string) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onSelectSlotToBook: (slot: ParkingSlot) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigate,
  onOpenAuth,
  onSelectSlotToBook,
}) => {
  const { isAuthenticated, switchRoleQuickly } = useAuth();
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [rates, setRates] = useState<ParkingRate[]>([]);
  const [loading, setLoading] = useState(true);

  // Quick slot search states
  const [searchArea, setSearchArea] = useState('all');
  const [searchType, setSearchType] = useState('four_wheeler');

  useEffect(() => {
    async function loadData() {
      try {
        const [slotsData, ratesData] = await Promise.all([
          api.getSlots(),
          api.getRates()
        ]);
        setSlots(slotsData);
        setRates(ratesData);
      } catch (err) {
        console.error('Failed to load landing data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const totalSlots = slots.length;
  const availableSlots = slots.filter(s => s.status === 'available').length;
  const occupiedSlots = slots.filter(s => s.status === 'occupied').length;
  const occupancyRate = totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0;

  // Filtered available slots for quick finder
  const quickAvailable = slots.filter(s =>
    s.status === 'available' &&
    (searchArea === 'all' || s.area_id === searchArea) &&
    (searchType === 'all' || s.vehicle_type === searchType)
  );

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 text-white rounded-3xl mx-4 sm:mx-6 lg:mx-8 mt-4 border border-slate-800 shadow-2xl">
        {/* Background Image Scrim */}
        <div className="absolute inset-0 z-0">
          <img
            src="/src/assets/images/smart_parking_hero_1796313530198.jpg"
            alt="Modern Smart Parking Facility"
            className="w-full h-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-6 py-16 sm:py-20 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-400/20 text-blue-400 text-xs font-semibold mb-6">
            <span className="w-2 h-2 rounded-full bg-blue-400"></span>
            Real-Time Automated Multi-Deck Smart Parking
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white max-w-3xl mx-auto leading-tight">
            Seamless Parking Reservation & Dynamic Bay Guidance
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Eliminate parking stress with real-time bay availability, QR entry passes, contactless check-in/checkout, and automated transparent tariffs.
          </p>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto mt-8 p-4 bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 text-left">
            <div>
              <span className="text-[11px] text-slate-400 block uppercase">Total Bays</span>
              <span className="text-2xl font-bold font-mono text-white tabular-nums">{totalSlots || 30}</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block uppercase">Available Now</span>
              <span className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">{availableSlots}</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block uppercase">Occupancy Rate</span>
              <span className="text-2xl font-bold font-mono text-blue-400 tabular-nums">{occupancyRate}%</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block uppercase">Hourly Starting</span>
              <span className="text-2xl font-bold font-mono text-amber-400 tabular-nums">₹10/hr</span>
            </div>
          </div>

          {/* Hero CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => onNavigate('availability')}
              className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-blue-500/25 transition-all"
            >
              <span>Explore Live Parking Grid</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {!isAuthenticated && (
              <button
                onClick={() => onOpenAuth('register')}
                className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-700 transition-colors"
              >
                Register Vehicle Pass
              </button>
            )}

            <button
              onClick={() => {
                switchRoleQuickly('admin');
                onNavigate('admin-dashboard');
              }}
              className="px-4 py-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-medium border border-slate-800 transition-colors"
            >
              Operator / Admin Mode ›
            </button>
          </div>
        </div>
      </section>

      {/* Quick Slot Finder Widget */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Instant Parking Bay Finder
              </h2>
              <p className="text-xs text-slate-500">
                Quickly locate an open spot for your vehicle type
              </p>
            </div>
            <button
              onClick={() => onNavigate('availability')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 self-start sm:self-auto"
            >
              Full Interactive Map <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Parking Zone
              </label>
              <select
                value={searchArea}
                onChange={(e) => setSearchArea(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
              >
                <option value="all">All Zones</option>
                <option value="area-a">Area A - North Wing Premium</option>
                <option value="area-b">Area B - EV Fast Charging Hub</option>
                <option value="area-c">Area C - Two-Wheeler Plaza</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Vehicle Category
              </label>
              <select
                value={searchType}
                onChange={(e) => setSearchType(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
              >
                <option value="all">All Categories</option>
                <option value="four_wheeler">Four-Wheelers (Car / SUV)</option>
                <option value="electric_vehicle">Electric Vehicles (EV Charging)</option>
                <option value="two_wheeler">Two-Wheelers (Bike / Scooter)</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={() => onNavigate('availability')}
                className="w-full py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors h-[38px] flex items-center justify-center gap-2"
              >
                <span>View {quickAvailable.length} Open Slots</span>
              </button>
            </div>
          </div>

          {/* Quick slot chips preview */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
            {quickAvailable.slice(0, 8).map((s) => (
              <button
                key={s.id}
                onClick={() => onSelectSlotToBook(s)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="font-mono">{s.slot_number}</span>
                <span className="text-[11px] text-emerald-600 font-normal">₹{s.hourly_rate}/hr</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Engineered for Modern Smart Cities
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xl mx-auto">
            Full-stack infrastructure integrating database-driven slot management, simulated IoT hardware sensors, and automated fee calculations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <QrCode className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-1">
              Encrypted QR Code Entry
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Every reservation produces a cryptographic QR pass. Drivers scan at gate readers for instant check-in without manual paperwork.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-1">
              Dedicated EV Charging Bays
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Equipped with 22kW AC Level-2 chargers. Filter specifically for EV bays in Area B and charge while parked.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
              <CreditCard className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-1">
              Automated Tariffs & GST Receipts
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Fee calculated precisely by entry and exit timestamps. Pay via UPI QR, Cash, or Online gateway and print official tax invoices.
            </p>
          </div>
        </div>
      </section>

      {/* Hourly Pricing Matrix Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                Transparent Hourly Parking Tariffs
              </h2>
              <p className="text-xs text-slate-400">
                Admin-managed rates updated across all facility entry gates
              </p>
            </div>
            <span className="text-xs text-blue-400 font-medium">
              Partial hours rounded up to the nearest full hour
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700">
              <div className="flex items-center gap-2 mb-2">
                <Bike className="w-5 h-5 text-blue-400" />
                <span className="font-bold text-sm">Two-Wheelers</span>
              </div>
              <div className="text-2xl font-mono font-extrabold text-white my-2">
                ₹10 <span className="text-xs font-normal text-slate-400">/ hour</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Area C dedicated bike bays. Shaded and security-patrolled.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700">
              <div className="flex items-center gap-2 mb-2">
                <Car className="w-5 h-5 text-blue-400" />
                <span className="font-bold text-sm">Four-Wheelers</span>
              </div>
              <div className="text-2xl font-mono font-extrabold text-white my-2">
                ₹20 <span className="text-xs font-normal text-slate-400">/ hour</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Area A & B multi-deck floors. Standard and executive car slots.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-800/80 border border-emerald-500/40">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-5 h-5 text-emerald-400" />
                <span className="font-bold text-sm">Electric Vehicles</span>
              </div>
              <div className="text-2xl font-mono font-extrabold text-emerald-400 my-2">
                ₹15 <span className="text-xs font-normal text-slate-400">/ hour</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Area B EV Hub. Includes Level-2 smart charging station access.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
