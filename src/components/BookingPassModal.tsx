import React, { useRef } from 'react';
import {
  X,
  Printer,
  Download,
  CheckCircle2,
  Calendar,
  Clock,
  Car,
  MapPin,
  QrCode,
  ArrowRight,
  Crown,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { Booking } from '../types/index.ts';

interface BookingPassModalProps {
  booking: Booking | null;
  qrCodeUrl: string | null;
  onClose: () => void;
  onCheckinNow?: (booking: Booking) => void;
}

export const BookingPassModal: React.FC<BookingPassModalProps> = ({
  booking,
  qrCodeUrl,
  onClose,
  onCheckinNow
}) => {
  if (!booking) return null;

  const isVip = booking.parking_type === 'vip' || booking.id.startsWith('VIP');

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadQr = () => {
    if (!qrCodeUrl) return;

    // Create a temporary anchor element and trigger download
    const link = document.createElement('a');
    link.href = qrCodeUrl;
    link.download = `Parking-Pass-${booking.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className={`rounded-3xl shadow-2xl border w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150 ${isVip ? 'bg-[#121927] border-amber-500/40 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
        {/* Pass Header */}
        <div className={`px-6 py-4 flex items-center justify-between ${isVip ? 'bg-gradient-to-r from-amber-500/30 via-slate-900 to-amber-500/10 border-b border-amber-500/20 text-white' : 'bg-emerald-600 text-white'}`}>
          <div className="flex items-center gap-2.5">
            {isVip ? (
              <Crown className="w-6 h-6 text-amber-400" />
            ) : (
              <CheckCircle2 className="w-6 h-6 text-emerald-100" />
            )}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base leading-tight">
                  {isVip ? 'VIP Gate Pass' : 'Reservation Confirmed'}
                </h3>
                {isVip && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400/20 text-amber-300 border border-amber-400/40">
                    VIP
                  </span>
                )}
              </div>
              <p className={`text-xs font-mono ${isVip ? 'text-amber-300' : 'text-emerald-100'}`}>
                {booking.id}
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

        {/* Printable Pass Body */}
        <div className="p-6 text-center">
          {/* QR Code Container */}
          <div className={`inline-block p-3 rounded-2xl shadow-xs mb-4 border-2 border-dashed ${isVip ? 'bg-white border-amber-500/40' : 'bg-white border-slate-200'}`}>
            {qrCodeUrl ? (
              <img
                src={qrCodeUrl}
                alt={`QR Pass for ${booking.id}`}
                className="w-48 h-48 mx-auto object-contain rounded-lg"
              />
            ) : (
              <div className="w-48 h-48 flex items-center justify-center bg-slate-100 rounded-lg">
                <QrCode className="w-16 h-16 text-slate-400" />
              </div>
            )}
            <p className="text-[10px] font-mono mt-1 text-slate-500 font-bold uppercase tracking-wider">
              {isVip ? 'VIP Fast-Track Scanner Pass' : 'Scan at Entry Barrier'}
            </p>
          </div>

          {/* Bay & Vehicle Highlight */}
          <div className={`grid grid-cols-2 gap-3 p-3.5 rounded-2xl border text-left mb-4 ${isVip ? 'bg-[#0b101c] border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                Assigned Bay
              </span>
              <span className={`text-xl font-mono font-extrabold block ${isVip ? 'text-amber-400' : 'text-[#7957FF]'}`}>
                {booking.slot_number || 'Slot'}
              </span>
              <span className="text-[11px] text-slate-400 truncate block">
                {booking.area_name || (isVip ? 'VIP Ground Deck' : 'Parking Area')}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                Vehicle Plate
              </span>
              <span className={`text-base font-mono font-bold block truncate ${isVip ? 'text-white' : 'text-slate-900'}`}>
                {booking.vehicle_number}
              </span>
              <span className="text-[11px] text-slate-400 capitalize block">
                {booking.vehicle_type?.replace('_', ' ')}
              </span>
            </div>
          </div>

          {/* Time Schedule Details */}
          <div className={`space-y-1.5 text-xs text-left mb-5 ${isVip ? 'text-slate-300' : 'text-slate-600'}`}>
            <div className={`flex items-center justify-between py-1 border-b ${isVip ? 'border-slate-800' : 'border-slate-100'}`}>
              <span className="flex items-center gap-1.5 text-slate-400">
                <Clock className="w-3.5 h-3.5" /> Entry Window:
              </span>
              <span className={`font-semibold tabular-nums ${isVip ? 'text-white' : 'text-slate-900'}`}>
                {new Date(booking.start_time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
              </span>
            </div>
            <div className={`flex items-center justify-between py-1 border-b ${isVip ? 'border-slate-800' : 'border-slate-100'}`}>
              <span className="flex items-center gap-1.5 text-slate-400">
                <Clock className="w-3.5 h-3.5" /> Expected Exit:
              </span>
              <span className={`font-semibold tabular-nums ${isVip ? 'text-white' : 'text-slate-900'}`}>
                {new Date(booking.expected_end_time).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
              </span>
            </div>
            {booking.valet_requested === 1 && (
              <div className={`flex items-center justify-between py-1 border-b ${isVip ? 'border-slate-800 text-amber-300' : 'border-slate-100 text-amber-600'}`}>
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Valet Concierge:
                </span>
                <span className="font-semibold">Included (+₹100)</span>
              </div>
            )}
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-400">Estimated Cost:</span>
              <span className={`font-bold text-sm tabular-nums font-mono ${isVip ? 'text-amber-400' : 'text-emerald-600'}`}>
                ₹{booking.estimated_amount}
              </span>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex flex-col gap-2.5">
            {booking.status === 'confirmed' && onCheckinNow && (
              <button
                onClick={() => onCheckinNow(booking)}
                className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all ${isVip ? 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow-amber-500/20' : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'}`}
              >
                <span>Arrived at Gate Barrier? Check In Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleDownloadQr}
                className="py-2.5 px-3 rounded-xl border border-slate-600 hover:bg-slate-800 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                title="Save QR Code image to device"
              >
                <Download className="w-3.5 h-3.5 text-blue-400" />
                Download PNG
              </button>
              <button
                onClick={handlePrint}
                className="py-2.5 px-3 rounded-xl border border-slate-600 hover:bg-slate-800 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                title="Print parking pass"
              >
                <Printer className="w-3.5 h-3.5 text-slate-400" />
                Print Pass
              </button>
            </div>

            <button
              onClick={onClose}
              className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
