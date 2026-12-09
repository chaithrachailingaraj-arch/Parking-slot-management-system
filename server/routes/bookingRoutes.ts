import { Router } from 'express';
import QRCode from 'qrcode';
import { db } from '../db.ts';
import { requireAuth, AuthenticatedRequest } from '../auth.ts';

export const bookingRouter = Router();

// POST /api/bookings/calculate-fee - server-side verified fee calculation
bookingRouter.post('/calculate-fee', (req, res) => {
  try {
    const { slot_id, start_time, expected_end_time, valet_requested } = req.body;

    if (!slot_id || !start_time || !expected_end_time) {
      return res.status(400).json({ error: 'Slot ID, start time, and expected end time are required.' });
    }

    const start = new Date(start_time);
    const end = new Date(expected_end_time);

    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end.getTime() <= start.getTime()) {
      return res.status(400).json({ error: 'Invalid time window provided.' });
    }

    const slot = db.prepare('SELECT * FROM parking_slots WHERE id = ?').get(slot_id) as any;
    if (!slot) {
      return res.status(404).json({ error: 'Parking slot not found.' });
    }

    const durationMs = end.getTime() - start.getTime();
    const durationHours = Math.max(1, Math.ceil(durationMs / (1000 * 60 * 60)));
    const baseParkingFee = durationHours * slot.hourly_rate;
    const valetFee = (valet_requested && slot.parking_type === 'vip') ? 100.0 : 0.0;
    const totalAmount = baseParkingFee + valetFee;

    res.json({
      slot_id: slot.id,
      slot_number: slot.slot_number,
      parking_type: slot.parking_type,
      hourly_rate: slot.hourly_rate,
      duration_hours: durationHours,
      base_parking_fee: baseParkingFee,
      valet_fee: valetFee,
      total_amount: totalAmount,
      currency: 'INR'
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Fee calculation failed.' });
  }
});

// POST /api/bookings - create a new booking (Standard or VIP)
bookingRouter.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const { slot_id, vehicle_number, vehicle_type, start_time, expected_end_time, valet_requested } = req.body;

    if (!slot_id || !start_time || !expected_end_time) {
      return res.status(400).json({ error: 'Slot ID, entry time, and expected exit time are required.' });
    }

    const startDate = new Date(start_time);
    const endDate = new Date(expected_end_time);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return res.status(400).json({ error: 'Invalid date/time format provided.' });
    }

    if (endDate.getTime() <= startDate.getTime()) {
      return res.status(400).json({ error: 'Expected exit time must be strictly after entry time.' });
    }

    // Check slot existence
    const slot = db.prepare(`
      SELECT s.*, a.name as area_name, a.code as area_code, f.floor_name
      FROM parking_slots s
      JOIN parking_areas a ON s.area_id = a.id
      JOIN parking_floors f ON s.floor_id = f.id
      WHERE s.id = ?
    `).get(slot_id) as any;

    if (!slot) {
      return res.status(404).json({ error: 'Selected parking slot does not exist.' });
    }

    if (slot.status === 'maintenance') {
      return res.status(400).json({ error: 'This slot is currently under maintenance and cannot be booked.' });
    }

    // Check overlapping bookings on the same slot
    const startIso = startDate.toISOString();
    const endIso = endDate.toISOString();

    const overlap = db.prepare(`
      SELECT id, start_time, expected_end_time, status
      FROM bookings
      WHERE slot_id = ?
        AND status IN ('confirmed', 'active')
        AND NOT (expected_end_time <= ? OR start_time >= ?)
    `).get(slot_id, startIso, endIso) as any;

    if (overlap) {
      return res.status(409).json({
        error: `Slot ${slot.slot_number} is already booked during the selected time period. Please select another slot or adjust arrival time.`
      });
    }

    // Server-side fee calculation
    const durationMs = endDate.getTime() - startDate.getTime();
    const durationHours = Math.max(1, Math.ceil(durationMs / (1000 * 60 * 60)));
    const baseAmount = durationHours * slot.hourly_rate;
    const valetFee = (valet_requested && slot.parking_type === 'vip') ? 100.0 : 0.0;
    const estimatedAmount = baseAmount + valetFee;

    const vNum = (vehicle_number || user.vehicle_number || 'UNKNOWN').trim().toUpperCase();
    const vType = vehicle_type || slot.vehicle_type || user.vehicle_type || 'Car';
    const pType = slot.parking_type || 'standard';

    // Unique booking ID with VIP prefix if VIP parking
    const prefix = pType === 'vip' ? 'VIP-BK' : 'STD-BK';
    const bookingId = `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    // Generate secure QR Code data URI containing booking verification payload
    const qrPayload = JSON.stringify({
      bookingId,
      customer: user.name,
      parkingType: pType,
      slot: slot.slot_number,
      vehicle: vNum,
      entry: startIso,
      rate: slot.hourly_rate,
      valet: valetFee > 0 ? 'YES' : 'NO',
      token: `AUTH-${Buffer.from(bookingId + slot.slot_number).toString('base64').slice(0, 10)}`
    });

    const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, {
      margin: 2,
      width: 280,
      color: {
        dark: pType === 'vip' ? '#1e1b4b' : '#0f172a',
        light: '#ffffff'
      }
    });

    const createTransaction = db.transaction(() => {
      db.prepare(`
        INSERT INTO bookings (
          id, user_id, slot_id, parking_type, vehicle_number, vehicle_type,
          start_time, expected_end_time, valet_requested, amenity_fee, estimated_amount, status, qr_code_hash
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)
      `).run(
        bookingId,
        user.id,
        slot_id,
        pType,
        vNum,
        vType,
        startIso,
        endIso,
        valetFee > 0 ? 1 : 0,
        valetFee,
        estimatedAmount,
        qrCodeDataUrl
      );

      // If slot is currently 'available', mark as 'reserved'
      if (slot.status === 'available') {
        db.prepare('UPDATE parking_slots SET status = \'reserved\', updated_at = datetime(\'now\') WHERE id = ?').run(slot_id);
      }

      // Notification
      db.prepare(`
        INSERT INTO notifications (id, user_id, title, message, type)
        VALUES (?, ?, ?, ?, 'booking')
      `).run(
        `notif-${Date.now()}`,
        user.id,
        `${pType === 'vip' ? 'VIP ' : ''}Reservation Confirmed`,
        `Slot ${slot.slot_number} reserved for ${vNum} (${durationHours} hrs estimated, ₹${estimatedAmount}). QR pass generated.`
      );

      // Activity log
      db.prepare(`
        INSERT INTO activity_logs (id, slot_id, event_type, description)
        VALUES (?, ?, 'BOOKING_CREATED', ?)
      `).run(`log-${Date.now()}`, slot_id, `${pType.toUpperCase()} Booking ${bookingId} confirmed for vehicle ${vNum}`);
    });

    createTransaction();

    const createdBooking = db.prepare(`
      SELECT b.*, s.slot_number, s.hourly_rate, s.parking_type as slot_parking_type, a.name as area_name, a.code as area_code, f.floor_name
      FROM bookings b
      JOIN parking_slots s ON b.slot_id = s.id
      JOIN parking_areas a ON s.area_id = a.id
      JOIN parking_floors f ON s.floor_id = f.id
      WHERE b.id = ?
    `).get(bookingId);

    res.status(201).json({
      message: `${pType === 'vip' ? 'Premium VIP' : 'Standard'} Booking confirmed successfully!`,
      booking: createdBooking,
      qrCodeDataUrl
    });
  } catch (err: any) {
    console.error('Booking creation error:', err);
    res.status(500).json({ error: 'Failed to create booking. Please try again.' });
  }
});

// POST /api/bookings/verify-qr - Gate staff / Admin QR code verification
bookingRouter.post('/verify-qr', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const { booking_id, vehicle_number } = req.body;
    if (!booking_id) {
      return res.status(400).json({ error: 'Booking ID is required for verification.' });
    }

    const bookingIdNorm = booking_id.trim().toUpperCase();
    const booking = db.prepare(`
      SELECT b.*, s.slot_number, s.hourly_rate, s.parking_type as slot_parking_type, a.name as area_name, u.name as user_name, u.email as user_email, u.phone as user_phone
      FROM bookings b
      JOIN parking_slots s ON b.slot_id = s.id
      JOIN parking_areas a ON s.area_id = a.id
      JOIN users u ON b.user_id = u.id
      WHERE b.id = ?
    `).get(bookingIdNorm) as any;

    if (!booking) {
      return res.status(404).json({ error: `No reservation found with ID "${bookingIdNorm}".` });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'This booking has been cancelled and is no longer valid.' });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({ error: 'This booking has already completed and checked out.' });
    }

    if (booking.qr_verified === 1 && booking.status === 'active') {
      return res.status(409).json({
        error: `QR Code has ALREADY been verified and vehicle ${booking.vehicle_number} is already checked in at Bay ${booking.slot_number}. Prevented duplicate QR entry.`
      });
    }

    const nowIso = new Date().toISOString();
    const effectiveVehicle = (vehicle_number || booking.vehicle_number).trim().toUpperCase();

    // Mark verified and active
    const verifyTx = db.transaction(() => {
      db.prepare(`
        UPDATE bookings
        SET qr_verified = 1, qr_verified_at = ?, status = 'active', actual_checkin_time = COALESCE(actual_checkin_time, ?)
        WHERE id = ?
      `).run(nowIso, nowIso, bookingIdNorm);

      db.prepare(`
        UPDATE parking_slots
        SET status = 'occupied', occupied_by_vehicle = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(effectiveVehicle, booking.slot_id);

      db.prepare(`
        INSERT INTO notifications (id, user_id, title, message, type)
        VALUES (?, ?, 'QR Verified & Gate Opened', ?, 'checkin')
      `).run(
        `notif-${Date.now()}`,
        booking.user_id,
        `Your QR pass for Bay ${booking.slot_number} was verified at the entry gate barrier. Welcome!`
      );

      db.prepare(`
        INSERT INTO activity_logs (id, slot_id, event_type, description)
        VALUES (?, ?, 'QR_VERIFIED_ENTRY', ?)
      `).run(`log-${Date.now()}`, booking.slot_id, `QR Pass verified for ${bookingIdNorm} (${effectiveVehicle}). Gate opened.`);
    });

    verifyTx();

    res.json({
      message: 'QR Pass successfully verified! Gate barrier opened.',
      booking: {
        ...booking,
        status: 'active',
        qr_verified: 1,
        qr_verified_at: nowIso,
        actual_checkin_time: nowIso
      }
    });
  } catch (err: any) {
    console.error('QR verification error:', err);
    res.status(500).json({ error: 'QR verification failed.' });
  }
});

