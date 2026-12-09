import React from 'react';
import {
  TrendingUp,
  Car,
  Zap,
  Bike,
  Clock,
  Award,
  Layers,
  Calendar
} from 'lucide-react';

interface AnalyticsChartsProps {
  data: {
    dailyData: { date: string; bookings_count: number; revenue: number }[];
    vehicleDistribution: { vehicle_type: string; count: number }[];
    peakHours: { hour: string; count: number }[];
    topSlots: { slot_number: string; area_name: string; booking_count: number; total_revenue: number }[];
    areaOccupancy: { area_name: string; area_code: string; total_slots: number; busy_slots: number; free_slots: number }[];
  } | null;
}

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({ data }) => {
  if (!data) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <p className="text-sm text-slate-500">Loading dynamic database analytics...</p>
      </div>
    );
  }

  const { dailyData, vehicleDistribution, peakHours, topSlots, areaOccupancy } = data;

  // Max value calculations for bar charts
  const maxDailyBookings = Math.max(1, ...dailyData.map(d => d.bookings_count));
  const maxDailyRevenue = Math.max(1, ...dailyData.map(d => d.revenue));
  const totalVehicles = vehicleDistribution.reduce((sum, v) => sum + v.count, 0) || 1;
  const maxPeakCount = Math.max(1, ...peakHours.map(p => p.count));

  // Format date helper
  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch {
      return iso;
    }
  };

  const getVehicleLabel = (type: string) => {
    switch (type) {
      case 'four_wheeler':
        return { label: 'Four-Wheelers', color: 'bg-blue-600', icon: <Car className="w-3.5 h-3.5" /> };
      case 'electric_vehicle':
        return { label: 'Electric Vehicles', color: 'bg-emerald-600', icon: <Zap className="w-3.5 h-3.5" /> };
      case 'two_wheeler':
      default:
        return { label: 'Two-Wheelers', color: 'bg-purple-600', icon: <Bike className="w-3.5 h-3.5" /> };
    }
  };

  return (
    <div className="space-y-6">
      {/* Top 2-Column: Daily Bookings & Daily Revenue Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Bookings Bar Chart */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Daily Booking Frequency (Last 7 Days)
              </h3>
              <p className="text-xs text-slate-500">
                Dynamic counts from bookings database
              </p>
            </div>
            <span className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <Calendar className="w-4 h-4" />
            </span>
          </div>

          <div className="h-48 flex items-end gap-3 pt-6 pb-2 border-b border-slate-100">
            {dailyData.map((d, idx) => {
              const heightPercent = Math.round((d.bookings_count / maxDailyBookings) * 100);
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                  {/* Tooltip */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-slate-900 text-white text-[10px] py-0.5 px-1.5 rounded pointer-events-none whitespace-nowrap z-10">
                    {d.bookings_count} bookings
                  </div>
                  <div className="w-full bg-slate-100 rounded-t-md h-36 flex items-end overflow-hidden">
                    <div
                      style={{ height: `${Math.max(8, heightPercent)}%` }}
                      className="w-full bg-blue-600 group-hover:bg-blue-700 transition-all rounded-t-md"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium truncate w-full text-center">
                    {formatDate(d.date)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Daily Revenue Area/Bar Chart */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Daily Parking Revenue Trend (₹)
              </h3>
              <p className="text-xs text-slate-500">
                Processed via UPI, Cash & Online Gateway
              </p>
            </div>
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>

          <div className="h-48 flex items-end gap-3 pt-6 pb-2 border-b border-slate-100">
            {dailyData.map((d, idx) => {
              const heightPercent = Math.round((d.revenue / maxDailyRevenue) * 100);
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                  {/* Tooltip */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-slate-900 text-white text-[10px] py-0.5 px-1.5 rounded pointer-events-none whitespace-nowrap z-10">
                    ₹{d.revenue}
                  </div>
                  <div className="w-full bg-slate-100 rounded-t-md h-36 flex items-end overflow-hidden">
                    <div
                      style={{ height: `${Math.max(8, heightPercent)}%` }}
                      className="w-full bg-emerald-600 group-hover:bg-emerald-700 transition-all rounded-t-md"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium truncate w-full text-center">
                    {formatDate(d.date)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Middle 2-Column: Vehicle Distribution & Peak Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Vehicle Category Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Vehicle Category Breakdown
              </h3>
              <p className="text-xs text-slate-500">
                Total categorized fleet reservations
              </p>
            </div>
            <span className="p-2 bg-purple-50 text-purple-600 rounded-lg">
              <Car className="w-4 h-4" />
            </span>
          </div>

          <div className="space-y-3.5 pt-2">
            {vehicleDistribution.length === 0 ? (
              <p className="text-xs text-slate-400">No vehicle bookings recorded yet.</p>
            ) : (
              vehicleDistribution.map((item, idx) => {
                const config = getVehicleLabel(item.vehicle_type);
                const percent = Math.round((item.count / totalVehicles) * 100);
                return (
                  <div key={idx}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="flex items-center gap-1.5 font-semibold text-slate-800">
                        {config.icon}
                        {config.label}
                      </span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {item.count} ({percent}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div
                        style={{ width: `${percent}%` }}
                        className={`${config.color} h-full rounded-full transition-all`}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Peak Parking Hours (24hr Histogram) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Peak Parking Hours (00:00 - 23:00)
              </h3>
              <p className="text-xs text-slate-500">
                Entry arrival distribution across day hours
              </p>
            </div>
            <span className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Clock className="w-4 h-4" />
            </span>
          </div>

          {peakHours.length === 0 ? (
            <p className="text-xs text-slate-400 pt-4">No hourly booking data recorded yet.</p>
          ) : (
            <div className="space-y-2 pt-1 max-h-52 overflow-y-auto pr-1">
              {peakHours.map((ph, idx) => {
                const percent = Math.round((ph.count / maxPeakCount) * 100);
                return (
                  <div key={idx} className="flex items-center gap-3 text-xs">
                    <span className="font-mono text-slate-600 w-14 shrink-0">
                      {ph.hour}:00
                    </span>
                    <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        style={{ width: `${percent}%` }}
                        className="bg-amber-500 h-full rounded-full transition-all"
                      />
                    </div>
                    <span className="font-mono text-slate-700 w-8 text-right font-semibold">
                      {ph.count}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom: Top Frequently Booked Slots */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-sm text-slate-900">
              Most Frequently Booked Parking Slots
            </h3>
            <p className="text-xs text-slate-500">
              High-demand parking bays and cumulative revenue
            </p>
          </div>
          <span className="p-2 bg-blue-50 text-blue-600 rounded-lg">
            <Award className="w-4 h-4" />
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-2.5 font-semibold">Rank</th>
                <th className="pb-2.5 font-semibold">Slot Number</th>
                <th className="pb-2.5 font-semibold">Facility Area</th>
                <th className="pb-2.5 font-semibold text-right">Total Bookings</th>
                <th className="pb-2.5 font-semibold text-right">Revenue Generated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topSlots.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-slate-400">
                    No slot booking data available yet.
                  </td>
                </tr>
              ) : (
                topSlots.map((slot, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5">
                      <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold ${idx === 0 ? 'bg-amber-100 text-amber-800' : idx === 1 ? 'bg-slate-200 text-slate-800' : 'bg-slate-100 text-slate-600'}`}>
                        #{idx + 1}
                      </span>
                    </td>
                    <td className="py-2.5 font-mono font-bold text-slate-900">
                      {slot.slot_number}
                    </td>
                    <td className="py-2.5 text-slate-600">
                      {slot.area_name}
                    </td>
                    <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {slot.booking_count} times
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold tabular-nums text-emerald-600">
                      ₹{slot.total_revenue}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
