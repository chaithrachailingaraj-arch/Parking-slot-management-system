import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { NotificationProvider } from './context/NotificationContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { UserDashboard } from './pages/UserDashboard.tsx';
import { UserBookingsPage } from './pages/UserBookingsPage.tsx';
import { UserProfilePage } from './pages/UserProfilePage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { AdminLoginPage } from './pages/AdminLoginPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';
import { AdminSlotsPage } from './pages/AdminSlotsPage.tsx';
import { AdminUsersPage } from './pages/AdminUsersPage.tsx';
import { AdminBookingsPage } from './pages/AdminBookingsPage.tsx';
import { AdminAnalyticsPage } from './pages/AdminAnalyticsPage.tsx';
import { AdminRatesPage } from './pages/AdminRatesPage.tsx';
import { RatesPage } from './pages/RatesPage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { ParkingLotVisualizer } from './components/ParkingLotVisualizer.tsx';
import { BookingModal } from './components/BookingModal.tsx';
import { BookingPassModal } from './components/BookingPassModal.tsx';
import { CheckInOutModal } from './components/CheckInOutModal.tsx';
import { PaymentModal } from './components/PaymentModal.tsx';
import { ReceiptModal } from './components/ReceiptModal.tsx';
import { SlotEditModal } from './components/SlotEditModal.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { ParkingSlot, Booking, Payment, ParkingArea, ParkingFloor } from './types/index.ts';
import { api } from './services/api.ts';
import { Car } from 'lucide-react';

