import React, { useState, useEffect } from 'react';
import {
  Car,
  Users,
  CreditCard,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  Plus,
  ShieldCheck,
  Zap,
  Activity,
  ArrowRight,
  Radio,
  FileSpreadsheet,
  LogOut,
  Lock,
  Palette
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { DashboardStats, ParkingSlot } from '../types/index.ts';
import { api } from '../services/api.ts';
import { ParkingLotVisualizer } from '../components/ParkingLotVisualizer.tsx';
import { ThemeSelector } from '../components/ThemeSelector.tsx';

interface AdminDashboardProps {
  onNavigate: (tab: string) => void;
  onOpenAddSlot: () => void;
  onSelectSlot: (slot: ParkingSlot) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onNavigate,
  onOpenAddSlot,
  onSelectSlot
}) => {
  const { user, isAdmin, isAuthenticated, logout } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [sensorSimMsg, setSensorSimMsg] = useState<string | null>(null);
  const [showThemePanel, setShowThemePanel] = useState(false);

  if (!isAuthenticated || !isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-[#151f33] border border-slate-800 rounded-3xl p-8 shadow-xl text-white">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Administrator Access Required</h2>
          <p className="text-xs text-slate-300 mb-6">
            This dashboard contains restricted parking slot management, facility operations, and revenue records. Only authenticated administrators can access this section.
          </p>
          <button
            onClick={() => onNavigate('admin-login')}
            className="px-6 py-2.5 rounded-xl bg-[#7957FF] hover:bg-[#6844f5] text-white text-xs font-bold transition-all shadow-md"
          >
            Go to Admin Login
          </button>
        </div>
      </div>
    );
  }

  const loadData = async () => {
    try {
      const [dashData, slotsData] = await Promise.all([
        api.getAdminDashboard(),
        api.getSlots()
      ]);
      setStats(dashData);
      setSlots(slotsData);
    } catch (err) {
      console.error('Failed to load admin dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSimulateSensor = async (slot: ParkingSlot) => {
    try {
      const res = await api.simulateSensor(slot.id);
      setSensorSimMsg(`IoT hardware sensor event: Bay ${slot.slot_number} toggled to ${res.new_status.toUpperCase()}`);
      setTimeout(() => setSensorSimMsg(null), 4000);
      loadData();
    } catch (err: any) {
      alert('Sensor simulation failed');
    }
  };

  const handleExportCsv = (type: 'bookings' | 'payments') => {
    window.open(api.exportCsvUrl(type), '_blank');
  };

  if (!stats) {
    return (
      <div className="p-12 text-center text-xs text-slate-500">
        Loading administrator metrics...
      </div>
    );
  }

  const { slotStats, userCount, totalBookings, todayRevenue, monthlyRevenue, occupancyRate, recentBookings, recentLogs } = stats;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner & Quick Management Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold mb-1">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            Super Administrator Console
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Facility Operations & IoT Command Center
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time multi-deck barrier status, vehicle occupancy monitoring, and automated revenue accounting
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowThemePanel(!showThemePanel)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors shadow-xs ${
              showThemePanel
                ? 'bg-[#7957FF] text-white border-[#7957FF]'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200'
            }`}
            title="Adjust Admin Console Themes (5 Options)"
          >
            <Palette className="w-3.5 h-3.5 text-indigo-400" />
            Themes (5)
          </button>

          <button
            onClick={() => handleExportCsv('bookings')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors shadow-xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Export CSV
          </button>

          <button
            onClick={onOpenAddSlot}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Parking Bay
          </button>

          <button
            onClick={() => {
              logout();
              onNavigate('admin-login');
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 transition-colors shadow-xs"
            title="Log Out of Admin Session"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-600" />
            Logout
          </button>
        </div>
      </div>

      {/* Expandable Theme Settings Panel */}
      {showThemePanel && (
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-lg animate-in fade-in slide-in-from-top-2 duration-200">
          <ThemeSelector
            layout="grid"
            title="Admin Console Interface Themes (5 Available)"
            subtitle="Switch between Cyber Dark Navy, Obsidian Gold VIP, Emerald Eco-Drive, Sapphire Ocean, or Clean Daylight themes."
          />
        </div>
      )}

      {sensorSimMsg && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-2 text-xs font-semibold text-blue-800 animate-in fade-in duration-200">
          <Radio className="w-4 h-4 text-blue-600 animate-pulse" />
          <span>{sensorSimMsg}</span>
        </div>
      )}

      {/* 8 Metric KPI Cards in Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Total Bays */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block uppercase">Total Bays</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {slotStats.total_slots}
            </span>
            <span className="text-xs text-slate-500 font-mono">100%</span>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-2">
            <span>3 Areas</span> · <span>5 Decks</span>
          </div>
        </div>

        {/* Available Bays */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block uppercase">Available Now</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold font-mono text-emerald-600 tabular-nums">
              {slotStats.available_slots}
            </span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
              Free
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">Ready for instant entry</p>
        </div>

        {/* Occupied Bays */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block uppercase">Occupied Bays</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold font-mono text-rose-600 tabular-nums">
              {slotStats.occupied_slots}
            </span>
            <span className="text-xs font-semibold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded">
              {occupancyRate}%
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">Vehicles currently parked</p>
        </div>

        {/* Reserved Bays */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block uppercase">Reserved Holds</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold font-mono text-amber-600 tabular-nums">
              {slotStats.reserved_slots}
            </span>
            <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded">
              Active
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">Awaiting driver check-in</p>
        </div>

        {/* Registered Users */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block uppercase">Drivers Enrolled</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {userCount}
            </span>
            <span className="text-xs text-blue-600 font-semibold cursor-pointer" onClick={() => onNavigate('admin-users')}>
              Manage ›
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">Active customer accounts</p>
        </div>

        {/* Total Bookings */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block uppercase">Total Reservations</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {totalBookings}
            </span>
            <span className="text-xs text-blue-600 font-semibold cursor-pointer" onClick={() => onNavigate('admin-bookings')}>
              Ledger ›
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">All-time transactions</p>
        </div>

        {/* Today Revenue */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block uppercase">Today's Revenue</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold font-mono text-emerald-600 tabular-nums">
              ₹{todayRevenue}
            </span>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded">
              TODAY
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">Collected via UPI & Cash</p>
        </div>

        {/* Monthly Revenue */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500 block uppercase">Monthly Revenue</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold font-mono text-blue-600 tabular-nums">
              ₹{monthlyRevenue}
            </span>
            <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1 py-0.5 rounded">
              MTD
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">Current billing calendar</p>
        </div>
      </div>

      {/* Visual Parking Bay Layout with Operator Sensor Simulation Action */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Hardware Sensor Control & Real-Time Bay Map
          </h2>
          <span className="text-xs text-blue-600 font-medium">
            Click 'Toggle' on any slot to simulate hardware arrival / departure!
          </span>
        </div>
        <ParkingLotVisualizer
          slots={slots}
          onSelectSlot={onSelectSlot}
          onRefresh={loadData}
          isAdminMode={true}
          onSimulateSensor={handleSimulateSensor}
        />
      </div>

      {/* 2-Column: Recent Bookings & System Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Bookings */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Live Parking Ledger (Latest)
              </h3>
              <p className="text-xs text-slate-500">
                Real-time booking and checkout flow
              </p>
            </div>
            <button
              onClick={() => onNavigate('admin-bookings')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              View All ›
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {recentBookings.map((b) => (
              <div key={b.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-bold text-slate-900 w-12 text-center bg-slate-100 py-1 rounded">
                    {b.slot_number}
                  </span>
                  <div>
                    <span className="font-mono font-semibold text-slate-800 block">
                      {b.vehicle_number}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {b.user_name} · {new Date(b.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase block ${b.status === 'active' ? 'bg-emerald-50 text-emerald-700' : b.status === 'confirmed' ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-700'}`}>
                    {b.status}
                  </span>
                  <span className="text-[11px] font-mono font-bold text-slate-900 mt-0.5 block">
                    ₹{b.final_amount ?? b.estimated_amount}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* System Activity & Sensor Logs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Optical Hardware & Sensor Telemetry
              </h3>
              <p className="text-xs text-slate-500">
                Gate barrier and bay sensor transaction logs
              </p>
            </div>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Activity className="w-4 h-4" />
            </span>
          </div>

          <div className="space-y-2 text-xs">
            {recentLogs.map((log) => (
              <div key={log.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 leading-tight">
                    {log.description}
                  </p>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                    <span className="font-mono">{log.event_type}</span>
                    <span>·</span>
                    <span>{new Date(log.created_at).toLocaleTimeString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dedicated Admin Profile & Console Theme Settings Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        <ThemeSelector
          layout="grid"
          title="Admin Console & Facility Display 5-Theme Adjuster"
          subtitle="Select the color scheme for the facility command center. Themes update barriers, telemetry panels, live bay occupancy grids, and analytics."
        />
      </div>
    </div>
  );
};
