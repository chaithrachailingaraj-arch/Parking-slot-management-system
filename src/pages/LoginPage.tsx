import React, { useState } from 'react';
import {
  Mail,
  Lock,
  Car,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Crown,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

interface LoginPageProps {
  onNavigate: (tab: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate }) => {
  const { login, isAdmin } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await login(email.trim(), password);
      // Redirect based on role
      if (res?.role === 'admin') {
        onNavigate('admin-dashboard');
      } else {
        onNavigate('user-dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (type: 'user' | 'vip') => {
    setError(null);
    if (type === 'vip') {
      setEmail('priya@example.com');
      setPassword('user123');
    } else {
      setEmail('rajesh@example.com');
      setPassword('user123');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-[#101828]">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-[#151f33] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          {/* Subtle purple glow */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#7957FF]/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 text-center mb-6">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#7957FF] text-white shadow-lg shadow-[#7957FF]/30 mb-3">
              <Car className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Sign In to Your Account
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Enter credentials to access your driver dashboard, active QR passes, and reservations
            </p>
          </div>

          {/* Quick One-Click Demo Credentials */}
          <div className="mb-5 p-3.5 bg-[#0e1626] border border-slate-800 rounded-2xl text-[11px]">
            <span className="font-semibold text-slate-300 block mb-2">
              Instant Driver Demo Access:
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickFill('user')}
                className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors text-center"
              >
                Standard Driver
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('vip')}
                className="py-1.5 px-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 font-semibold transition-colors text-center"
              >
                ★ VIP Driver
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start gap-2 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Address */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="e.g. rajesh@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-[#0e1626] border border-slate-700 rounded-xl text-white text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#7957FF] focus:ring-1 focus:ring-[#7957FF] transition-colors"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-9 py-2.5 bg-[#0e1626] border border-slate-700 rounded-xl text-white text-xs placeholder:text-slate-500 focus:outline-none focus:border-[#7957FF] focus:ring-1 focus:ring-[#7957FF] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-700 bg-[#0e1626] text-[#7957FF] focus:ring-[#7957FF] w-3.5 h-3.5"
                />
                <span className="text-slate-300">Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => onNavigate('forgot-password')}
                className="text-[#7957FF] hover:text-[#9073ff] font-medium"
              >
                Forgot Password?
              </button>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#7957FF] hover:bg-[#6844f5] text-white text-xs font-bold transition-all shadow-lg shadow-[#7957FF]/30 flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
            >
              {loading ? (
                'Authenticating...'
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Link to Register and Admin Login */}
          <div className="mt-6 pt-5 border-t border-slate-800 space-y-2 text-center text-xs text-slate-400">
            <div>
              Don't have an account yet?{' '}
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="text-[#7957FF] hover:text-[#9073ff] font-bold underline ml-1"
              >
                Create New Account
              </button>
            </div>
            <div className="pt-1">
              Facility Operator or Staff?{' '}
              <button
                type="button"
                onClick={() => onNavigate('admin-login')}
                className="text-amber-400 hover:text-amber-300 font-bold underline ml-1"
              >
                Go to Admin Login →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
