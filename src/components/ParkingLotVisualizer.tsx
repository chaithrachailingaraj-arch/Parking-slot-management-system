import React, { useState, useEffect } from 'react';
import {
  Car,
  Bike,
  Zap,
  ShieldAlert,
  Clock,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Wrench,
  BatteryCharging
} from 'lucide-react';
import { ParkingSlot, VehicleType } from '../types/index.ts';

interface ParkingLotVisualizerProps {
  slots: ParkingSlot[];
  onSelectSlot: (slot: ParkingSlot) => void;
  onRefresh: () => void;
  loading?: boolean;
  selectedSlotId?: string;
  isAdminMode?: boolean;
  onSimulateSensor?: (slot: ParkingSlot) => void;
}

export const ParkingLotVisualizer: React.FC<ParkingLotVisualizerProps> = ({
  slots,
  onSelectSlot,
  onRefresh,
  loading = false,
  selectedSlotId,
  isAdminMode = false,
  onSimulateSensor
}) => {
  const [selectedArea, setSelectedArea] = useState<string>('all');
  const [selectedFloor, setSelectedFloor] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);

  // Auto-refresh interval
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(onRefresh, 5000);
    return () => clearInterval(interval);
  }, [autoRefresh, onRefresh]);

  // Filtering
  const filteredSlots = slots.filter((slot) => {
    if (selectedArea !== 'all' && slot.area_id !== selectedArea && slot.area_code !== selectedArea) {
      return false;
    }
    if (selectedFloor !== 'all' && String(slot.floor_number) !== selectedFloor) {
      return false;
    }
    if (selectedType !== 'all' && slot.vehicle_type !== selectedType) {
      return false;
    }
    if (selectedStatus !== 'all' && slot.status !== selectedStatus) {
      return false;
    }
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchNum = slot.slot_number.toLowerCase().includes(term);
      const matchPlate = slot.occupied_by_vehicle?.toLowerCase().includes(term);
      const matchArea = slot.area_name?.toLowerCase().includes(term);
      if (!matchNum && !matchPlate && !matchArea) return false;
    }
    return true;
  });

  // Calculate live counts
  const availableCount = slots.filter(s => s.status === 'available').length;
  const occupiedCount = slots.filter(s => s.status === 'occupied').length;
  const reservedCount = slots.filter(s => s.status === 'reserved').length;
  const maintenanceCount = slots.filter(s => s.status === 'maintenance').length;

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'available':
        return {
          border: 'border-emerald-500/40 hover:border-emerald-600',
          bg: 'bg-emerald-50/50 hover:bg-emerald-50/80',
          indicator: 'bg-emerald-500 text-white',
          text: 'text-emerald-700',
          label: 'Available'
        };
      case 'occupied':
        return {
          border: 'border-rose-400/50 hover:border-rose-500',
          bg: 'bg-rose-50/50 hover:bg-rose-50/80',
          indicator: 'bg-rose-600 text-white',
          text: 'text-rose-700',
          label: 'Occupied'
        };
      case 'reserved':
        return {
          border: 'border-amber-400/50 hover:border-amber-500',
          bg: 'bg-amber-50/50 hover:bg-amber-50/80',
          indicator: 'bg-amber-500 text-white',
          text: 'text-amber-700',
          label: 'Reserved'
        };
      case 'maintenance':
      default:
        return {
          border: 'border-slate-300 hover:border-slate-400',
          bg: 'bg-slate-100/70',
          indicator: 'bg-slate-500 text-white',
          text: 'text-slate-600',
          label: 'Maintenance'
        };
    }
  };

  const getVehicleIcon = (type: VehicleType, isCharging: number) => {
    if (isCharging) {
      return <Zap className="w-4 h-4 text-emerald-600" />;
    }
    switch (type) {
      case 'two_wheeler':
        return <Bike className="w-4 h-4 text-blue-600" />;
      case 'electric_vehicle':
        return <Zap className="w-4 h-4 text-emerald-600" />;
      case 'four_wheeler':
      default:
        return <Car className="w-4 h-4 text-slate-700" />;
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
      {/* Top Controls & Status Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Live Parking Bay Visualization
          </h2>
          <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
            <span>Dynamic Smart Sensor Feed</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{slots.length} Total Slots Configured</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-600 font-semibold tabular-nums">{availableCount} Free Now</span>
          </div>
        </div>

        {/* Status Legend Pills (Interactive filter buttons) */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedStatus(selectedStatus === 'available' ? 'all' : 'available')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${selectedStatus === 'available' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'}`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 border border-white"></span>
            Available ({availableCount})
          </button>

          <button
            onClick={() => setSelectedStatus(selectedStatus === 'occupied' ? 'all' : 'occupied')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${selectedStatus === 'occupied' ? 'bg-rose-600 text-white border-rose-600' : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'}`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-500 border border-white"></span>
            Occupied ({occupiedCount})
          </button>

          <button
            onClick={() => setSelectedStatus(selectedStatus === 'reserved' ? 'all' : 'reserved')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${selectedStatus === 'reserved' ? 'bg-amber-600 text-white border-amber-600' : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'}`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-500 border border-white"></span>
            Reserved ({reservedCount})
          </button>

          <button
            onClick={() => setSelectedStatus(selectedStatus === 'maintenance' ? 'all' : 'maintenance')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${selectedStatus === 'maintenance' ? 'bg-slate-700 text-white border-slate-700' : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'}`}
          >
            <span className="w-2 h-2 rounded-full bg-slate-400 border border-white"></span>
            Maintenance ({maintenanceCount})
          </button>

          <button
            onClick={onRefresh}
            disabled={loading}
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors ml-auto"
            title="Refresh slot statuses"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 my-4">
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search slot (e.g. A-101) or vehicle..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>

        {/* Area Filter */}
        <div className="flex items-center gap-2">
          <select
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
          >
            <option value="all">All Parking Areas</option>
            <option value="area-a">Area A - North Wing Premium</option>
            <option value="area-b">Area B - EV & Eco Hub</option>
            <option value="area-c">Area C - Two-Wheeler Plaza</option>
          </select>
        </div>

        {/* Floor Filter */}
        <div className="flex items-center gap-2">
          <select
            value={selectedFloor}
            onChange={(e) => setSelectedFloor(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
          >
            <option value="all">All Floors</option>
            <option value="1">Floor 1 (Ground Deck)</option>
            <option value="2">Floor 2 (Upper Deck)</option>
          </select>
        </div>

        {/* Vehicle Type Filter */}
        <div className="flex items-center gap-2">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
          >
            <option value="all">All Vehicle Types</option>
            <option value="four_wheeler">Four-Wheelers (₹20/hr)</option>
            <option value="electric_vehicle">Electric Vehicles (₹15/hr)</option>
            <option value="two_wheeler">Two-Wheelers (₹10/hr)</option>
          </select>
        </div>
      </div>

      {/* Visual Bay Grid */}
      {filteredSlots.length === 0 ? (
        <div className="p-12 text-center border-2 border-dashed border-slate-200 rounded-xl my-4">
          <p className="text-sm font-semibold text-slate-700">No parking bays match your selected filter criteria.</p>
          <p className="text-xs text-slate-500 mt-1">Try resetting the area, floor, or status filter.</p>
          <button
            onClick={() => {
              setSelectedArea('all');
              setSelectedFloor('all');
              setSelectedType('all');
              setSelectedStatus('all');
              setSearchTerm('');
            }}
            className="mt-3 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 my-4">
          {filteredSlots.map((slot) => {
            const style = getStatusStyle(slot.status);
            const isSelected = selectedSlotId === slot.id;

            return (
              <div
                key={slot.id}
                onClick={() => onSelectSlot(slot)}
                className={`relative rounded-xl border-2 p-3 transition-all cursor-pointer flex flex-col justify-between min-h-[140px] text-left ${style.bg} ${style.border} ${isSelected ? 'ring-2 ring-blue-600 shadow-md scale-[1.02]' : 'hover:shadow-sm'}`}
              >
                {/* Bay Header: Slot Number & Vehicle Type */}
                <div className="flex items-start justify-between gap-1">
                  <div>
                    <span className="font-mono text-base font-extrabold text-slate-900 tracking-tight block">
                      {slot.slot_number}
                    </span>
                    <span className="text-[10px] text-slate-500 block truncate max-w-[90px]">
                      {slot.area_code || slot.area_name?.split(' ')[0]} · F{slot.floor_number || 1}
                    </span>
                  </div>
                  <div className="w-6 h-6 rounded-md bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-xs">
                    {getVehicleIcon(slot.vehicle_type, slot.is_charging_slot)}
                  </div>
                </div>

                {/* Center Bay Visual Representation (Car or Parking Graphic) */}
                <div className="my-2 py-1.5 px-2 bg-white/70 rounded-lg border border-slate-200/60 flex items-center justify-between text-xs">
                  {slot.status === 'occupied' ? (
                    <div className="w-full">
                      <span className="text-[10px] font-mono text-slate-700 font-semibold block truncate">
                        {slot.occupied_by_vehicle || 'OCCUPIED'}
                      </span>
                      <span className="text-[9px] text-rose-600 font-medium block">
                        Parked Active
                      </span>
                    </div>
                  ) : slot.status === 'reserved' ? (
                    <div className="w-full">
                      <span className="text-[10px] text-amber-700 font-semibold block">
                        Reserved
                      </span>
                      <span className="text-[9px] text-slate-500 block">
                        Awaiting Driver
                      </span>
                    </div>
                  ) : slot.status === 'maintenance' ? (
                    <div className="w-full flex items-center gap-1 text-slate-500">
                      <Wrench className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-medium">Service Bay</span>
                    </div>
                  ) : (
                    <div className="w-full flex items-center justify-between">
                      <span className="text-[10px] font-bold text-emerald-700">
                        ₹{slot.hourly_rate}/hr
                      </span>
                      {slot.is_charging_slot === 1 && (
                        <span className="text-[9px] text-emerald-600 font-bold flex items-center gap-0.5">
                          <Zap className="w-2.5 h-2.5" /> EV
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Bay Footer: Status & Action indicator */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-200/50 text-[10px]">
                  <span className={`font-semibold capitalize ${style.text}`}>
                    {slot.status}
                  </span>

                  {isAdminMode && onSimulateSensor ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSimulateSensor(slot);
                      }}
                      className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-medium hover:bg-blue-600 transition-colors"
                      title="Simulate IoT sensor toggle"
                    >
                      Toggle
                    </button>
                  ) : (
                    <span className="text-slate-400 group-hover:text-blue-600 font-medium text-[10px]">
                      {slot.status === 'available' ? 'Book ›' : 'Inspect ›'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Live Telemetry Note */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-blue-600"></span>
          <span>Click any slot to review real-time tariffs, reserve, or initiate instant vehicle check-in.</span>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
            />
            <span className="text-[11px]">Live 5s Polling</span>
          </label>
        </div>
      </div>
    </div>
  );
};
