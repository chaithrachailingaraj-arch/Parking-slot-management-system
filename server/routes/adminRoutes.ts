import { Router } from 'express';
import { db } from '../db.ts';
import { requireAdmin, AuthenticatedRequest } from '../auth.ts';

export const adminRouter = Router();

// Apply admin guard to all admin routes
adminRouter.use(requireAdmin);

// GET /api/admin/dashboard - aggregated metrics with Standard & VIP breakdown
adminRouter.get('/dashboard', (req: AuthenticatedRequest, res) => {
  try {
    const slotStats = db.prepare(`
      SELECT
        COUNT(id) as total_slots,
        SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available_slots,
        SUM(CASE WHEN status = 'occupied' THEN 1 ELSE 0 END) as occupied_slots,
        SUM(CASE WHEN status = 'reserved' THEN 1 ELSE 0 END) as reserved_slots,
        SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance_slots,
        SUM(CASE WHEN parking_type = 'vip' THEN 1 ELSE 0 END) as total_vip_slots,
        SUM(CASE WHEN parking_type = 'standard' THEN 1 ELSE 0 END) as total_standard_slots,
        SUM(CASE WHEN parking_type = 'vip' AND status = 'available' THEN 1 ELSE 0 END) as available_vip_slots,
        SUM(CASE WHEN parking_type = 'standard' AND status = 'available' THEN 1 ELSE 0 END) as available_standard_slots
      FROM parking_slots
    `).get() as any;

    const userCount = (db.prepare('SELECT COUNT(id) as count FROM users WHERE role = \'user\'').get() as any).count;
    const totalBookings = (db.prepare('SELECT COUNT(id) as count FROM bookings').get() as any).count;
    const activeBookings = (db.prepare('SELECT COUNT(id) as count FROM bookings WHERE status = \'active\'').get() as any).count;

    const todayRevenue = (db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM payments
      WHERE date(paid_at) = date('now') AND payment_status = 'paid'
    `).get() as any).total;

    const monthlyRevenue = (db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM payments
      WHERE strftime('%Y-%m', paid_at) = strftime('%Y-%m', 'now') AND payment_status = 'paid'
    `).get() as any).total;

    const recentBookings = db.prepare(`
      SELECT b.*, s.slot_number, s.parking_type as slot_parking_type, u.name as user_name
      FROM bookings b
      JOIN parking_slots s ON b.slot_id = s.id
      JOIN users u ON b.user_id = u.id
      ORDER BY b.created_at DESC
      LIMIT 6
    `).all();

    const recentLogs = db.prepare(`
      SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 8
    `).all();

    const occupancyRate = slotStats.total_slots > 0
      ? Math.round(((slotStats.occupied_slots + slotStats.reserved_slots) / slotStats.total_slots) * 100)
      : 0;

    res.json({
      slotStats,
      userCount,
      totalBookings,
      activeBookings,
      todayRevenue,
      monthlyRevenue,
      occupancyRate,
      recentBookings,
      recentLogs
    });
  } catch (err: any) {
    console.error('Admin dashboard error:', err);
    res.status(500).json({ error: 'Failed to load dashboard statistics.' });
  }
});

// GET /api/admin/users - registered users with metrics
adminRouter.get('/users', (req: AuthenticatedRequest, res) => {
  try {
    const users = db.prepare(`
      SELECT
        u.id,
        u.name,
        u.email,
        u.phone,
        u.vehicle_number,
        u.vehicle_type,
        u.role,
        u.is_active,
        u.created_at,
        COUNT(b.id) as booking_count,
        COALESCE(SUM(CASE WHEN b.status = 'completed' THEN COALESCE(b.final_amount, b.estimated_amount) ELSE 0 END), 0) as total_spent
      FROM users u
      LEFT JOIN bookings b ON u.id = b.user_id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `).all();

    res.json(users);
  } catch (err: any) {
    console.error('Admin users error:', err);
    res.status(500).json({ error: 'Failed to load registered users.' });
  }
});

// PUT /api/admin/users/:id/toggle-status - activate or deactivate user
adminRouter.put('/users/:id/toggle-status', (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;

    const user = db.prepare('SELECT id, is_active, role FROM users WHERE id = ?').get(id) as any;
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Cannot deactivate an administrator account.' });
    }

    const newStatus = user.is_active === 1 ? 0 : 1;
    db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(newStatus, id);

    res.json({
      message: `User account ${newStatus === 1 ? 'activated' : 'deactivated'} successfully.`,
      is_active: newStatus
    });
  } catch (err: any) {
    console.error('Toggle status error:', err);
    res.status(500).json({ error: 'Failed to toggle user status.' });
  }
});

