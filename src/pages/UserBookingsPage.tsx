import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Car,
  QrCode,
  Receipt,
  AlertCircle,
  CheckCircle2,
  XCircle,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  Filter
} from 'lucide-react';
import { Booking, Payment } from '../types/index.ts';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';

interface UserBookingsPageProps {
  onViewPass: (booking: Booking) => void;
  onOpenCheckinCheckout: (mode: 'checkin' | 'checkout', booking?: Booking) => void;
  onViewReceipt: (receipt: Payment) => void;
}

export const UserBookingsPage: React.FC<UserBookingsPageProps> = ({
  onViewPass,
  onOpenCheckinCheckout,
  onViewReceipt
}) => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [cancelLoadingId, setCancelLoadingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadBookings = async () => {
    try {
      const data = await api.getBookings({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: search.trim() || undefined
      });
      setBookings(data);
    } catch (err: any) {
      console.error('Failed to load bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadBookings();
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!window.confirm('Are you sure you want to cancel this reservation?')) {
      return;
    }

    setCancelLoadingId(bookingId);
    setMsg(null);
    try {
      const res = await api.cancelBooking(bookingId);
      setMsg({ type: 'success', text: res.message });
      await loadBookings();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Failed to cancel reservation.' });
    } finally {
      setCancelLoadingId(null);
    }
  };

  const handleFetchReceipt = async (bookingId: string) => {
    try {
      const data = await api.getBookingById(bookingId);
      if (data.payment) {
        onViewReceipt(data.payment);
      } else {
        alert('Payment record is still pending for this booking.');
      }
    } catch (err: any) {
      alert('Could not retrieve payment invoice.');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return (
          <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
            CONFIRMED
          </span>
        );
      case 'active':
        return (
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
            ACTIVE PARKED
          </span>
        );
      case 'completed':
        return (
          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold">
            COMPLETED
          </span>
        );
      case 'cancelled':
      default:
        return (
          <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
            CANCELLED
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            My Parking Reservations & Passes
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View booking passes, QR codes, receipts, and cancel eligible future reservations
          </p>
        </div>

        <button
          onClick={loadBookings}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 shadow-xs self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
          Refresh
        </button>
      </div>

      {msg && (
        <div className={`p-4 rounded-xl text-xs flex items-center gap-2 border ${msg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {['all', 'confirmed', 'active', 'completed', 'cancelled'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${statusFilter === st ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:text-slate-900'}`}
            >
              {st}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search booking ID or slot..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </form>
      </div>

      {/* Bookings List Cards */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-500 bg-white rounded-2xl border border-slate-200">
          Loading reservations...
        </div>
      ) : bookings.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-slate-200">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-800">No Reservations Found</h3>
          <p className="text-xs text-slate-500 mt-1">
            You don't have any bookings matching this filter.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <div
              key={booking.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              {/* Left Details */}
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center font-mono font-bold text-lg shrink-0">
                  {booking.slot_number}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {booking.id}
                    </span>
                    {getStatusBadge(booking.status)}
                    <span className="text-[11px] text-slate-400">·</span>
                    <span className="text-[11px] font-mono text-slate-600 font-semibold">
                      {booking.vehicle_number}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 mt-1">
                    Bay {booking.slot_number} · {booking.area_name}
                  </h3>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1.5">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      Entry: <strong className="font-semibold text-slate-700">{new Date(booking.start_time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</strong>
                    </span>
                    <span>·</span>
                    <span>
                      Exit: <strong className="font-semibold text-slate-700">{new Date(booking.expected_end_time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Pricing & Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                <div className="text-left sm:text-right">
                  <span className="text-[10px] text-slate-400 block uppercase">
                    {booking.status === 'completed' ? 'Final Settled' : 'Estimated Tariff'}
                  </span>
                  <span className="text-lg font-mono font-extrabold text-blue-600 tabular-nums">
                    ₹{booking.final_amount ?? booking.estimated_amount}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Show QR Pass */}
                  <button
                    onClick={() => onViewPass(booking)}
                    className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium flex items-center gap-1 transition-colors"
                    title="View QR Code Entry Pass"
                  >
                    <QrCode className="w-4 h-4 text-blue-600" />
                    <span className="hidden sm:inline">Pass</span>
                  </button>

                  {/* Actions depending on status */}
                  {booking.status === 'confirmed' && (
                    <>
                      <button
                        onClick={() => onOpenCheckinCheckout('checkin', booking)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 transition-colors"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        Check-In
                      </button>

                      <button
                        onClick={() => handleCancelBooking(booking.id)}
                        disabled={cancelLoadingId === booking.id}
                        className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition-colors"
                      >
                        {cancelLoadingId === booking.id ? 'Cancelling...' : 'Cancel'}
                      </button>
                    </>
                  )}

                  {booking.status === 'active' && (
                    <button
                      onClick={() => onOpenCheckinCheckout('checkout', booking)}
                      className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 transition-colors shadow-xs"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Check-Out
                    </button>
                  )}

                  {booking.status === 'completed' && (
                    <button
                      onClick={() => handleFetchReceipt(booking.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Receipt className="w-3.5 h-3.5 text-slate-600" />
                      Invoice
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
