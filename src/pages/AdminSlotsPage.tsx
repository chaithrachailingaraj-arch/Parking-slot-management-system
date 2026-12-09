import React, { useState, useEffect } from 'react';
import {
  Car,
  Plus,
  Edit2,
  Trash2,
  Zap,
  Bike,
  Search,
  Filter,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Wrench
} from 'lucide-react';
import { ParkingSlot, ParkingArea, ParkingFloor } from '../types/index.ts';
import { api } from '../services/api.ts';

interface AdminSlotsPageProps {
  onOpenAddSlot: () => void;
  onEditSlot: (slot: ParkingSlot) => void;
}

export const AdminSlotsPage: React.FC<AdminSlotsPageProps> = ({
  onOpenAddSlot,
  onEditSlot
}) => {
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [areaFilter, setAreaFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleteLoadingId, setDeleteLoadingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadSlots = async () => {
    try {
      const data = await api.getSlots();
      setSlots(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSlots();
  }, []);

  const handleDelete = async (slot: ParkingSlot) => {
    if (!window.confirm(`Permanently delete parking bay ${slot.slot_number}?`)) {
      return;
    }

    setDeleteLoadingId(slot.id);
    setMsg(null);
    try {
      const res = await api.deleteSlot(slot.id);
      setMsg({ type: 'success', text: res.message });
      await loadSlots();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Failed to delete slot.' });
    } finally {
      setDeleteLoadingId(null);
    }
  };

  const filteredSlots = slots.filter((s) => {
    if (areaFilter !== 'all' && s.area_id !== areaFilter && s.area_code !== areaFilter) return false;
    if (statusFilter !== 'all' && s.status !== statusFilter) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const numMatch = s.slot_number.toLowerCase().includes(term);
      const vehicleMatch = s.occupied_by_vehicle?.toLowerCase().includes(term);
      if (!numMatch && !vehicleMatch) return false;
    }
    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'available':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">AVAILABLE</span>;
      case 'occupied':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">OCCUPIED</span>;
      case 'reserved':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">RESERVED</span>;
      case 'maintenance':
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300">MAINTENANCE</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Parking Bay Inventory Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure bay numbers, parking areas, floors, tariffs, and EV charging hardware
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadSlots}
            className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
            title="Refresh inventory"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={onOpenAddSlot}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add New Bay
          </button>
        </div>
      </div>

      {msg && (
        <div className={`p-4 rounded-xl text-xs flex items-center gap-2 border ${msg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        {/* Status Tab Pills */}
        <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-slate-100">
          <span className="text-xs font-semibold text-slate-500 mr-2">Filter Status:</span>
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${statusFilter === 'all' ? 'bg-slate-900 text-white shadow-xs' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}
          >
            All Bays ({slots.length})
          </button>
          <button
            onClick={() => setStatusFilter('available')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${statusFilter === 'available' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800'}`}
          >
            🟢 Available ({slots.filter(s => s.status === 'available').length})
          </button>
          <button
            onClick={() => setStatusFilter('reserved')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${statusFilter === 'reserved' ? 'bg-amber-600 text-white shadow-xs' : 'bg-amber-50 hover:bg-amber-100 text-amber-800'}`}
          >
            🟡 Reserved ({slots.filter(s => s.status === 'reserved').length})
          </button>
          <button
            onClick={() => setStatusFilter('occupied')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${statusFilter === 'occupied' ? 'bg-rose-600 text-white shadow-xs' : 'bg-rose-50 hover:bg-rose-100 text-rose-800'}`}
          >
            🔴 Occupied ({slots.filter(s => s.status === 'occupied').length})
          </button>
          <button
            onClick={() => setStatusFilter('maintenance')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${statusFilter === 'maintenance' ? 'bg-slate-700 text-white shadow-xs' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}
          >
            ⚙️ Maintenance ({slots.filter(s => s.status === 'maintenance').length})
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search slot code (e.g. A-101) or vehicle..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
          >
            <option value="all">All Facility Areas</option>
            <option value="area-a">Area A - North Wing Premium</option>
            <option value="area-b">Area B - EV Hub</option>
            <option value="area-c">Area C - Two-Wheeler Plaza</option>
          </select>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Bay Code</th>
                <th className="py-3 px-4 font-semibold">Area / Deck</th>
                <th className="py-3 px-4 font-semibold">Vehicle Type</th>
                <th className="py-3 px-4 font-semibold">Hourly Rate</th>
                <th className="py-3 px-4 font-semibold">EV Charger</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Current Occupant</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSlots.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No parking bays match the selected search or filter criteria.
                  </td>
                </tr>
              ) : (
                filteredSlots.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 text-sm">
                      {s.slot_number}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <span className="font-semibold block">{s.area_name || s.area_code}</span>
                      <span className="text-[11px] text-slate-400">{s.floor_name || `Floor ${s.floor_number}`}</span>
                    </td>
                    <td className="py-3 px-4 capitalize text-slate-700">
                      {s.vehicle_type.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold tabular-nums text-slate-900">
                      ₹{s.hourly_rate}/hr
                    </td>
                    <td className="py-3 px-4">
                      {s.is_charging_slot === 1 ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                          <Zap className="w-3 h-3" /> 22kW Fast
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Standard</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(s.status)}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                      {s.occupied_by_vehicle ? (
                        <span className="text-rose-600">{s.occupied_by_vehicle}</span>
                      ) : (
                        <span className="text-slate-400 font-normal">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onEditSlot(s)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 transition-colors"
                          title="Edit bay or override status"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(s)}
                          disabled={deleteLoadingId === s.id}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-300 transition-colors"
                          title="Delete bay"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
