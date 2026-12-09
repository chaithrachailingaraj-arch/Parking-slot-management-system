import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Calendar,
  FileSpreadsheet,
  RefreshCw,
  Award,
  Layers,
  Activity
} from 'lucide-react';
import { api } from '../services/api.ts';
import { AnalyticsCharts } from '../components/AnalyticsCharts.tsx';

export const AdminAnalyticsPage: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const data = await api.getAdminAnalytics();
      setAnalyticsData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Facility Analytics & Revenue Intelligence
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Dynamic database visualizations of daily bookings, peak arrival hours, vehicle distributions, and slot occupancy
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.open(api.exportCsvUrl('payments'), '_blank')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors shadow-xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Export Revenue CSV
          </button>
          <button
            onClick={loadData}
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
            title="Refresh analytics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-500 bg-white rounded-2xl border border-slate-200">
          Generating dynamic database charts...
        </div>
      ) : (
        <AnalyticsCharts data={analyticsData} />
      )}
    </div>
  );
};
