import { Router } from 'express';
import { db } from '../db.ts';
import { requireAdmin, AuthenticatedRequest } from '../auth.ts';

export const parkingRouter = Router();

// GET /api/parking/slots - list all slots with areas, floor, and VIP details
parkingRouter.get('/slots', (req, res) => {
  try {
    const { area, floor, vehicle_type, status, parking_type } = req.query;

    let query = `
      SELECT
        s.id,
        s.slot_number,
        s.area_id,
        s.floor_id,
        s.vehicle_type,
        s.parking_type,
        s.status,
        s.hourly_rate,
        s.is_charging_slot,
        s.valet_available,
        s.occupied_by_vehicle,
        s.sensor_battery,
        s.updated_at,
        a.name as area_name,
        a.code as area_code,
        f.floor_number,
        f.floor_name
      FROM parking_slots s
      JOIN parking_areas a ON s.area_id = a.id
      JOIN parking_floors f ON s.floor_id = f.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (area && area !== 'all') {
      query += ' AND (s.area_id = ? OR a.code = ?)';
      params.push(area, area);
    }
    if (floor && floor !== 'all') {
      query += ' AND f.floor_number = ?';
      params.push(Number(floor));
    }
    if (vehicle_type && vehicle_type !== 'all') {
      query += ' AND s.vehicle_type = ?';
      params.push(vehicle_type);
    }
    if (status && status !== 'all') {
      query += ' AND s.status = ?';
      params.push(status);
    }
    if (parking_type && parking_type !== 'all') {
      query += ' AND s.parking_type = ?';
      params.push(parking_type);
    }

    query += ' ORDER BY CASE WHEN s.parking_type = \'vip\' THEN 0 ELSE 1 END, s.slot_number ASC';

    const slots = db.prepare(query).all(...params);
    res.json(slots);
  } catch (err: any) {
    console.error('Error fetching slots:', err);
    res.status(500).json({ error: 'Failed to retrieve parking slots.' });
  }
});

// GET /api/parking/available - available slots for instant booking
parkingRouter.get('/available', (req, res) => {
  try {
    const { vehicle_type, area_id, parking_type } = req.query;
    let query = `
      SELECT
        s.*,
        a.name as area_name,
        a.code as area_code,
        f.floor_name
      FROM parking_slots s
      JOIN parking_areas a ON s.area_id = a.id
      JOIN parking_floors f ON s.floor_id = f.id
      WHERE s.status = 'available'
    `;
    const params: any[] = [];

    if (vehicle_type) {
      query += ' AND s.vehicle_type = ?';
      params.push(vehicle_type);
    }
    if (area_id) {
      query += ' AND s.area_id = ?';
      params.push(area_id);
    }
    if (parking_type && parking_type !== 'all') {
      query += ' AND s.parking_type = ?';
      params.push(parking_type);
    }

    query += ' ORDER BY CASE WHEN s.parking_type = \'vip\' THEN 0 ELSE 1 END, s.slot_number ASC';
    const slots = db.prepare(query).all(...params);
    res.json(slots);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve available slots.' });
  }
});

// GET /api/parking/areas - areas with counts
parkingRouter.get('/areas', (req, res) => {
  try {
    const areas = db.prepare(`
      SELECT
        a.*,
        COUNT(s.id) as total_slots,
        SUM(CASE WHEN s.status = 'available' THEN 1 ELSE 0 END) as available_slots,
        SUM(CASE WHEN s.status = 'occupied' THEN 1 ELSE 0 END) as occupied_slots,
        SUM(CASE WHEN s.status = 'reserved' THEN 1 ELSE 0 END) as reserved_slots,
        SUM(CASE WHEN s.status = 'maintenance' THEN 1 ELSE 0 END) as maintenance_slots,
        SUM(CASE WHEN s.parking_type = 'vip' THEN 1 ELSE 0 END) as vip_slots,
        SUM(CASE WHEN s.parking_type = 'standard' THEN 1 ELSE 0 END) as standard_slots
      FROM parking_areas a
      LEFT JOIN parking_slots s ON a.id = s.area_id
      GROUP BY a.id
      ORDER BY a.code ASC
    `).all();

    const floors = db.prepare('SELECT * FROM parking_floors ORDER BY area_id, floor_number').all();

    res.json({ areas, floors });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve parking areas.' });
  }
});

// GET /api/parking/rates - current hourly rates for Standard and VIP
parkingRouter.get('/rates', (req, res) => {
  try {
    const rates = db.prepare('SELECT * FROM parking_rates ORDER BY parking_type DESC, rate_per_hour ASC').all();
    res.json(rates);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve parking rates.' });
  }
});

// POST /api/parking/slots (Admin: add new slot)
parkingRouter.post('/slots', requireAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const { slot_number, area_id, floor_id, vehicle_type, parking_type, hourly_rate, is_charging_slot, valet_available } = req.body;

    if (!slot_number || !area_id || !floor_id || !vehicle_type || hourly_rate === undefined) {
      return res.status(400).json({ error: 'All fields (slot number, area, floor, vehicle type, hourly rate) are required.' });
    }

    const slotClean = slot_number.trim().toUpperCase();
    const existing = db.prepare('SELECT id FROM parking_slots WHERE slot_number = ?').get(slotClean);
    if (existing) {
      return res.status(409).json({ error: `Slot number "${slotClean}" already exists.` });
    }

    const slotId = `s-${slotClean.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString(36)}`;
    const pType = parking_type === 'vip' ? 'vip' : 'standard';

    db.prepare(`
      INSERT INTO parking_slots (id, slot_number, area_id, floor_id, vehicle_type, parking_type, status, hourly_rate, is_charging_slot, valet_available)
      VALUES (?, ?, ?, ?, ?, ?, 'available', ?, ?, ?)
    `).run(slotId, slotClean, area_id, floor_id, vehicle_type, pType, Number(hourly_rate), is_charging_slot ? 1 : 0, valet_available ? 1 : 0);

    res.status(201).json({ message: `${pType.toUpperCase()} Parking slot created successfully!`, slotId });
  } catch (err: any) {
    console.error('Add slot error:', err);
    res.status(500).json({ error: 'Failed to create parking slot.' });
  }
});

// PUT /api/parking/slots/:id (Admin: edit slot details or status override)
parkingRouter.put('/slots/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { status, hourly_rate, is_charging_slot, valet_available, vehicle_type, parking_type, occupied_by_vehicle } = req.body;

    const existing = db.prepare('SELECT * FROM parking_slots WHERE id = ?').get(id) as any;
    if (!existing) {
      return res.status(404).json({ error: 'Parking slot not found.' });
    }

    const newStatus = status || existing.status;
    const newRate = hourly_rate !== undefined ? Number(hourly_rate) : existing.hourly_rate;
    const newCharging = is_charging_slot !== undefined ? (is_charging_slot ? 1 : 0) : existing.is_charging_slot;
    const newValet = valet_available !== undefined ? (valet_available ? 1 : 0) : (existing.valet_available || 0);
    const newType = vehicle_type || existing.vehicle_type;
    const newParkingType = parking_type || existing.parking_type || 'standard';
    const newVehicle = occupied_by_vehicle !== undefined ? occupied_by_vehicle : existing.occupied_by_vehicle;

    db.prepare(`
      UPDATE parking_slots
      SET status = ?, hourly_rate = ?, is_charging_slot = ?, valet_available = ?, vehicle_type = ?, parking_type = ?, occupied_by_vehicle = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(newStatus, newRate, newCharging, newValet, newType, newParkingType, newVehicle, id);

    res.json({ message: 'Parking slot updated successfully.' });
  } catch (err: any) {
    console.error('Update slot error:', err);
    res.status(500).json({ error: 'Failed to update parking slot.' });
  }
});

