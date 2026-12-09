import React from 'react';
import {
  X,
  Printer,
  CheckCircle2,
  Calendar,
  Clock,
  Car,
  Receipt,
  Download,
  Share2
} from 'lucide-react';
import { Payment } from '../types/index.ts';

interface ReceiptModalProps {
  receipt: Payment | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ receipt, onClose }) => {
  if (!receipt) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Receipt Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Receipt className="w-5 h-5 text-blue-400" />
            <div>
              <h3 className="font-bold text-sm leading-tight">
                Official Parking Tax Invoice
              </h3>
              <p className="text-[10px] text-slate-300 font-mono">
                Ref: {receipt.transaction_ref}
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

        {/* Invoice Body */}
        <div className="p-6 text-slate-800 text-xs">
          {/* Company / Facility Info */}
          <div className="text-center pb-4 border-b border-dashed border-slate-200">
            <h4 className="font-extrabold text-base tracking-tight text-slate-900">
              SMART PARKING SYSTEM
            </h4>
            <p className="text-[11px] text-slate-500">
              Central Automated Terminal · GSTIN: 29AABCS1429B1Z8
            </p>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] mt-2">
              <CheckCircle2 className="w-3.5 h-3.5" /> PAID & SETTLED
            </div>
          </div>

          {/* Details Table */}
          <div className="py-4 space-y-2 border-b border-dashed border-slate-200">
            <div className="flex justify-between">
              <span className="text-slate-500">Booking ID:</span>
              <span className="font-mono font-bold text-slate-900">{receipt.booking_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Vehicle Number:</span>
              <span className="font-mono font-bold text-slate-900">{receipt.vehicle_number || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Slot Assigned:</span>
              <span className="font-bold text-blue-600 font-mono">{receipt.slot_number || 'Slot'} ({receipt.area_name || 'Main'})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Paid Timestamp:</span>
              <span className="font-medium text-slate-900 tabular-nums">
                {new Date(receipt.paid_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Channel:</span>
              <span className="font-semibold uppercase text-slate-800">{receipt.payment_method.replace('_', ' ')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Transaction ID:</span>
              <span className="font-mono text-[11px] text-slate-700">{receipt.transaction_ref}</span>
            </div>
          </div>

          {/* Itemized Total */}
          <div className="py-4 border-b border-slate-200">
            <div className="flex justify-between text-slate-600 mb-1">
              <span>Parking Tariff Charges:</span>
              <span className="font-mono tabular-nums">₹{(receipt.amount * 0.82).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600 mb-2">
              <span>GST (18% inclusive):</span>
              <span className="font-mono tabular-nums">₹{(receipt.amount * 0.18).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-200">
              <span>Grand Total Settled:</span>
              <span className="text-base text-blue-600 tabular-nums">₹{receipt.amount}</span>
            </div>
          </div>

          {/* Bottom Footer Note */}
          <div className="pt-4 text-center text-[10px] text-slate-400">
            <p>Thank you for choosing Smart Parking.</p>
            <p>This is a computer-generated tax invoice. Barrier gate automatically opens.</p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 mt-5">
            <button
              onClick={handlePrint}
              className="flex-1 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="py-2 px-4 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