function AppContent() {
  const { user, isAuthenticated, isAdmin, loading } = useAuth();

  // Active navigation tab
  const [currentTab, setCurrentTab] = useState<string>('landing');

  // Modals state
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');

  const [bookingSlot, setBookingSlot] = useState<ParkingSlot | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);

  const [checkInOutModal, setCheckInOutModal] = useState<{
    open: boolean;
    mode: 'checkin' | 'checkout';
    booking?: Booking | null;
  }>({ open: false, mode: 'checkin' });

  const [paymentCheckoutData, setPaymentCheckoutData] = useState<any>(null);
  const [activeReceipt, setActiveReceipt] = useState<Payment | null>(null);

  // Admin slot add/edit modal
  const [editingSlot, setEditingSlot] = useState<ParkingSlot | null>(null);
  const [showSlotModal, setShowSlotModal] = useState<boolean>(false);
  const [areas, setAreas] = useState<ParkingArea[]>([]);
  const [floors, setFloors] = useState<ParkingFloor[]>([]);

  // Standalone availability page slots state
  const [allSlots, setAllSlots] = useState<ParkingSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);

  const loadAllSlots = async () => {
    setLoadingSlots(true);
    try {
      const data = await api.getSlots();
      setAllSlots(data || []);
    } catch (err) {
      console.error('Failed to load all slots:', err);
    } finally {
      setLoadingSlots(false);
    }
  };

  const loadAreasAndFloors = async () => {
    try {
      const data = await api.getAreas();
      setAreas(data.areas);
      setFloors(data.floors);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadAllSlots();
    loadAreasAndFloors();
  }, []);

  // When user signs in, switch to their primary dashboard if on landing/login/register/admin-login
  useEffect(() => {
    if (isAuthenticated) {
      if (isAdmin && (currentTab === 'landing' || currentTab === 'login' || currentTab === 'register' || currentTab === 'admin-login')) {
        setCurrentTab('admin-dashboard');
      } else if (!isAdmin && (currentTab === 'landing' || currentTab === 'login' || currentTab === 'register' || currentTab === 'admin-login')) {
        setCurrentTab('user-dashboard');
      }
    }
  }, [isAuthenticated, isAdmin]);

  // Guard admin routes - only admin can access admin dashboard & admin pages
  useEffect(() => {
    if (!loading) {
      if (currentTab.startsWith('admin-') && currentTab !== 'admin-login') {
        if (!isAuthenticated || !isAdmin) {
          setCurrentTab('admin-login');
        }
      }
    }
  }, [currentTab, isAuthenticated, isAdmin, loading]);

  const handleOpenAuth = (mode: 'login' | 'register' = 'login') => {
    setCurrentTab(mode);
  };

  const handleSelectSlotToBook = (slot: ParkingSlot) => {
    if (slot.status !== 'available') {
      alert(`Slot ${slot.slot_number} is currently ${slot.status.toUpperCase()}${slot.occupied_by_vehicle ? ` by vehicle ${slot.occupied_by_vehicle}` : ''}. Please select an Available (Green) bay.`);
      return;
    }
    setBookingSlot(slot);
  };

  const handleBookingSuccess = (booking: Booking, qrUrl: string) => {
    setBookingSlot(null);
    setConfirmedBooking(booking);
    setQrCodeDataUrl(qrUrl);
    loadAllSlots();
  };

  const handleOpenCheckinCheckout = (mode: 'checkin' | 'checkout', booking?: Booking) => {
    setCheckInOutModal({ open: true, mode, booking });
  };

  const handleProceedToPayment = (checkoutCalc: any) => {
    setCheckInOutModal({ open: false, mode: 'checkout' });
    setPaymentCheckoutData(checkoutCalc);
  };

  const handlePaymentSuccess = (receipt: Payment) => {
    setPaymentCheckoutData(null);
    setActiveReceipt(receipt);
    loadAllSlots();
  };

  const handleOpenAddSlot = () => {
    setEditingSlot(null);
    setShowSlotModal(true);
  };

  const handleEditSlot = (slot: ParkingSlot) => {
    setEditingSlot(slot);
    setShowSlotModal(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--theme-bg)] text-[var(--theme-text-primary)] transition-colors duration-200">
      {/* Top Bar Navigation */}
      <Navbar
        currentTab={currentTab}
        onNavigate={(tab) => setCurrentTab(tab)}
        onOpenAuth={handleOpenAuth}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {currentTab === 'landing' && (
          <LandingPage
            onNavigate={(tab) => setCurrentTab(tab)}
            onOpenAuth={handleOpenAuth}
            onSelectSlotToBook={handleSelectSlotToBook}
          />
        )}

        {currentTab === 'login' && (
          <LoginPage onNavigate={(tab) => setCurrentTab(tab)} />
        )}

        {currentTab === 'admin-login' && (
          <AdminLoginPage onNavigate={(tab) => setCurrentTab(tab)} />
        )}

        {currentTab === 'register' && (
          <RegisterPage onNavigate={(tab) => setCurrentTab(tab)} />
        )}

        {currentTab === 'forgot-password' && (
          <ForgotPasswordPage onNavigate={(tab) => setCurrentTab(tab)} />
        )}

        {currentTab === 'user-profile' && (
          <UserProfilePage onNavigate={(tab) => setCurrentTab(tab)} />
        )}

        {currentTab === 'availability' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Live Parking Bay Visualizer & Reservation
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Select any available (Green) bay to view specifications, tariffs, and instantly reserve with a QR pass.
              </p>
            </div>
            <ParkingLotVisualizer
              slots={allSlots}
              onSelectSlot={handleSelectSlotToBook}
              onRefresh={loadAllSlots}
              loading={loadingSlots}
            />
          </div>
        )}

        {currentTab === 'user-dashboard' && (
          <UserDashboard
            onSelectSlot={handleSelectSlotToBook}
            onOpenCheckinCheckout={handleOpenCheckinCheckout}
            onViewPass={(b) => {
              setConfirmedBooking(b);
              setQrCodeDataUrl(b.qr_code_hash || null);
            }}
            onNavigate={(tab) => setCurrentTab(tab)}
            onOpenBookingModal={handleSelectSlotToBook}
          />
        )}

        {currentTab === 'my-bookings' && (
          <UserBookingsPage
            onViewPass={(b) => {
              setConfirmedBooking(b);
              setQrCodeDataUrl(b.qr_code_hash || null);
            }}
            onOpenCheckinCheckout={handleOpenCheckinCheckout}
            onViewReceipt={(r) => setActiveReceipt(r)}
          />
        )}

        {currentTab === 'admin-dashboard' && (
          <AdminDashboard
            onNavigate={(tab) => setCurrentTab(tab)}
            onOpenAddSlot={handleOpenAddSlot}
            onSelectSlot={handleEditSlot}
          />
        )}

        {currentTab === 'admin-slots' && (
          <AdminSlotsPage
            onOpenAddSlot={handleOpenAddSlot}
            onEditSlot={handleEditSlot}
          />
        )}

        {currentTab === 'admin-bookings' && (
          <AdminBookingsPage
            onViewPass={(b) => {
              setConfirmedBooking(b);
              setQrCodeDataUrl(b.qr_code_hash || null);
            }}
            onOpenCheckinCheckout={handleOpenCheckinCheckout}
            onViewReceipt={(r) => setActiveReceipt(r)}
          />
        )}

        {currentTab === 'admin-users' && (
          <AdminUsersPage />
        )}

        {currentTab === 'admin-analytics' && (
          <AdminAnalyticsPage />
        )}

        {currentTab === 'admin-rates' && (
          <AdminRatesPage />
        )}

        {currentTab === 'rates' && (
          <RatesPage
            onNavigateToBooking={() => setCurrentTab('availability')}
          />
        )}

        {currentTab === 'about' && (
          <AboutPage />
        )}
      </main>

      {/* Modern Compact SaaS Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-[#7957FF] text-white flex items-center justify-center font-bold text-[10px]">
              P
            </div>
            <span className="font-semibold text-slate-800 dark:text-slate-200">Smart Parking Slot Management System</span>
            <span>·</span>
            <span>SQLite Embedded Database</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <button onClick={() => setCurrentTab('about')} className="hover:text-[#7957FF] transition-colors">
              Architecture & Documentation
            </button>
            <span>·</span>
            <button onClick={() => setCurrentTab('rates')} className="hover:text-[#7957FF] transition-colors">
              Tariff Tariffs
            </button>
            <span>·</span>
            <span>Full-Stack Engineering Demonstration</span>
          </div>
        </div>
      </footer>

      {/* Global Interactive Modals */}
      {showAuthModal && (
        <AuthModal
          initialTab={authModalTab}
          onClose={() => setShowAuthModal(false)}
          onSuccess={() => {
            loadAllSlots();
          }}
        />
      )}

      {bookingSlot && (
        <BookingModal
          slot={bookingSlot}
          onClose={() => setBookingSlot(null)}
          onSuccess={handleBookingSuccess}
          onOpenAuth={() => setCurrentTab('login')}
        />
      )}

      {confirmedBooking && (
        <BookingPassModal
          booking={confirmedBooking}
          qrCodeUrl={qrCodeDataUrl}
          onClose={() => setConfirmedBooking(null)}
          onCheckinNow={(b) => {
            setConfirmedBooking(null);
            handleOpenCheckinCheckout('checkin', b);
          }}
        />
      )}

      {checkInOutModal.open && (
        <CheckInOutModal
          initialMode={checkInOutModal.mode}
          booking={checkInOutModal.booking}
          onClose={() => setCheckInOutModal({ open: false, mode: 'checkin' })}
          onCheckinSuccess={(msg) => {
            alert(msg);
            loadAllSlots();
          }}
          onProceedToPayment={handleProceedToPayment}
        />
      )}

      {paymentCheckoutData && (
        <PaymentModal
          checkoutData={paymentCheckoutData}
          onClose={() => setPaymentCheckoutData(null)}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}

      {activeReceipt && (
        <ReceiptModal
          receipt={activeReceipt}
          onClose={() => setActiveReceipt(null)}
        />
      )}

      {showSlotModal && (
        <SlotEditModal
          slot={editingSlot}
          areas={areas}
          floors={floors}
          onClose={() => setShowSlotModal(false)}
          onSuccess={() => {
            loadAllSlots();
            loadAreasAndFloors();
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <AppContent />
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