// DELETE /api/parking/slots/:id (Admin: safe delete)
parkingRouter.delete('/slots/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const activeBooking = db.prepare(`
      SELECT id FROM bookings WHERE slot_id = ? AND status IN ('confirmed', 'active')
    `).get(id);

    if (activeBooking) {
      return res.status(400).json({
        error: 'Cannot delete this slot because it currently has an active or confirmed booking. Cancel or complete the booking first.'
      });
    }

    db.prepare('DELETE FROM parking_slots WHERE id = ?').run(id);
    res.json({ message: 'Parking slot deleted successfully.' });
  } catch (err: any) {
    console.error('Delete slot error:', err);
    res.status(500).json({ error: 'Failed to delete parking slot.' });
  }
});

// PUT /api/parking/rates (Admin: update pricing for Standard and VIP)
parkingRouter.put('/rates', requireAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const { rates } = req.body;
    if (!Array.isArray(rates)) {
      return res.status(400).json({ error: 'Rates array expected.' });
    }

    const updateRateStmt = db.prepare(`
      INSERT INTO parking_rates (id, vehicle_type, parking_type, rate_per_hour, updated_at)
      VALUES (?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET rate_per_hour = excluded.rate_per_hour, updated_at = datetime('now')
    `);

    const updateSlotRates = db.prepare(`
      UPDATE parking_slots
      SET hourly_rate = ?
      WHERE vehicle_type = ? AND parking_type = ?
    `);

    const transaction = db.transaction(() => {
      for (const r of rates) {
        const id = r.id || `rate-${r.parking_type || 'std'}-${r.vehicle_type?.toLowerCase()}`;
        updateRateStmt.run(id, r.vehicle_type, r.parking_type || 'standard', Number(r.rate_per_hour));
        updateSlotRates.run(Number(r.rate_per_hour), r.vehicle_type, r.parking_type || 'standard');
      }
    });

    transaction();
    res.json({ message: 'Parking rates updated successfully across the system.' });
  } catch (err: any) {
    console.error('Update rates error:', err);
    res.status(500).json({ error: 'Failed to update parking rates.' });
  }
});
