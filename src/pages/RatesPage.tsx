import React, { useState, useEffect } from 'react';
import {
  Car,
  Zap,
  Bike,
  Calculator,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight
} from 'lucide-react';
import { ParkingRate } from '../types/index.ts';
import { api } from '../services/api.ts';

interface RatesPageProps {
  onNavigateToBooking: () => void;
}

export const RatesPage: React.FC<RatesPageProps> = ({ onNavigateToBooking }) => {
  const [rates, setRates] = useState<ParkingRate[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState('four_wheeler');
  const [calcHours, setCalcHours] = useState(2);

  useEffect(() => {
    async function loadRates() {
      try {
        const data = await api.getRates();
        setRates(data);
      } catch (err) {
        console.error(err);
      }
    }
    loadRates();
  }, []);

  const getRate = (type: string) => {
    const found = rates.find(r => r.vehicle_type === type);
    if (found) return found.rate_per_hour;
    return type === 'two_wheeler' ? 10 : type === 'electric_vehicle' ? 15 : 20;
  };

  const selectedRate = getRate(selectedVehicle);
  const estimatedCost = calcHours * selectedRate;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
          Standard Parking Tariffs & Cost Calculator
        </h1>
        <p className="text-xs text-slate-500 mt-2">
          Transparent rates across all multi-level automated bays. Rounding up partial hours to the next full hour with a 1-hour minimum billable charge.
        </p>
      </div>

      {/* 3 Rate Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
              <Bike className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-900">Two-Wheelers</h3>
            <p className="text-xs text-slate-500 mt-1">
              Motorcycles, scooters & mopeds in shaded Area C bays.
            </p>
            <div className="text-3xl font-mono font-extrabold text-slate-900 mt-4">
              ₹{getRate('two_wheeler')} <span className="text-xs font-normal text-slate-500">/ hour</span>
            </div>
          </div>
          <ul className="text-xs text-slate-600 space-y-2 mt-6 pt-4 border-t border-slate-100">
            <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Ground level direct ramp access</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> 24/7 CCTV security surveillance</li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl border-2 border-blue-500 p-6 shadow-md relative flex flex-col justify-between">
          <div className="absolute -top-3 right-6 bg-blue-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
            Most Popular
          </div>
          <div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <Car className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-900">Four-Wheelers</h3>
            <p className="text-xs text-slate-500 mt-1">
              Hatchbacks, sedans, and SUVs in Area A & B multi-deck floors.
            </p>
            <div className="text-3xl font-mono font-extrabold text-blue-600 mt-4">
              ₹{getRate('four_wheeler')} <span className="text-xs font-normal text-slate-500">/ hour</span>
            </div>
          </div>
          <ul className="text-xs text-slate-600 space-y-2 mt-6 pt-4 border-t border-slate-100">
            <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Automated barrier check-in</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Wide bays with guidance LED indicators</li>
          </ul>
        </div>

        <div className="bg-white rounded-2xl border border-emerald-500/50 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-900">Electric Vehicles</h3>
            <p className="text-xs text-slate-500 mt-1">
              Area B EV Eco Hub with integrated Level-2 22kW fast charging.
            </p>
            <div className="text-3xl font-mono font-extrabold text-emerald-600 mt-4">
              ₹{getRate('electric_vehicle')} <span className="text-xs font-normal text-slate-500">/ hour</span>
            </div>
          </div>
          <ul className="text-xs text-slate-600 space-y-2 mt-6 pt-4 border-t border-slate-100">
            <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> AC fast charging port access</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Subsidized green energy tariff</li>
          </ul>
        </div>
      </div>

      {/* Interactive Tariff Calculator */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-2.5 mb-6">
          <Calculator className="w-5 h-5 text-blue-400" />
          <h2 className="text-lg font-bold">Interactive Parking Fee Estimator</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Select Vehicle Category
            </label>
            <select
              value={selectedVehicle}
              onChange={(e) => setSelectedVehicle(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="four_wheeler">Four-Wheeler (₹{getRate('four_wheeler')}/hr)</option>
              <option value="electric_vehicle">Electric Vehicle (₹{getRate('electric_vehicle')}/hr)</option>
              <option value="two_wheeler">Two-Wheeler (₹{getRate('two_wheeler')}/hr)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Estimated Duration ({calcHours} Hours)
            </label>
            <input
              type="range"
              min="1"
              max="24"
              value={calcHours}
              onChange={(e) => setCalcHours(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>1 hr</span>
              <span>12 hrs</span>
              <span>24 hrs</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-800 border border-slate-700 text-center md:text-right">
            <span className="text-[11px] text-slate-400 block uppercase">Estimated Total Due</span>
            <span className="text-3xl font-mono font-extrabold text-blue-400 tabular-nums">
              ₹{estimatedCost}
            </span>
            <button
              onClick={onNavigateToBooking}
              className="mt-3 px-4 py-2 w-full md:w-auto rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <span>Book Slot Now</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