// GET /api/admin/analytics - dynamic charts data
adminRouter.get('/analytics', (req: AuthenticatedRequest, res) => {
  try {
    const dailyData = db.prepare(`
      WITH RECURSIVE dates(date) AS (
        SELECT date('now', '-6 days')
        UNION ALL
        SELECT date(date, '+1 day')
        FROM dates
        WHERE date < date('now')
      )
      SELECT
        dates.date,
        COUNT(b.id) as bookings_count,
        COALESCE(SUM(p.amount), 0) as revenue
      FROM dates
      LEFT JOIN bookings b ON date(b.created_at) = dates.date
      LEFT JOIN payments p ON date(p.paid_at) = dates.date AND p.payment_status = 'paid'
      GROUP BY dates.date
      ORDER BY dates.date ASC
    `).all();

    const vehicleDistribution = db.prepare(`
      SELECT
        vehicle_type,
        COUNT(id) as count
      FROM bookings
      GROUP BY vehicle_type
    `).all();

    const peakHours = db.prepare(`
      SELECT
        strftime('%H', start_time) as hour,
        COUNT(id) as count
      FROM bookings
      GROUP BY hour
      ORDER BY hour ASC
    `).all();

    const topSlots = db.prepare(`
      SELECT
        s.slot_number,
        s.parking_type,
        a.name as area_name,
        COUNT(b.id) as booking_count,
        COALESCE(SUM(p.amount), 0) as total_revenue
      FROM parking_slots s
      JOIN parking_areas a ON s.area_id = a.id
      LEFT JOIN bookings b ON s.id = b.slot_id
      LEFT JOIN payments p ON b.id = p.booking_id AND p.payment_status = 'paid'
      GROUP BY s.id
      ORDER BY booking_count DESC
      LIMIT 6
    `).all();

    const areaOccupancy = db.prepare(`
      SELECT
        a.name as area_name,
        a.code as area_code,
        COUNT(s.id) as total_slots,
        SUM(CASE WHEN s.status IN ('occupied', 'reserved') THEN 1 ELSE 0 END) as busy_slots,
        SUM(CASE WHEN s.status = 'available' THEN 1 ELSE 0 END) as free_slots
      FROM parking_areas a
      JOIN parking_slots s ON a.id = s.area_id
      GROUP BY a.id
    `).all();

    res.json({
      dailyData,
      vehicleDistribution,
      peakHours,
      topSlots,
      areaOccupancy
    });
  } catch (err: any) {
    console.error('Analytics error:', err);
    res.status(500).json({ error: 'Failed to generate analytics.' });
  }
});

// POST /api/admin/simulate-sensor - simulated IoT trigger
adminRouter.post('/simulate-sensor', (req: AuthenticatedRequest, res) => {
  try {
    const { slot_id, target_status, vehicle_number } = req.body;

    const slot = db.prepare('SELECT * FROM parking_slots WHERE id = ?').get(slot_id) as any;
    if (!slot) {
      return res.status(404).json({ error: 'Slot not found.' });
    }

    const newStatus = target_status || (slot.status === 'available' ? 'occupied' : 'available');
    const vNum = newStatus === 'occupied' ? (vehicle_number || (slot.parking_type === 'vip' ? 'SIM-KA-01-VIP-99' : 'SIM-KA-05-9988')) : null;

    db.prepare(`
      UPDATE parking_slots
      SET status = ?, occupied_by_vehicle = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(newStatus, vNum, slot_id);

    db.prepare(`
      INSERT INTO activity_logs (id, slot_id, event_type, description)
      VALUES (?, ?, 'SENSOR_SIMULATION', ?)
    `).run(
      `log-${Date.now()}`,
      slot_id,
      `Hardware IoT Sensor triggered: Slot ${slot.slot_number} marked ${newStatus.toUpperCase()}`
    );

    res.json({
      message: `Sensor simulation updated slot ${slot.slot_number} to ${newStatus}.`,
      slot_id,
      new_status: newStatus
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Sensor simulation failed.' });
  }
});

// GET /api/admin/export-csv - export reports to CSV
adminRouter.get('/export-csv', (req: AuthenticatedRequest, res) => {
  try {
    const { type } = req.query;

    if (type === 'payments') {
      const payments = db.prepare(`
        SELECT
          p.id as PaymentID,
          p.booking_id as BookingID,
          u.name as CustomerName,
          u.email as CustomerEmail,
          p.amount as AmountINR,
          p.payment_method as PaymentMethod,
          p.payment_status as PaymentStatus,
          p.transaction_ref as TransactionReference,
          p.paid_at as PaidAt
        FROM payments p
        JOIN users u ON p.user_id = u.id
        ORDER BY p.paid_at DESC
      `).all() as any[];

      const headers = ['PaymentID', 'BookingID', 'CustomerName', 'CustomerEmail', 'AmountINR', 'PaymentMethod', 'PaymentStatus', 'TransactionReference', 'PaidAt'];
      const rows = payments.map(p => headers.map(h => `"${p[h] ?? ''}"`).join(','));
      const csv = [headers.join(','), ...rows].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=parking_payments_${Date.now()}.csv`);
      return res.send(csv);
    }

    const bookings = db.prepare(`
      SELECT
        b.id as BookingID,
        b.parking_type as ParkingType,
        u.name as CustomerName,
        s.slot_number as SlotNumber,
        a.name as ParkingArea,
        b.vehicle_number as VehicleNumber,
        b.vehicle_type as VehicleType,
        b.start_time as EntryTime,
        b.expected_end_time as ExpectedExit,
        b.actual_checkin_time as ActualCheckin,
        b.actual_checkout_time as ActualCheckout,
        COALESCE(b.final_amount, b.estimated_amount) as AmountINR,
        b.status as Status,
        b.qr_verified as QRVerified,
        b.created_at as BookedAt
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      JOIN parking_slots s ON b.slot_id = s.id
      JOIN parking_areas a ON s.area_id = a.id
      ORDER BY b.created_at DESC
    `).all() as any[];

    const headers = [
      'BookingID', 'ParkingType', 'CustomerName', 'SlotNumber', 'ParkingArea',
      'VehicleNumber', 'VehicleType', 'EntryTime', 'ExpectedExit',
      'ActualCheckin', 'ActualCheckout', 'AmountINR', 'Status', 'QRVerified', 'BookedAt'
    ];
    const rows = bookings.map(b => headers.map(h => `"${b[h] ?? ''}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=parking_bookings_${Date.now()}.csv`);
    return res.send(csv);
  } catch (err: any) {
    console.error('Export CSV error:', err);
    res.status(500).json({ error: 'Failed to export CSV report.' });
  }
});
