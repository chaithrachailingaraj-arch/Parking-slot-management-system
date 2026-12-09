import React, { useState, useEffect } from 'react';
import {
  Car,
  Zap,
  Bike,
  Save,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Coins
} from 'lucide-react';
import { ParkingRate } from '../types/index.ts';
import { api } from '../services/api.ts';

export const AdminRatesPage: React.FC = () => {
  const [rates, setRates] = useState<ParkingRate[]>([]);
  const [rate2w, setRate2w] = useState<number>(10);
  const [rate4w, setRate4w] = useState<number>(20);
  const [rateEv, setRateEv] = useState<number>(15);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadRates = async () => {
    try {
      const data = await api.getRates();
      setRates(data);
      data.forEach((r) => {
        if (r.vehicle_type === 'two_wheeler') setRate2w(r.rate_per_hour);
        if (r.vehicle_type === 'four_wheeler') setRate4w(r.rate_per_hour);
        if (r.vehicle_type === 'electric_vehicle') setRateEv(r.rate_per_hour);
      });
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadRates();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);

    try {
      const res = await api.updateRates([
        { vehicle_type: 'two_wheeler', rate_per_hour: Number(rate2w) },
        { vehicle_type: 'four_wheeler', rate_per_hour: Number(rate4w) },
        { vehicle_type: 'electric_vehicle', rate_per_hour: Number(rateEv) }
      ]);
      setMsg({ type: 'success', text: res.message });
      await loadRates();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Failed to update tariffs.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Hourly Tariff & Parking Charges Management
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Modify hourly parking tariffs. Changes synchronize instantly to entry booths, driver booking calculations, and barrier gates.
        </p>
      </div>

      {msg && (
        <div className={`p-4 rounded-xl text-xs flex items-center gap-2 border ${msg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Two-Wheeler Rate */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <Bike className="w-4 h-4 text-purple-600" />
              <span>Two-Wheelers</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Motorcycles, scooters, and mopeds in Area C.
            </p>
            <div className="pt-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Rate (₹ per hour)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono">₹</span>
                <input
                  type="number"
                  min="1"
                  required
                  value={rate2w}
                  onChange={(e) => setRate2w(Number(e.target.value))}
                  className="w-full pl-7 pr-3 py-2 font-mono font-bold text-slate-900 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Four-Wheeler Rate */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <Car className="w-4 h-4 text-blue-600" />
              <span>Four-Wheelers</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Sedans, hatchbacks, and SUVs across Area A & B.
            </p>
            <div className="pt-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Rate (₹ per hour)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono">₹</span>
                <input
                  type="number"
                  min="1"
                  required
                  value={rate4w}
                  onChange={(e) => setRate4w(Number(e.target.value))}
                  className="w-full pl-7 pr-3 py-2 font-mono font-bold text-slate-900 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* EV Rate */}
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/30 space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <Zap className="w-4 h-4 text-emerald-600" />
              <span>Electric Vehicles (EV)</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Area B dedicated charging bays with 22kW AC.
            </p>
            <div className="pt-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Rate (₹ per hour)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono">₹</span>
                <input
                  type="number"
                  min="1"
                  required
                  value={rateEv}
                  onChange={(e) => setRateEv(Number(e.target.value))}
                  className="w-full pl-7 pr-3 py-2 font-mono font-bold text-slate-900 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
          <p className="font-semibold text-slate-800 mb-1">Tariff Billing Policy Formula:</p>
          <p>
            Total Fee = Parking Duration × Hourly Rate. Partial hours are rounded up to the next full hour with a minimum billable duration of 1 hour.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? 'Saving Rates...' : 'Save & Propagate Rates'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
