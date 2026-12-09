import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Clock,
  Car,
  Zap,
  Bike,
  ShieldCheck,
  AlertCircle,
  QrCode,
  Download,
  Printer,
  ChevronRight,
  CheckCircle2,
  Crown,
  Sparkles
} from 'lucide-react';
import { ParkingSlot, Booking } from '../types/index.ts';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';

interface BookingModalProps {
  slot: ParkingSlot | null;
  onClose: () => void;
  onSuccess: (booking: Booking, qrCodeDataUrl: string) => void;
  onOpenAuth: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  slot,
  onClose,
  onSuccess,
  onOpenAuth
}) => {
  const { user, isAuthenticated } = useAuth();
  const { refreshNotifications } = useNotifications();

  // Booking form state
  const [vehicleNumber, setVehicleNumber] = useState<string>('');
  const [vehicleType, setVehicleType] = useState<string>('Car');
  const [startDate, setStartDate] = useState<string>('');
  const [startTime, setStartTime] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [endTime, setEndTime] = useState<string>('');
  const [valetRequested, setValetRequested] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Set default dates & vehicle from user profile
  useEffect(() => {
    if (user) {
      if (user.vehicle_number) setVehicleNumber(user.vehicle_number);
      if (user.vehicle_type) setVehicleType(user.vehicle_type);
    }

    if (slot) {
      if (slot.parking_type === 'vip') {
        setVehicleType(user?.vehicle_type === 'Luxury Car' ? 'Luxury Car' : 'SUV');
        setValetRequested(true);
      } else {
        setVehicleType(slot.vehicle_type || 'Car');
      }
    }

    // Default entry time = now (rounded to next 5 minutes)
    const now = new Date();
    const entryDateStr = now.toISOString().split('T')[0];
    const pad = (n: number) => String(n).padStart(2, '0');
    const entryTimeStr = `${pad(now.getHours())}:${pad(Math.ceil(now.getMinutes() / 5) * 5 % 60)}`;

    // Default exit time = 2 hours later
    const later = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const exitDateStr = later.toISOString().split('T')[0];
    const exitTimeStr = `${pad(later.getHours())}:${pad(Math.ceil(later.getMinutes() / 5) * 5 % 60)}`;

    setStartDate(entryDateStr);
    setStartTime(entryTimeStr);
    setEndDate(exitDateStr);
    setEndTime(exitTimeStr);
  }, [user, slot]);

  if (!slot) return null;

  const isVip = slot.parking_type === 'vip';

  // Calculate estimated duration & amount
  const calculateEstimate = () => {
    if (!startDate || !startTime || !endDate || !endTime) {
      return { hours: 0, baseAmount: 0, valetFee: 0, totalAmount: 0, valid: false };
    }
    const start = new Date(`${startDate}T${startTime}`);
    const end = new Date(`${endDate}T${endTime}`);

    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end.getTime() <= start.getTime()) {
      return { hours: 0, baseAmount: 0, valetFee: 0, totalAmount: 0, valid: false };
    }

    const durationMs = end.getTime() - start.getTime();
    const durationHours = Math.max(1, Math.ceil(durationMs / (1000 * 60 * 60)));
    const baseAmount = durationHours * slot.hourly_rate;
    const valetFee = (isVip && valetRequested) ? 100 : 0;
    const totalAmount = baseAmount + valetFee;

    return { hours: durationHours, baseAmount, valetFee, totalAmount, valid: true };
  };

  const estimate = calculateEstimate();

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }

    setError(null);

    if (!vehicleNumber.trim()) {
      setError('Please provide a vehicle registration number (e.g. KA-05-MJ-3829).');
      return;
    }

    if (!estimate.valid) {
      setError('Please select an exit time that is later than the entry time.');
      return;
    }

    setLoading(true);
    try {
      const startIso = new Date(`${startDate}T${startTime}`).toISOString();
      const endIso = new Date(`${endDate}T${endTime}`).toISOString();

      const res = await api.createBooking({
        slot_id: slot.id,
        vehicle_number: vehicleNumber.trim().toUpperCase(),
        vehicle_type: vehicleType,
        start_time: startIso,
        expected_end_time: endIso,
        valet_requested: isVip && valetRequested
      });

      await refreshNotifications();
      onSuccess(res.booking, res.qrCodeDataUrl);
    } catch (err: any) {
      setError(err.message || 'Failed to complete reservation.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className={`rounded-3xl shadow-2xl border w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150 ${isVip ? 'bg-[#121927] border-amber-500/40 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
        {/* Modal Header */}
        <div className={`px-6 py-4 flex items-center justify-between ${isVip ? 'bg-gradient-to-r from-amber-500/20 via-slate-900 to-amber-500/10 border-b border-amber-500/20' : 'bg-slate-900 text-white'}`}>
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-mono font-bold text-lg shadow-md ${isVip ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950' : 'bg-[#7957FF] text-white'}`}>
              {slot.slot_number}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base leading-tight">
                  Reserve Bay {slot.slot_number}
                </h3>
                {isVip && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400/20 text-amber-300 border border-amber-400/40 flex items-center gap-1">
                    <Crown className="w-3 h-3 text-amber-400" /> VIP
                  </span>
                )}
              </div>
              <p className={`text-xs mt-0.5 ${isVip ? 'text-slate-300' : 'text-slate-300'}`}>
                {slot.area_name || 'Parking Area'} · Floor {slot.floor_number || 1}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${isVip ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Slot Quick Specs */}
        <div className={`px-6 py-3 border-b flex items-center justify-between text-xs ${isVip ? 'bg-black/30 border-amber-500/15' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex items-center gap-2">
            <Car className={`w-4 h-4 ${isVip ? 'text-amber-400' : 'text-slate-500'}`} />
            <span className="capitalize">{slot.vehicle_type.replace('_', ' ')}</span>
            {isVip && (
              <span className="text-amber-400 font-semibold flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Extra-Wide Bay
              </span>
            )}
            {slot.is_charging_slot === 1 && (
              <span className="flex items-center gap-0.5 text-emerald-400 font-bold ml-1">
                <Zap className="w-3 h-3 text-emerald-400" /> EV Fast Charger
              </span>
            )}
          </div>
          <div className="font-bold font-mono">
            Tariff: ₹{slot.hourly_rate}/hr
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleConfirmBooking} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start gap-2.5 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Vehicle Plate & Vehicle Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`block text-xs font-semibold mb-1 ${isVip ? 'text-slate-300' : 'text-slate-700'}`}>
                Vehicle Plate Number *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. KA-05-MJ-3829"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                className={`w-full px-3 py-2 text-xs font-mono uppercase rounded-xl border focus:outline-none focus:ring-2 ${isVip ? 'bg-[#0d131f] border-slate-700 text-white focus:ring-amber-500/30 focus:border-amber-500' : 'border-slate-300 focus:ring-blue-500/20 focus:border-blue-500'}`}
              />
            </div>

            <div>
              <label className={`block text-xs font-semibold mb-1 ${isVip ? 'text-slate-300' : 'text-slate-700'}`}>
                Vehicle Category
              </label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-none focus:ring-2 ${isVip ? 'bg-[#0d131f] border-slate-700 text-white focus:ring-amber-500/30 focus:border-amber-500' : 'border-slate-300 focus:ring-blue-500/20 focus:border-blue-500 bg-white'}`}
              >
                <option value="Car">Car (Standard)</option>
                <option value="SUV">SUV (Sport Utility)</option>
                <option value="Luxury Car">Luxury Car (VIP)</option>
                <option value="Bike">Bike (Two-Wheeler)</option>
              </select>
            </div>
          </div>

          {/* Entry Date & Time */}
          <div>
            <label className={`block text-xs font-semibold mb-1 ${isVip ? 'text-slate-300' : 'text-slate-700'}`}>
              Estimated Entry Window *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-none focus:ring-2 ${isVip ? 'bg-[#0d131f] border-slate-700 text-white focus:ring-amber-500/30 focus:border-amber-500' : 'border-slate-300 focus:ring-blue-500/20 focus:border-blue-500'}`}
              />
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-none focus:ring-2 ${isVip ? 'bg-[#0d131f] border-slate-700 text-white focus:ring-amber-500/30 focus:border-amber-500' : 'border-slate-300 focus:ring-blue-500/20 focus:border-blue-500'}`}
              />
            </div>
          </div>

          {/* Exit Date & Time */}
          <div>
            <label className={`block text-xs font-semibold mb-1 ${isVip ? 'text-slate-300' : 'text-slate-700'}`}>
              Expected Departure Time *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-none focus:ring-2 ${isVip ? 'bg-[#0d131f] border-slate-700 text-white focus:ring-amber-500/30 focus:border-amber-500' : 'border-slate-300 focus:ring-blue-500/20 focus:border-blue-500'}`}
              />
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-none focus:ring-2 ${isVip ? 'bg-[#0d131f] border-slate-700 text-white focus:ring-amber-500/30 focus:border-amber-500' : 'border-slate-300 focus:ring-blue-500/20 focus:border-blue-500'}`}
              />
            </div>
          </div>

          {/* VIP Perks & Valet Toggle */}
          {isVip && (
            <div className="p-3.5 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30 rounded-2xl">
              <label className="flex items-center justify-between cursor-pointer select-none">
                <div className="flex items-center gap-2.5">
                  <Crown className="w-4 h-4 text-amber-400" />
                  <div>
                    <span className="text-xs font-bold text-amber-300 block">
                      Valet Parking Concierge (+₹100)
                    </span>
                    <span className="text-[11px] text-slate-300 block">
                      Hand keys to uniformed concierge; vehicle is parked and retrieved upon return
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={valetRequested}
                  onChange={(e) => setValetRequested(e.target.checked)}
                  className="rounded border-amber-500/40 bg-[#0d131f] text-amber-500 focus:ring-amber-500 w-4 h-4"
                />
              </label>
            </div>
          )}

          {/* Itemized Fee Calculation Card */}
          <div className={`p-4 rounded-2xl border ${isVip ? 'bg-[#0b101c] border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span>Billed Duration (Rounded up):</span>
              <span className={`font-semibold font-mono tabular-nums ${isVip ? 'text-white' : 'text-slate-900'}`}>
                {estimate.hours} {estimate.hours === 1 ? 'hour' : 'hours'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span>Hourly Base Rate:</span>
              <span className={`font-semibold font-mono tabular-nums ${isVip ? 'text-white' : 'text-slate-900'}`}>
                ₹{slot.hourly_rate} / hr
              </span>
            </div>
            {estimate.valetFee > 0 && (
              <div className="flex items-center justify-between text-xs text-amber-400 mb-1.5">
                <span>Valet Concierge Surcharge:</span>
                <span className="font-semibold font-mono tabular-nums">+₹{estimate.valetFee}</span>
              </div>
            )}
            <div className={`border-t pt-2 mt-2 flex items-center justify-between ${isVip ? 'border-slate-800' : 'border-slate-200'}`}>
              <div>
                <span className={`text-xs font-bold block ${isVip ? 'text-white' : 'text-slate-900'}`}>
                  Estimated Total
                </span>
                <span className="text-[10px] text-slate-400">
                  Pay at exit via UPI, Cash, or Card
                </span>
              </div>
              <span className={`text-xl font-extrabold font-mono tabular-nums ${isVip ? 'text-amber-400' : 'text-[#7957FF]'}`}>
                ₹{estimate.totalAmount}
              </span>
            </div>
          </div>

          {!isAuthenticated && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-center justify-between">
              <span>You must be signed in to reserve this slot.</span>
              <button
                type="button"
                onClick={onOpenAuth}
                className="font-bold text-amber-400 underline hover:text-white"
              >
                Sign In Now
              </button>
            </div>
          )}

          {/* Submit Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 text-xs font-medium transition-colors ${isVip ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-800'}`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !estimate.valid}
              className={`px-6 py-2.5 text-xs font-extrabold rounded-xl transition-all shadow-md flex items-center gap-1.5 disabled:opacity-50 ${isVip ? 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow-amber-500/20' : 'bg-[#7957FF] hover:bg-[#6844f5] text-white shadow-[#7957FF]/30'}`}
            >
              {loading ? 'Confirming Reservation...' : 'Confirm & Generate QR Pass'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
