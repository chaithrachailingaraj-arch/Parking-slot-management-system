import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Search,
  Filter,
  RefreshCw,
  QrCode,
  Receipt,
  LogIn,
  LogOut,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Scan,
  Crown,
  Sparkles
} from 'lucide-react';
import { Booking, Payment } from '../types/index.ts';
import { api } from '../services/api.ts';

interface AdminBookingsPageProps {
  onViewPass: (booking: Booking) => void;
  onOpenCheckinCheckout: (mode: 'checkin' | 'checkout', booking?: Booking) => void;
  onViewReceipt: (receipt: Payment) => void;
}

export const AdminBookingsPage: React.FC<AdminBookingsPageProps> = ({
  onViewPass,
  onOpenCheckinCheckout,
  onViewReceipt
}) => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [parkingTypeFilter, setParkingTypeFilter] = useState('all');

  // Staff QR Scanner / Verifier State
  const [scanBookingId, setScanBookingId] = useState('');
  const [scanVehicleNumber, setScanVehicleNumber] = useState('');
  const [scanLoading, setScanLoading] = useState(false);
  const [scanResult, setScanResult] = useState<{ success: boolean; message: string; booking?: Booking } | null>(null);

  const loadBookings = async () => {
    try {
      const data = await api.getBookings({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        parking_type: parkingTypeFilter !== 'all' ? parkingTypeFilter : undefined,
        search: searchTerm.trim() || undefined
      });
      setBookings(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [statusFilter, parkingTypeFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadBookings();
  };

  const handleFetchReceipt = async (bookingId: string) => {
    try {
      const data = await api.getBookingById(bookingId);
      if (data.payment) {
        onViewReceipt(data.payment);
      } else {
        alert('Payment record not found or still pending.');
      }
    } catch (err) {
      alert('Failed to retrieve tax receipt.');
    }
  };

  const handleVerifyQr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanBookingId.trim()) return;

    setScanLoading(true);
    setScanResult(null);

    try {
      const res = await api.verifyQrCode(scanBookingId.trim(), scanVehicleNumber.trim() || undefined);
      setScanResult({
        success: true,
        message: res.message,
        booking: res.booking
      });
      loadBookings();
      setScanBookingId('');
      setScanVehicleNumber('');
    } catch (err: any) {
      setScanResult({
        success: false,
        message: err.message || 'Verification failed.'
      });
    } finally {
      setScanLoading(false);
    }
  };

  const handleQuickVerify = async (booking: Booking) => {
    setScanBookingId(booking.id);
    setScanVehicleNumber(booking.vehicle_number);
    setScanLoading(true);
    setScanResult(null);

    try {
      const res = await api.verifyQrCode(booking.id, booking.vehicle_number);
      setScanResult({
        success: true,
        message: res.message,
        booking: res.booking
      });
      loadBookings();
    } catch (err: any) {
      setScanResult({
        success: false,
        message: err.message || 'Verification failed.'
      });
    } finally {
      setScanLoading(false);
    }
  };

  const getStatusBadge = (status: string, parkingType?: string) => {
    switch (status) {
      case 'confirmed':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
            CONFIRMED
          </span>
        );
      case 'active':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            ACTIVE PARKED
          </span>
        );
      case 'completed':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
            COMPLETED
          </span>
        );
      case 'cancelled':
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            CANCELLED
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Facility Reservation Ledger & Gate Controls
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit log of all Standard & VIP reservations, automated QR gate verification, and billing
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.open(api.exportCsvUrl('bookings'), '_blank')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors shadow-xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Export CSV
          </button>
          <button
            onClick={loadBookings}
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
            title="Refresh bookings"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Staff Gate QR Code Scanner / Verification Widget */}
      <div className="bg-[#101828] text-white p-5 rounded-2xl border border-slate-800 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#7957FF] text-white flex items-center justify-center">
              <Scan className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Entry Gate QR Code Barrier Verifier
              </h2>
              <p className="text-[11px] text-slate-400">
                Staff scanner interface: validates cryptographic booking tokens, opens barrier, and blocks duplicate QR entries
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleVerifyQr} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            required
            placeholder="Scan or enter Booking ID (e.g. VIP-BK-...)"
            value={scanBookingId}
            onChange={(e) => setScanBookingId(e.target.value)}
            className="px-3 py-2 bg-[#0e1626] border border-slate-700 rounded-xl text-white font-mono text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#7957FF]"
          />
          <input
            type="text"
            placeholder="Vehicle Plate (Optional override)"
            value={scanVehicleNumber}
            onChange={(e) => setScanVehicleNumber(e.target.value)}
            className="px-3 py-2 bg-[#0e1626] border border-slate-700 rounded-xl text-white font-mono uppercase text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#7957FF]"
          />
          <button
            type="submit"
            disabled={scanLoading}
            className="px-4 py-2 bg-[#7957FF] hover:bg-[#6844f5] text-white text-xs font-bold rounded-xl transition-colors shadow-md flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4" />
            {scanLoading ? 'Verifying QR...' : 'Verify Pass & Open Barrier'}
          </button>
        </form>

        {scanResult && (
          <div className={`mt-3 p-3 rounded-xl text-xs flex items-start gap-2.5 ${scanResult.success ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border border-rose-500/30 text-rose-300'}`}>
            {scanResult.success ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            )}
            <div className="flex-1">
              <span className="font-semibold block">{scanResult.message}</span>
              {scanResult.booking && (
                <div className="text-[11px] text-slate-300 mt-1 flex flex-wrap items-center gap-3">
                  <span>Bay: <strong className="font-mono text-white">{scanResult.booking.slot_number}</strong></span>
                  <span>·</span>
                  <span>Vehicle: <strong className="font-mono text-white">{scanResult.booking.vehicle_number}</strong></span>
                  <span>·</span>
                  <span>Type: <strong className="capitalize text-white">{scanResult.booking.parking_type}</strong></span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {['all', 'confirmed', 'active', 'completed', 'cancelled'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors ${statusFilter === st ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'}`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Standard vs VIP Parking Type filter */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
            <button
              onClick={() => setParkingTypeFilter('all')}
              className={`px-2.5 py-1 rounded-md transition-colors ${parkingTypeFilter === 'all' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600'}`}
            >
              All Types
            </button>
            <button
              onClick={() => setParkingTypeFilter('standard')}
              className={`px-2.5 py-1 rounded-md transition-colors ${parkingTypeFilter === 'standard' ? 'bg-white text-blue-700 shadow-xs font-bold' : 'text-slate-600'}`}
            >
              Standard
            </button>
            <button
              onClick={() => setParkingTypeFilter('vip')}
              className={`px-2.5 py-1 rounded-md transition-colors ${parkingTypeFilter === 'vip' ? 'bg-amber-400 text-slate-950 shadow-xs font-bold' : 'text-slate-600'}`}
            >
              ★ VIP
            </button>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search booking ID, vehicle plate, customer..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </form>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Booking ID</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Bay & Area</th>
                <th className="py-3 px-4 font-semibold">Vehicle</th>
                <th className="py-3 px-4 font-semibold">Schedule Time</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Tariff (₹)</th>
                <th className="py-3 px-4 font-semibold text-right">Gate Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No bookings found in database matching criteria.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {b.id}
                    </td>
                    <td className="py-3 px-4">
                      {b.parking_type === 'vip' ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-400/20 text-amber-700 border border-amber-300 flex items-center gap-1 w-fit">
                          <Crown className="w-3 h-3 text-amber-500" /> VIP
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-500 font-medium">Standard</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 block">{b.user_name || 'Driver'}</span>
                      <span className="text-[11px] text-slate-400">{b.user_email}</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-blue-600">
                      {b.slot_number} <span className="text-slate-500 font-normal font-sans text-[11px]">({b.area_name?.split(' ')[0]})</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                      {b.vehicle_number}
                    </td>
                    <td className="py-3 px-4 text-slate-600 tabular-nums">
                      <div>In: {new Date(b.start_time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</div>
                      <div className="text-[11px] text-slate-400">Out: {new Date(b.expected_end_time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</div>
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(b.status, b.parking_type)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums text-sm">
                      ₹{b.final_amount ?? b.estimated_amount}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onViewPass(b)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-blue-600 transition-colors"
                          title="View QR Code"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>

                        {b.status === 'confirmed' && (
                          <button
                            onClick={() => handleQuickVerify(b)}
                            className="px-2.5 py-1 rounded-lg bg-[#7957FF] hover:bg-[#6844f5] text-white font-bold text-[11px] flex items-center gap-1 transition-colors"
                            title="Verify QR pass and open gate barrier"
                          >
                            <ShieldCheck className="w-3 h-3" />
                            Verify Entry
                          </button>
                        )}

                        {b.status === 'active' && (
                          <button
                            onClick={() => onOpenCheckinCheckout('checkout', b)}
                            className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] flex items-center gap-1 transition-colors"
                          >
                            <LogOut className="w-3 h-3" />
                            Checkout
                          </button>
                        )}

                        {b.status === 'completed' && (
                          <button
                            onClick={() => handleFetchReceipt(b.id)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-emerald-600 transition-colors"
                            title="View tax invoice receipt"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                          </button>
                        )}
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
