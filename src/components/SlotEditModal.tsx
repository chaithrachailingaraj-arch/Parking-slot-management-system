import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Edit2,
  Trash2,
  Car,
  Zap,
  Bike,
  Wrench,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { ParkingSlot, ParkingArea, ParkingFloor, VehicleType, SlotStatus } from '../types/index.ts';
import { api } from '../services/api.ts';

interface SlotEditModalProps {
  slot: ParkingSlot | null;
  areas: ParkingArea[];
  floors: ParkingFloor[];
  onClose: () => void;
  onSuccess: () => void;
}

export const SlotEditModal: React.FC<SlotEditModalProps> = ({
  slot,
  areas,
  floors,
  onClose,
  onSuccess
}) => {
  const isEditing = !!slot;

  const [slotNumber, setSlotNumber] = useState('');
  const [areaId, setAreaId] = useState('');
  const [floorId, setFloorId] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>('four_wheeler');
  const [status, setStatus] = useState<SlotStatus>('available');
  const [hourlyRate, setHourlyRate] = useState<number>(20);
  const [isChargingSlot, setIsChargingSlot] = useState<boolean>(false);
  const [occupiedVehicle, setOccupiedVehicle] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (slot) {
      setSlotNumber(slot.slot_number);
      setAreaId(slot.area_id);
      setFloorId(slot.floor_id);
      setVehicleType(slot.vehicle_type);
      setStatus(slot.status);
      setHourlyRate(slot.hourly_rate);
      setIsChargingSlot(slot.is_charging_slot === 1);
      setOccupiedVehicle(slot.occupied_by_vehicle || '');
    } else {
      setSlotNumber('');
      setAreaId(areas[0]?.id || 'area-a');
      setFloorId(floors[0]?.id || 'flr-a-1');
      setVehicleType('four_wheeler');
      setStatus('available');
      setHourlyRate(20);
      setIsChargingSlot(false);
      setOccupiedVehicle('');
    }
  }, [slot, areas, floors]);

  // Filter floors matching current area
  const availableFloors = floors.filter(f => f.area_id === areaId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isEditing && slot) {
        await api.updateSlot(slot.id, {
          status,
          hourly_rate: Number(hourlyRate),
          is_charging_slot: isChargingSlot ? 1 : 0,
          vehicle_type: vehicleType,
          occupied_by_vehicle: occupiedVehicle.trim() || null
        });
      } else {
        await api.createSlot({
          slot_number: slotNumber.trim().toUpperCase(),
          area_id: areaId,
          floor_id: floorId || availableFloors[0]?.id,
          vehicle_type: vehicleType,
          hourly_rate: Number(hourlyRate),
          is_charging_slot: isChargingSlot ? 1 : 0
        });
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Operation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!slot) return;
    if (!window.confirm(`Are you sure you want to permanently delete slot ${slot.slot_number}?`)) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await api.deleteSlot(slot.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to delete slot.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              {isEditing ? <Edit2 className="w-4 h-4 text-white" /> : <Plus className="w-4 h-4 text-white" />}
            </div>
            <div>
              <h3 className="font-bold text-sm">
                {isEditing ? `Edit Parking Bay ${slot?.slot_number}` : 'Add New Parking Bay'}
              </h3>
              <p className="text-[11px] text-slate-300">
                Configure facility geometry, hardware sensor & tariff
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Bay Code / Number *
              </label>
              <input
                type="text"
                required
                disabled={isEditing}
                placeholder="e.g. A-107"
                value={slotNumber}
                onChange={(e) => setSlotNumber(e.target.value)}
                className="w-full px-3 py-2 font-mono uppercase rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:bg-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Hourly Tariff (₹) *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                className="w-full px-3 py-2 font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Parking Area *
              </label>
              <select
                disabled={isEditing}
                value={areaId}
                onChange={(e) => {
                  setAreaId(e.target.value);
                  const matchingFloors = floors.filter(f => f.area_id === e.target.value);
                  if (matchingFloors.length > 0) {
                    setFloorId(matchingFloors[0].id);
                  }
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white disabled:bg-slate-100"
              >
                {areas.map(a => (
                  <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Parking Deck / Floor *
              </label>
              <select
                disabled={isEditing}
                value={floorId}
                onChange={(e) => setFloorId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white disabled:bg-slate-100"
              >
                {availableFloors.map(f => (
                  <option key={f.id} value={f.id}>{f.floor_name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Vehicle Type
              </label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
              >
                <option value="four_wheeler">Four-Wheeler</option>
                <option value="electric_vehicle">Electric Vehicle</option>
                <option value="two_wheeler">Two-Wheeler</option>
              </select>
            </div>

            {isEditing && (
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Manual Status Override
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as SlotStatus)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                >
                  <option value="available">Available (Green)</option>
                  <option value="occupied">Occupied (Red)</option>
                  <option value="reserved">Reserved (Yellow)</option>
                  <option value="maintenance">Maintenance (Grey)</option>
                </select>
              </div>
            )}
          </div>

          {isEditing && status === 'occupied' && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Occupied by Vehicle Number (Optional Override)
              </label>
              <input
                type="text"
                placeholder="e.g. KA-01-AB-1234"
                value={occupiedVehicle}
                onChange={(e) => setOccupiedVehicle(e.target.value)}
                className="w-full px-3 py-2 font-mono uppercase rounded-lg border border-slate-300"
              />
            </div>
          )}

          <div className="pt-2">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isChargingSlot}
                onChange={(e) => setIsChargingSlot(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
              />
              <span className="font-semibold text-slate-800 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-emerald-600" />
                Equipped with Level-2 22kW EV Fast Charger
              </span>
            </label>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            {isEditing ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={loading}
                className="px-3 py-2 rounded-lg text-rose-600 hover:bg-rose-50 font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Bay
              </button>
            ) : <div />}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-slate-600 hover:text-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-sm"
              >
                {loading ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Parking Bay'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
