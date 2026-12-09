import { Router } from 'express';
import { db } from '../db.ts';
import { requireAuth, AuthenticatedRequest } from '../auth.ts';

export const paymentRouter = Router();

// POST /api/payments - process payment with simulation options and prevent duplicates
paymentRouter.post('/', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const { booking_id, amount, payment_method, simulate_failure } = req.body;

    if (!booking_id || amount === undefined || !payment_method) {
      return res.status(400).json({ error: 'Booking ID, amount, and payment method are required.' });
    }

    const booking = db.prepare(`
      SELECT b.*, s.slot_number, s.hourly_rate, s.parking_type as slot_parking_type
      FROM bookings b
      JOIN parking_slots s ON b.slot_id = s.id
      WHERE b.id = ?
    `).get(booking_id) as any;

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({ error: 'Payment has ALREADY been settled for this reservation. Duplicate payment prevented.' });
    }

    // Check if an existing paid transaction already exists
    const existingPayment = db.prepare('SELECT id, transaction_ref FROM payments WHERE booking_id = ? AND payment_status = \'paid\'').get(booking_id) as any;
    if (existingPayment) {
      return res.status(400).json({ error: `Payment already completed under Transaction Reference ${existingPayment.transaction_ref}.` });
    }

    // Support simulated payment failure
    if (simulate_failure) {
      const failTxnRef = `FAIL-${payment_method.toUpperCase().slice(0, 3)}-${Date.now().toString(36).toUpperCase()}`;
      db.prepare(`
        INSERT INTO payments (id, booking_id, user_id, amount, payment_method, payment_status, transaction_ref, paid_at)
        VALUES (?, ?, ?, ?, ?, 'failed', ?, datetime('now'))
      `).run(`PAY-FAIL-${Date.now()}`, booking_id, booking.user_id, Number(amount), payment_method, failTxnRef);

      return res.status(402).json({
        error: 'Simulated payment failed: Card declined or bank network timeout. Please retry with another payment option.'
      });
    }

    // Generate unique transaction reference
    const txnPrefix = payment_method.toUpperCase().replace('_', '').slice(0, 4);
    const txnRef = `TXN-${txnPrefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const paymentId = `PAY-${Date.now().toString(36).toUpperCase()}`;
    const paidAt = new Date().toISOString();

    const paymentTx = db.transaction(() => {
      // 1. Insert payment record
      db.prepare(`
        INSERT INTO payments (id, booking_id, user_id, amount, payment_method, payment_status, transaction_ref, paid_at)
        VALUES (?, ?, ?, ?, ?, 'paid', ?, ?)
      `).run(paymentId, booking_id, booking.user_id, Number(amount), payment_method, txnRef, paidAt);

      // 2. Mark booking completed and store final amount & checkout time
      db.prepare(`
        UPDATE bookings
        SET status = 'completed',
            final_amount = ?,
            actual_checkout_time = COALESCE(actual_checkout_time, ?)
        WHERE id = ?
      `).run(Number(amount), paidAt, booking_id);

      // 3. Mark parking slot available and clear vehicle
      db.prepare(`
        UPDATE parking_slots
        SET status = 'available', occupied_by_vehicle = NULL, updated_at = datetime('now')
        WHERE id = ?
      `).run(booking.slot_id);

      // 4. Send notification
      db.prepare(`
        INSERT INTO notifications (id, user_id, title, message, type)
        VALUES (?, ?, 'Payment Received & Barrier Opened', ?, 'payment')
      `).run(
        `notif-${Date.now()}`,
        booking.user_id,
        `Payment of ₹${amount} received via ${payment_method.replace('_', ' ').toUpperCase()}. Bay ${booking.slot_number} cleared. Official tax receipt ready!`
      );

      // 5. Activity log
      db.prepare(`
        INSERT INTO activity_logs (id, slot_id, event_type, description)
        VALUES (?, ?, 'CHECK_OUT_PAYMENT', ?)
      `).run(`log-${Date.now()}`, booking.slot_id, `Vehicle ${booking.vehicle_number} checked out, ₹${amount} paid (${txnRef})`);
    });

    paymentTx();

    // Fetch full receipt details
    const receipt = db.prepare(`
      SELECT
        p.*,
        b.parking_type,
        b.vehicle_number,
        b.vehicle_type,
        b.valet_requested,
        b.amenity_fee,
        b.start_time,
        b.expected_end_time,
        b.actual_checkin_time,
        b.actual_checkout_time,
        b.qr_code_hash,
        s.slot_number,
        s.hourly_rate,
        a.name as area_name,
        a.code as area_code,
        u.name as user_name,
        u.email as user_email
      FROM payments p
      JOIN bookings b ON p.booking_id = b.id
      JOIN parking_slots s ON b.slot_id = s.id
      JOIN parking_areas a ON s.area_id = a.id
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `).get(paymentId);

    res.status(201).json({
      message: 'Payment verified and transaction completed successfully!',
      payment: receipt
    });
  } catch (err: any) {
    console.error('Payment error:', err);
    res.status(500).json({ error: 'Payment processing failed. Please try again.' });
  }
});

// GET /api/payments - payment history
paymentRouter.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    let query = `
      SELECT
        p.*,
        b.parking_type,
        b.vehicle_number,
        b.vehicle_type,
        s.slot_number,
        a.name as area_name,
        u.name as user_name,
        u.email as user_email
      FROM payments p
      JOIN bookings b ON p.booking_id = b.id
      JOIN parking_slots s ON b.slot_id = s.id
      JOIN parking_areas a ON s.area_id = a.id
      JOIN users u ON p.user_id = u.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (user.role !== 'admin') {
      query += ' AND p.user_id = ?';
      params.push(user.id);
    }

    query += ' ORDER BY p.paid_at DESC';

    const payments = db.prepare(query).all(...params);
    res.json(payments);
  } catch (err: any) {
    console.error('Fetch payments error:', err);
    res.status(500).json({ error: 'Failed to retrieve payments.' });
  }
});

// GET /api/payments/:id - single payment receipt
paymentRouter.get('/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const { id } = req.params;

    const receipt = db.prepare(`
      SELECT
        p.*,
        b.parking_type,
        b.vehicle_number,
        b.vehicle_type,
        b.valet_requested,
        b.amenity_fee,
        b.start_time,
        b.expected_end_time,
        b.actual_checkin_time,
        b.actual_checkout_time,
        b.qr_code_hash,
        s.slot_number,
        s.hourly_rate,
        a.name as area_name,
        a.code as area_code,
        f.floor_name,
        u.name as user_name,
        u.email as user_email,
        u.phone as user_phone
      FROM payments p
      JOIN bookings b ON p.booking_id = b.id
      JOIN parking_slots s ON b.slot_id = s.id
      JOIN parking_areas a ON s.area_id = a.id
      JOIN parking_floors f ON s.floor_id = f.id
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `).get(id) as any;

    if (!receipt) {
      return res.status(404).json({ error: 'Payment record not found.' });
    }

    if (user.role !== 'admin' && receipt.user_id !== user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    res.json(receipt);
  } catch (err: any) {
    console.error('Fetch receipt error:', err);
    res.status(500).json({ error: 'Failed to fetch receipt.' });
  }
});
