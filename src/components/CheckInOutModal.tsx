import React, { useState, useEffect } from 'react';
import {
  X,
  LogIn,
  LogOut,
  Car,
  Clock,
  CheckCircle2,
  AlertCircle,
  QrCode,
  CreditCard,
  ArrowRight
} from 'lucide-react';
import { Booking } from '../types/index.ts';
import { api } from '../services/api.ts';
import { useNotifications } from '../context/NotificationContext.tsx';

interface CheckInOutModalProps {
  initialMode: 'checkin' | 'checkout';
  booking?: Booking | null;
  onClose: () => void;
  onCheckinSuccess: (msg: string) => void;
  onProceedToPayment: (checkoutData: any) => void;
}

export const CheckInOutModal: React.FC<CheckInOutModalProps> = ({
  initialMode,
  booking,
  onClose,
  onCheckinSuccess,
  onProceedToPayment
}) => {
  const { refreshNotifications } = useNotifications();
  const [mode, setMode] = useState<'checkin' | 'checkout'>(initialMode);
  const [bookingId, setBookingId] = useState<string>(booking?.id || '');
  const [vehicleNumber, setVehicleNumber] = useState<string>(booking?.vehicle_number || '');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (booking) {
      setBookingId(booking.id);
      setVehicleNumber(booking.vehicle_number);
      if (booking.status === 'active') {
        setMode('checkout');
      } else if (booking.status === 'confirmed') {
        setMode('checkin');
      }
    }
  }, [booking]);

  const handleCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingId.trim()) {
      setError('Please provide a valid Booking ID.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.checkinBooking(bookingId.trim().toUpperCase(), vehicleNumber.trim().toUpperCase());
      await refreshNotifications();
      onCheckinSuccess(`Vehicle ${res.vehicle_number} checked into Slot ${res.slot_number} at ${new Date(res.checkin_time).toLocaleTimeString()}`);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Check-in failed. Please verify booking status.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingId.trim()) {
      setError('Please enter an active Booking ID.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const checkoutCalc = await api.checkoutBooking(bookingId.trim().toUpperCase());
      onProceedToPayment(checkoutCalc);
    } catch (err: any) {
      setError(err.message || 'Checkout calculation failed. Ensure the vehicle is currently checked in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header with Mode Tabs */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${mode === 'checkin' ? 'bg-emerald-600' : 'bg-blue-600'}`}>
              {mode === 'checkin' ? <LogIn className="w-4 h-4 text-white" /> : <LogOut className="w-4 h-4 text-white" />}
            </div>
            <div>
              <h3 className="font-bold text-sm">
                Gate Terminal {mode === 'checkin' ? 'Entry Verification' : 'Exit & Settlement'}
              </h3>
              <p className="text-[11px] text-slate-300">
                Automated barrier gate check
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

        {/* Mode Selector Tabs */}
        <div className="grid grid-cols-2 p-1.5 bg-slate-100 border-b border-slate-200 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode('checkin');
              setError(null);
            }}
            className={`py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${mode === 'checkin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
          >
            <LogIn className="w-3.5 h-3.5 text-emerald-600" />
            Check-In (Entry)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('checkout');
              setError(null);
            }}
            className={`py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${mode === 'checkout' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
          >
            <LogOut className="w-3.5 h-3.5 text-blue-600" />
            Check-Out (Exit)
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={mode === 'checkin' ? handleCheckin : handleCheckout} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Booking ID Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Booking ID / Scan Code *
            </label>
            <div className="relative">
              <QrCode className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                placeholder="e.g. BK-1001 or BK-XXXX"
                value={bookingId}
                onChange={(e) => setBookingId(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs font-mono uppercase rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Found on your booking pass or confirmation notification.
            </p>
          </div>

          {/* Vehicle Number Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Vehicle Plate Verification
            </label>
            <div className="relative">
              <Car className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="e.g. KA-03-MJ-7821"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs font-mono uppercase rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Explanation Box */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
            {mode === 'checkin' ? (
              <p>
                Confirming check-in opens the barrier gate, switches the parking bay status to{' '}
                <strong className="text-rose-600 font-semibold">Occupied</strong> in the system, and starts the active parking clock.
              </p>
            ) : (
              <p>
                Checking out calculates actual parking duration, applies the hourly rate formula with partial hours rounded up, and opens the payment settlement screen.
              </p>
            )}
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-5 py-2 text-xs font-bold text-white rounded-lg transition-colors shadow-sm flex items-center gap-1.5 ${mode === 'checkin' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'}`}
            >
              {loading ? (
                'Processing...'
              ) : mode === 'checkin' ? (
                <>
                  <span>Confirm Check-In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <span>Calculate & Proceed to Payment</span>
                  <CreditCard className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
