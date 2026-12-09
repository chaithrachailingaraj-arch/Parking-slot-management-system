import React, { useState } from 'react';
import {
  X,
  CreditCard,
  QrCode,
  Banknote,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  Building,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { Payment } from '../types/index.ts';
import { api } from '../services/api.ts';
import { useNotifications } from '../context/NotificationContext.tsx';

interface PaymentModalProps {
  checkoutData: {
    booking_id: string;
    slot_number: string;
    vehicle_number: string;
    parking_type?: string;
    checkin_time: string;
    checkout_time: string;
    duration_minutes: number;
    billed_hours: number;
    hourly_rate: number;
    base_amount?: number;
    valet_fee?: number;
    final_amount: number;
  };
  onClose: () => void;
  onPaymentSuccess: (receipt: Payment) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  checkoutData,
  onClose,
  onPaymentSuccess
}) => {
  const { refreshNotifications } = useNotifications();

  const [method, setMethod] = useState<'upi' | 'card' | 'net_banking' | 'cash'>('upi');
  const [loading, setLoading] = useState<boolean>(false);
  const [processingStep, setProcessingStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [simulateFailure, setSimulateFailure] = useState<boolean>(false);

  // Form states for test card
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8892');
  const [cardHolder, setCardHolder] = useState('PRIYA SHARMA');
  const [cardExpiry, setCardExpiry] = useState('08/29');
  const [cardCvv, setCardCvv] = useState('321');

  // Form state for net banking
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  const handlePay = async () => {
    setLoading(true);
    setError(null);

    // Realistic processing animation steps
    setProcessingStep('Connecting to Banking Gateway (256-bit SSL)...');
    await new Promise((r) => setTimeout(r, 600));

    setProcessingStep('Authorizing Transaction with Issuing Bank...');
    await new Promise((r) => setTimeout(r, 700));

    try {
      const res = await api.processPayment({
        booking_id: checkoutData.booking_id,
        amount: checkoutData.final_amount,
        payment_method: method,
        simulate_failure: simulateFailure
      });

      setProcessingStep('Payment Settled! Generating Official Tax Receipt...');
      await new Promise((r) => setTimeout(r, 400));

      await refreshNotifications();
      onPaymentSuccess(res.payment);
    } catch (err: any) {
      setError(err.message || 'Payment processing failed. Please try again.');
    } finally {
      setLoading(false);
      setProcessingStep(null);
    }
  };

  const isVip = checkoutData.parking_type === 'vip' || checkoutData.booking_id.startsWith('VIP');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className={`px-6 py-4 text-white flex items-center justify-between ${isVip ? 'bg-gradient-to-r from-amber-600 via-slate-900 to-amber-700' : 'bg-slate-900'}`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isVip ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-[#7957FF] text-white'}`}>
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base leading-tight">
                  {isVip ? 'VIP Executive Fee Settlement' : 'Parking Fee Settlement'}
                </h3>
                {isVip && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-slate-950">
                    VIP
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 font-mono">
                Booking: {checkoutData.booking_id} · Slot {checkoutData.slot_number}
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

        {/* Itemized Duration & Tariff Breakdown */}
        <div className="p-5 bg-slate-50 border-b border-slate-200">
          <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 mb-3">
            <div>
              <span className="text-[10px] text-slate-400 block uppercase">Vehicle Plate</span>
              <span className="font-mono font-bold text-slate-900">{checkoutData.vehicle_number}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block uppercase">Elapsed Time</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {checkoutData.duration_minutes} mins ({checkoutData.billed_hours} hr billed)
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block uppercase">Base Tariff</span>
              <span className="font-semibold text-slate-900 tabular-nums">₹{checkoutData.hourly_rate} / hr</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block uppercase">Calculation Mode</span>
              <span className="font-semibold text-slate-900">Ceil(Duration) × Rate</span>
            </div>
          </div>

          {checkoutData.valet_fee && checkoutData.valet_fee > 0 ? (
            <div className="flex items-center justify-between text-xs text-amber-700 py-1.5 border-t border-slate-200">
              <span className="flex items-center gap-1 font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Valet Concierge Surcharge:
              </span>
              <span className="font-bold font-mono">+₹{checkoutData.valet_fee}</span>
            </div>
          ) : null}

          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            <div>
              <span className="text-xs font-bold text-slate-900 block">Total Due</span>
              <span className="text-[10px] text-slate-500">Taxes & Smart Parking Surcharge Included</span>
            </div>
            <span className="text-2xl font-extrabold text-[#7957FF] tabular-nums font-mono">
              ₹{checkoutData.final_amount}
            </span>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {processingStep && (
            <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-2xl flex items-center gap-3 text-xs text-indigo-900 animate-pulse">
              <RotateCcw className="w-4 h-4 text-[#7957FF] animate-spin shrink-0" />
              <span className="font-semibold">{processingStep}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-2">
              Select Payment Method
            </label>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setMethod('upi')}
                className={`p-2.5 rounded-xl border text-center transition-all ${method === 'upi' ? 'border-[#7957FF] bg-purple-50 ring-2 ring-[#7957FF]/20 text-[#7957FF]' : 'border-slate-200 hover:bg-slate-50 text-slate-700'}`}
              >
                <QrCode className="w-5 h-5 mx-auto mb-1 text-[#7957FF]" />
                <span className="text-xs font-bold block">UPI / QR</span>
              </button>

              <button
                type="button"
                onClick={() => setMethod('card')}
                className={`p-2.5 rounded-xl border text-center transition-all ${method === 'card' ? 'border-[#7957FF] bg-purple-50 ring-2 ring-[#7957FF]/20 text-[#7957FF]' : 'border-slate-200 hover:bg-slate-50 text-slate-700'}`}
              >
                <CreditCard className="w-5 h-5 mx-auto mb-1 text-blue-600" />
                <span className="text-xs font-bold block">Card</span>
              </button>

              <button
                type="button"
                onClick={() => setMethod('net_banking')}
                className={`p-2.5 rounded-xl border text-center transition-all ${method === 'net_banking' ? 'border-[#7957FF] bg-purple-50 ring-2 ring-[#7957FF]/20 text-[#7957FF]' : 'border-slate-200 hover:bg-slate-50 text-slate-700'}`}
              >
                <Building className="w-5 h-5 mx-auto mb-1 text-indigo-600" />
                <span className="text-xs font-bold block">Net Banking</span>
              </button>

              <button
                type="button"
                onClick={() => setMethod('cash')}
                className={`p-2.5 rounded-xl border text-center transition-all ${method === 'cash' ? 'border-[#7957FF] bg-purple-50 ring-2 ring-[#7957FF]/20 text-[#7957FF]' : 'border-slate-200 hover:bg-slate-50 text-slate-700'}`}
              >
                <Banknote className="w-5 h-5 mx-auto mb-1 text-emerald-600" />
                <span className="text-xs font-bold block">Cash</span>
              </button>
            </div>
          </div>

          {/* Method Content */}
          {method === 'upi' && (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center">
              <div className="w-32 h-32 mx-auto bg-white p-2 rounded-2xl border border-slate-200 shadow-xs mb-2 flex items-center justify-center">
                <div className="text-center font-mono text-[9px] text-slate-600">
                  <QrCode className="w-20 h-20 mx-auto text-slate-900" />
                  <span className="mt-1 block">UPI: park@smartbank</span>
                </div>
              </div>
              <p className="text-xs font-bold text-slate-900">
                Scan with GPay, PhonePe, Paytm, or BHIM to pay ₹{checkoutData.final_amount}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Dynamic VPA: park.{checkoutData.booking_id.toLowerCase()}@icici
              </p>
            </div>
          )}

          {method === 'card' && (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5 text-xs">
              <div className="flex items-center justify-between text-[11px] pb-1 border-b border-slate-200">
                <span className="font-semibold text-slate-700">Sandbox Payment Gateway</span>
                <span className="text-emerald-600 font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> 256-Bit SSL
                </span>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Card Number</label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-3 py-1.5 font-mono text-xs rounded-lg border border-slate-300 bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Cardholder Name</label>
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    className="w-full px-3 py-1.5 font-mono text-xs rounded-lg border border-slate-300 bg-white uppercase"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Expiry</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full px-2 py-1.5 font-mono text-xs rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">CVV</label>
                    <input
                      type="password"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full px-2 py-1.5 font-mono text-xs rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {method === 'net_banking' && (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
              <label className="block font-semibold text-slate-700">Choose Bank</label>
              <select
                value={selectedBank}
                onChange={(e) => setSelectedBank(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
              >
                <option value="HDFC Bank">HDFC Bank</option>
                <option value="State Bank of India">State Bank of India (SBI)</option>
                <option value="ICICI Bank">ICICI Bank</option>
                <option value="Axis Bank">Axis Bank</option>
                <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                <option value="Punjab National Bank">Punjab National Bank</option>
              </select>
              <p className="text-[11px] text-slate-500">
                You will be redirected to simulated banking portal for 2-factor OTP verification.
              </p>
            </div>
          )}

          {method === 'cash' && (
            <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-200 text-xs text-emerald-800">
              <div className="flex items-center gap-2 font-bold mb-1">
                <Banknote className="w-4 h-4 text-emerald-600" />
                <span>Cash Payment at Exit Barrier</span>
              </div>
              <p className="text-emerald-700">
                Hand ₹{checkoutData.final_amount} to the automated attendant or gate operator. A digitally stamped tax receipt will be issued instantly upon barrier lift.
              </p>
            </div>
          )}

          {/* Test Option: Simulate Failure Checkbox */}
          <div className="pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none text-[11px] text-slate-500">
              <input
                type="checkbox"
                checked={simulateFailure}
                onChange={(e) => setSimulateFailure(e.target.checked)}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-500 w-3.5 h-3.5"
              />
              <span>Simulate Payment Failure (tests card decline & recovery handling)</span>
            </label>
          </div>

          {/* Submit Action */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handlePay}
              disabled={loading}
              className="px-6 py-2.5 text-xs font-bold text-white bg-[#7957FF] hover:bg-[#6844f5] rounded-xl transition-all shadow-md flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                'Processing Settlement...'
              ) : (
                <>
                  <span>Pay ₹{checkoutData.final_amount} & Open Exit Barrier</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