// GET /api/bookings - list bookings with filtering for standard/vip
bookingRouter.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const { status, parking_type, search, limit } = req.query;

    let query = `
      SELECT
        b.*,
        s.slot_number,
        s.hourly_rate,
        s.parking_type as slot_parking_type,
        a.name as area_name,
        a.code as area_code,
        f.floor_name,
        u.name as user_name,
        u.email as user_email,
        u.phone as user_phone
      FROM bookings b
      JOIN parking_slots s ON b.slot_id = s.id
      JOIN parking_areas a ON s.area_id = a.id
      JOIN parking_floors f ON s.floor_id = f.id
      JOIN users u ON b.user_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (user.role !== 'admin') {
      query += ' AND b.user_id = ?';
      params.push(user.id);
    }

    if (status && status !== 'all') {
      query += ' AND b.status = ?';
      params.push(status);
    }

    if (parking_type && parking_type !== 'all') {
      query += ' AND b.parking_type = ?';
      params.push(parking_type);
    }

    if (search) {
      query += ' AND (b.id LIKE ? OR b.vehicle_number LIKE ? OR s.slot_number LIKE ? OR u.name LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    query += ' ORDER BY b.created_at DESC';

    if (limit) {
      query += ' LIMIT ?';
      params.push(Number(limit));
    }

    const bookings = db.prepare(query).all(...params);
    res.json(bookings);
  } catch (err: any) {
    console.error('Fetch bookings error:', err);
    res.status(500).json({ error: 'Failed to fetch bookings.' });
  }
});

// GET /api/bookings/:id - get single booking details
bookingRouter.get('/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const { id } = req.params;

    const booking = db.prepare(`
      SELECT
        b.*,
        s.slot_number,
        s.hourly_rate,
        s.vehicle_type as slot_vehicle_type,
        s.parking_type as slot_parking_type,
        s.is_charging_slot,
        s.valet_available,
        a.name as area_name,
        a.code as area_code,
        f.floor_name,
        f.floor_number,
        u.name as user_name,
        u.email as user_email,
        u.phone as user_phone
      FROM bookings b
      JOIN parking_slots s ON b.slot_id = s.id
      JOIN parking_areas a ON s.area_id = a.id
      JOIN parking_floors f ON s.floor_id = f.id
      JOIN users u ON b.user_id = u.id
      WHERE b.id = ?
    `).get(id) as any;

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    if (user.role !== 'admin' && booking.user_id !== user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const payment = db.prepare('SELECT * FROM payments WHERE booking_id = ?').get(id);

    res.json({
      booking,
      payment: payment || null
    });
  } catch (err: any) {
    console.error('Fetch booking by id error:', err);
    res.status(500).json({ error: 'Failed to retrieve booking details.' });
  }
});

// PUT /api/bookings/:id/cancel - cancel eligible booking
bookingRouter.put('/:id/cancel', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const { id } = req.params;

    const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as any;
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    if (user.role !== 'admin' && booking.user_id !== user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'This booking is already cancelled.' });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({ error: 'Cannot cancel a completed booking.' });
    }

    if (booking.status === 'active') {
      return res.status(400).json({ error: 'Vehicle is currently parked in this slot. Please perform vehicle checkout instead of cancellation.' });
    }

    const cancelTransaction = db.transaction(() => {
      db.prepare('UPDATE bookings SET status = \'cancelled\' WHERE id = ?').run(id);

      const otherBooking = db.prepare(`
        SELECT id FROM bookings WHERE slot_id = ? AND id != ? AND status IN ('confirmed', 'active')
      `).get(booking.slot_id, id);

      if (!otherBooking) {
        db.prepare('UPDATE parking_slots SET status = \'available\', updated_at = datetime(\'now\') WHERE id = ?').run(booking.slot_id);
      }

      db.prepare(`
        INSERT INTO notifications (id, user_id, title, message, type)
        VALUES (?, ?, 'Booking Cancelled', ?, 'cancellation')
      `).run(`notif-${Date.now()}`, booking.user_id, `Your reservation ${id} has been cancelled successfully.`);

      db.prepare(`
        INSERT INTO activity_logs (id, slot_id, event_type, description)
        VALUES (?, ?, 'BOOKING_CANCELLED', ?)
      `).run(`log-${Date.now()}`, booking.slot_id, `Booking ${id} was cancelled.`);
    });

    cancelTransaction();

    res.json({ message: 'Booking has been successfully cancelled.' });
  } catch (err: any) {
    console.error('Cancel booking error:', err);
    res.status(500).json({ error: 'Failed to cancel booking.' });
  }
});

// POST /api/bookings/:id/checkin - check in vehicle
bookingRouter.post('/:id/checkin', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { vehicle_number } = req.body;

    const booking = db.prepare(`
      SELECT b.*, s.slot_number, s.hourly_rate
      FROM bookings b
      JOIN parking_slots s ON b.slot_id = s.id
      WHERE b.id = ?
    `).get(id) as any;

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    if (booking.status === 'active') {
      return res.status(400).json({ error: 'Vehicle is already checked in for this booking.' });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({ error: 'This booking has already been completed.' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Cannot check in for a cancelled booking.' });
    }

    const checkinTime = new Date().toISOString();
    const effectiveVehicle = (vehicle_number || booking.vehicle_number).trim().toUpperCase();

    const checkinTx = db.transaction(() => {
      db.prepare(`
        UPDATE bookings
        SET status = 'active', actual_checkin_time = ?, vehicle_number = ?, qr_verified = 1, qr_verified_at = ?
        WHERE id = ?
      `).run(checkinTime, effectiveVehicle, checkinTime, id);

      db.prepare(`
        UPDATE parking_slots
        SET status = 'occupied', occupied_by_vehicle = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(effectiveVehicle, booking.slot_id);

      db.prepare(`
        INSERT INTO notifications (id, user_id, title, message, type)
        VALUES (?, ?, 'Vehicle Check-in Confirmed', ?, 'checkin')
      `).run(
        `notif-${Date.now()}`,
        booking.user_id,
        `Vehicle ${effectiveVehicle} checked in at bay ${booking.slot_number}. Active timer running.`
      );

      db.prepare(`
        INSERT INTO activity_logs (id, slot_id, event_type, description)
        VALUES (?, ?, 'CHECK_IN', ?)
      `).run(`log-${Date.now()}`, booking.slot_id, `Vehicle ${effectiveVehicle} checked in (Booking ${id})`);
    });

    checkinTx();

    res.json({
      message: 'Vehicle checked in successfully!',
      checkin_time: checkinTime,
      slot_number: booking.slot_number,
      vehicle_number: effectiveVehicle
    });
  } catch (err: any) {
    console.error('Checkin error:', err);
    res.status(500).json({ error: 'Check-in failed. Please verify booking details.' });
  }
});

