import React, { useState } from 'react';
import {
  Car,
  Bell,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Shield,
  User as UserIcon,
  LogOut,
  ChevronDown,
  Sparkles,
  Crown,
  Palette,
  Check
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useNotifications } from '../context/NotificationContext.tsx';
import { useTheme, THEME_OPTIONS } from '../context/ThemeContext.tsx';

interface NavbarProps {
  currentTab: string;
  onNavigate: (tab: string) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onNavigate, onOpenAuth }) => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const { theme, setTheme, currentTheme } = useTheme();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showThemeMenu, setShowThemeMenu] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#101828]/95 backdrop-blur-md border-b border-slate-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-8 h-16">
          {/* Zone 1: Single wordmark brand */}
          <button
            onClick={() => onNavigate(isAuthenticated ? (isAdmin ? 'admin-dashboard' : 'user-dashboard') : 'landing')}
            className="flex items-center gap-2.5 text-left text-white group shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-[#7957FF] text-white flex items-center justify-center shadow-lg shadow-[#7957FF]/30 group-hover:bg-[#6844f5] transition-colors">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white block leading-tight">
                SmartParking
              </span>
              <span className="text-[10px] font-semibold text-[#7957FF] tracking-wider uppercase block">
                Slot Management
              </span>
            </div>
          </button>

          {/* Zone 2: 4–5 clean single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-slate-300">
            {!isAuthenticated ? (
              <>
                <button
                  onClick={() => onNavigate('landing')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'landing' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  Overview
                </button>
                <button
                  onClick={() => onNavigate('availability')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'availability' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  Live Bay Grid
                </button>
                <button
                  onClick={() => onNavigate('rates')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'rates' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  Tariffs
                </button>
                <button
                  onClick={() => onNavigate('about')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'about' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  System Guide
                </button>
              </>
            ) : isAdmin ? (
              <>
                <button
                  onClick={() => onNavigate('admin-dashboard')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'admin-dashboard' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  Dashboard
                </button>
                <button
                  onClick={() => onNavigate('admin-slots')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'admin-slots' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  Slot Management
                </button>
                <button
                  onClick={() => onNavigate('admin-bookings')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'admin-bookings' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  Bookings & Gate
                </button>
                <button
                  onClick={() => onNavigate('admin-analytics')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'admin-analytics' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  Analytics & Revenue
                </button>
                <button
                  onClick={() => onNavigate('admin-users')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'admin-users' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  Users
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => onNavigate('user-dashboard')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'user-dashboard' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  Dashboard
                </button>
                <button
                  onClick={() => onNavigate('availability')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'availability' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  Book Bay
                </button>
                <button
                  onClick={() => onNavigate('my-bookings')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'my-bookings' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  My Reservations
                </button>
                <button
                  onClick={() => onNavigate('user-profile')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'user-profile' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  My Profile
                </button>
                <button
                  onClick={() => onNavigate('rates')}
                  className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${currentTab === 'rates' ? 'text-[#7957FF] font-bold' : ''}`}
                >
                  Tariffs
                </button>
              </>
            )}
          </nav>

          {/* Zone 3: 1 primary action or User profile */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Quick 5-Theme Switcher Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowThemeMenu(!showThemeMenu)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-700 bg-[#151f33] hover:bg-slate-800 text-xs text-slate-300 hover:text-white transition-colors"
                title="Switch Theme (5 Available)"
              >
                <div
                  className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0"
                  style={{ backgroundColor: currentTheme.primaryColor }}
                />
                <span className="hidden sm:inline text-[11px] font-medium">
                  {currentTheme.name.split(' ')[0]}
                </span>
                <Palette className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showThemeMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-[#151f33] rounded-2xl shadow-2xl border border-slate-700 p-2 z-50 text-white animate-in fade-in duration-150">
                  <div className="px-2.5 py-1.5 mb-1 border-b border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-300">Select Theme</span>
                    <span className="text-[10px] text-indigo-400 font-semibold">5 Themes</span>
                  </div>
                  <div className="space-y-1">
                    {THEME_OPTIONS.map((t) => {
                      const isSelected = theme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setTheme(t.id);
                            setShowThemeMenu(false);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition-colors text-left ${
                            isSelected
                              ? 'bg-white/10 text-white font-bold'
                              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/20"
                              style={{ backgroundColor: t.primaryColor }}
                            />
                            <div>
                              <span className="block leading-tight text-xs">{t.name}</span>
                              <span className="block text-[10px] text-slate-400 font-normal">
                                {t.tagline}
                              </span>
                            </div>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Notification Bell */}
            {isAuthenticated && (
              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                  aria-label="View notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#151f33] rounded-2xl shadow-2xl border border-slate-700 overflow-hidden z-50 text-white">
                    <div className="p-3.5 bg-[#0e1626] border-b border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs">Notifications</span>
                        {unreadCount > 0 && (
                          <span className="text-[11px] text-[#7957FF] font-semibold">({unreadCount} new)</span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllRead}
                          className="text-[11px] text-[#7957FF] hover:underline"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-800">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-400">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => markRead(n.id)}
                            className={`p-3 text-left hover:bg-slate-800/60 transition-colors cursor-pointer ${n.is_read ? 'opacity-60' : 'bg-[#7957FF]/10'}`}
                          >
                            <div className="flex items-start gap-2.5">
                              <div className="mt-0.5 shrink-0">
                                {n.type === 'checkin' || n.type === 'booking' ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                ) : n.type === 'cancellation' ? (
                                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                                ) : (
                                  <Clock className="w-4 h-4 text-[#7957FF]" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-white leading-tight">
                                  {n.title}
                                </p>
                                <p className="text-xs text-slate-300 mt-0.5 line-clamp-2">
                                  {n.message}
                                </p>
                                <span className="text-[10px] text-slate-400 mt-1 block">
                                  {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* User Profile / Auth Action */}
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 p-1.5 pl-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 transition-colors text-left"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#7957FF] text-white flex items-center justify-center font-bold text-xs uppercase">
                    {user?.name.charAt(0) || 'U'}
                  </div>
                  <div className="hidden sm:block text-left pr-1">
                    <span className="text-xs font-semibold text-white block leading-none truncate max-w-[100px]">
                      {user?.name}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wide block leading-none mt-0.5">
                      {isAdmin ? 'Admin' : 'Driver'}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-[#151f33] rounded-2xl shadow-2xl border border-slate-700 py-2 z-50 text-white">
                    <div className="px-3.5 py-2 border-b border-slate-800">
                      <p className="text-xs font-bold text-white truncate">{user?.name}</p>
                      <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                      {user?.vehicle_number && (
                        <p className="text-[11px] font-mono text-[#7957FF] mt-0.5">
                          Plate: {user.vehicle_number}
                        </p>
                      )}
                    </div>

                    {isAdmin ? (
                      <>
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onNavigate('admin-dashboard');
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                        >
                          <Shield className="w-3.5 h-3.5 text-[#7957FF]" />
                          Admin Console
                        </button>
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onNavigate('admin-slots');
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                        >
                          <Car className="w-3.5 h-3.5 text-[#7957FF]" />
                          Manage Slots
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onNavigate('user-dashboard');
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                        >
                          <Car className="w-3.5 h-3.5 text-[#7957FF]" />
                          Driver Dashboard
                        </button>
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onNavigate('my-bookings');
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                        >
                          <Clock className="w-3.5 h-3.5 text-[#7957FF]" />
                          Booking History
                        </button>
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onNavigate('user-profile');
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2"
                        >
                          <UserIcon className="w-3.5 h-3.5 text-[#7957FF]" />
                          Profile & Vehicle
                        </button>
                      </>
                    )}

                    <div className="border-t border-slate-800 my-1"></div>
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        logout();
                        onNavigate('landing');
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs text-rose-400 hover:bg-rose-500/10 flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onNavigate('admin-login')}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl border border-slate-700 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap ${currentTab === 'admin-login' ? 'bg-[#7957FF]/20 text-[#7957FF] border-[#7957FF]/40 font-bold' : 'text-slate-300'}`}
                >
                  Admin Login
                </button>
                <button
                  onClick={() => onNavigate('login')}
                  className="px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white transition-colors whitespace-nowrap"
                >
                  Sign In
                </button>
                <button
                  onClick={() => onNavigate('register')}
                  className="px-3.5 py-2 text-xs font-bold text-white bg-[#7957FF] hover:bg-[#6844f5] rounded-xl transition-all shadow-md shadow-[#7957FF]/30 whitespace-nowrap"
                >
                  Create Account
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