// POST /api/bookings/:id/checkout - calculate final fee and prepare checkout
bookingRouter.post('/:id/checkout', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;

    const booking = db.prepare(`
      SELECT b.*, s.slot_number, s.hourly_rate, s.parking_type as slot_parking_type
      FROM bookings b
      JOIN parking_slots s ON b.slot_id = s.id
      WHERE b.id = ?
    `).get(id) as any;

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({ error: 'This booking has already been checked out and completed.' });
    }

    if (booking.status !== 'active') {
      return res.status(400).json({ error: `Cannot check out booking with status "${booking.status}". Must be active.` });
    }

    const checkoutTime = new Date();
    const entryTime = booking.actual_checkin_time ? new Date(booking.actual_checkin_time) : new Date(booking.start_time);

    const durationMs = Math.max(1000, checkoutTime.getTime() - entryTime.getTime());
    const durationMinutes = Math.ceil(durationMs / (1000 * 60));
    const billedHours = Math.max(1, Math.ceil(durationMinutes / 60));
    const hourlyRate = booking.hourly_rate;
    const baseAmount = billedHours * hourlyRate;
    const valetFee = booking.valet_requested === 1 ? (booking.amenity_fee || 100.0) : 0.0;
    const finalAmount = baseAmount + valetFee;

    res.json({
      booking_id: booking.id,
      parking_type: booking.parking_type || 'standard',
      slot_number: booking.slot_number,
      vehicle_number: booking.vehicle_number,
      checkin_time: entryTime.toISOString(),
      checkout_time: checkoutTime.toISOString(),
      duration_minutes: durationMinutes,
      billed_hours: billedHours,
      hourly_rate: hourlyRate,
      base_amount: baseAmount,
      valet_fee: valetFee,
      final_amount: finalAmount,
      ready_for_payment: true
    });
  } catch (err: any) {
    console.error('Checkout calculation error:', err);
    res.status(500).json({ error: 'Failed to calculate checkout fee.' });
  }
});
