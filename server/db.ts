import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';

const dbPath = path.resolve(process.cwd(), 'parking.db');
export const db = new Database(dbPath);

// Enable WAL mode and foreign keys for high reliability and concurrency
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      vehicle_number TEXT,
      vehicle_type TEXT DEFAULT 'Car',
      role TEXT NOT NULL DEFAULT 'user', -- 'user' or 'admin'
      is_active INTEGER NOT NULL DEFAULT 1,
      reset_token TEXT,
      reset_token_expiry TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS parking_areas (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      total_floors INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS parking_floors (
      id TEXT PRIMARY KEY,
      area_id TEXT NOT NULL,
      floor_number INTEGER NOT NULL,
      floor_name TEXT NOT NULL,
      FOREIGN KEY (area_id) REFERENCES parking_areas(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS parking_rates (
      id TEXT PRIMARY KEY,
      vehicle_type TEXT NOT NULL, -- 'Car', 'Bike', 'SUV', 'Luxury Car'
      parking_type TEXT NOT NULL DEFAULT 'standard', -- 'standard' or 'vip'
      rate_per_hour REAL NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS parking_slots (
      id TEXT PRIMARY KEY,
      slot_number TEXT UNIQUE NOT NULL,
      area_id TEXT NOT NULL,
      floor_id TEXT NOT NULL,
      vehicle_type TEXT NOT NULL, -- 'Car', 'Bike', 'SUV', 'Luxury Car'
      parking_type TEXT NOT NULL DEFAULT 'standard', -- 'standard' or 'vip'
      status TEXT NOT NULL DEFAULT 'available', -- 'available', 'occupied', 'reserved', 'maintenance'
      hourly_rate REAL NOT NULL,
      is_charging_slot INTEGER NOT NULL DEFAULT 0,
      valet_available INTEGER NOT NULL DEFAULT 0,
      occupied_by_vehicle TEXT,
      sensor_battery INTEGER DEFAULT 98,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (area_id) REFERENCES parking_areas(id) ON DELETE CASCADE,
      FOREIGN KEY (floor_id) REFERENCES parking_floors(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      slot_id TEXT NOT NULL,
      parking_type TEXT NOT NULL DEFAULT 'standard', -- 'standard' or 'vip'
      vehicle_number TEXT NOT NULL,
      vehicle_type TEXT NOT NULL,
      start_time TEXT NOT NULL,
      expected_end_time TEXT NOT NULL,
      actual_checkin_time TEXT,
      actual_checkout_time TEXT,
      valet_requested INTEGER NOT NULL DEFAULT 0,
      amenity_fee REAL NOT NULL DEFAULT 0,
      estimated_amount REAL NOT NULL,
      final_amount REAL,
      status TEXT NOT NULL DEFAULT 'confirmed', -- 'pending', 'confirmed', 'active', 'completed', 'cancelled'
      qr_code_hash TEXT NOT NULL,
      qr_verified INTEGER NOT NULL DEFAULT 0,
      qr_verified_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (slot_id) REFERENCES parking_slots(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL, -- 'upi', 'credit_card', 'debit_card', 'net_banking', 'cash'
      payment_status TEXT NOT NULL DEFAULT 'paid', -- 'paid', 'pending', 'failed', 'refunded'
      transaction_ref TEXT NOT NULL,
      paid_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'booking',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      slot_id TEXT,
      event_type TEXT NOT NULL,
      description TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Run schema migrations for existing tables if needed
  migrateSchema();

  // Ensure admin accounts admin@gmail.com and admin@gmaill.com exist with password admin#123
  ensureAdminAccount();

  // Clear statistically added mock dummy vehicles and mock bookings
  clearStatisticallyAddedVehicles();

  // Seed default data if empty
  seedInitialData();
}

export function ensureAdminAccount() {
  try {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync('admin#123', salt);

    // Primary requested admin: admin@gmail.com
    const existingGmail = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@gmail.com') as any;
    if (!existingGmail) {
      db.prepare(`
        INSERT INTO users (id, name, email, phone, password_hash, vehicle_number, vehicle_type, role, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'admin', 1)
      `).run('usr-admin-gmail', 'Facility Administrator', 'admin@gmail.com', '9876543210', hash, 'KA-01-ADM-01', 'SUV');
    } else {
      db.prepare("UPDATE users SET password_hash = ?, role = 'admin', is_active = 1 WHERE email = ?").run(hash, 'admin@gmail.com');
    }

    // Alias: admin@gmaill.com
    const existingGmaill = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@gmaill.com') as any;
    if (!existingGmaill) {
      db.prepare(`
        INSERT INTO users (id, name, email, phone, password_hash, vehicle_number, vehicle_type, role, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'admin', 1)
      `).run('usr-admin-gmaill', 'Facility Administrator', 'admin@gmaill.com', '9876543210', hash, 'KA-01-ADM-01', 'SUV');
    } else {
      db.prepare("UPDATE users SET password_hash = ?, role = 'admin', is_active = 1 WHERE email = ?").run(hash, 'admin@gmaill.com');
    }
  } catch (err) {
    console.error('Error ensuring admin account:', err);
  }
}

export function clearStatisticallyAddedVehicles() {
  try {
    // Delete legacy mock dummy bookings
    db.prepare("DELETE FROM bookings WHERE id IN ('STD-BK-1001', 'VIP-BK-2001')").run();

    // Clear statically added vehicles
    db.prepare(`
      UPDATE parking_slots
      SET status = 'available', occupied_by_vehicle = NULL
      WHERE occupied_by_vehicle IN ('KA-01-VIP-0007', 'KA-03-MJ-7821', 'DL-01-CX-4421', 'KA-05-EV-4091', 'KA-04-TW-1932')
         OR id NOT IN (SELECT slot_id FROM bookings WHERE status IN ('confirmed', 'active'))
    `).run();

    // Synchronize only real customer bookings if any exist
    const liveBookings = db.prepare("SELECT * FROM bookings WHERE status IN ('confirmed', 'active')").all() as any[];
    for (const b of liveBookings) {
      if (b.status === 'active') {
        db.prepare("UPDATE parking_slots SET status = 'occupied', occupied_by_vehicle = ? WHERE id = ?").run(b.vehicle_number, b.slot_id);
      } else if (b.status === 'confirmed') {
        db.prepare("UPDATE parking_slots SET status = 'reserved', occupied_by_vehicle = NULL WHERE id = ?").run(b.slot_id);
      }
    }
  } catch (err) {
    console.error('Error clearing statistically added vehicles:', err);
  }
}

function migrateSchema() {
  const addColumnIfNotExists = (table: string, column: string, def: string) => {
    try {
      const info = db.prepare(`PRAGMA table_info(${table})`).all() as any[];
      const exists = info.some(col => col.name === column);
      if (!exists) {
        db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${def}`);
      }
    } catch (e) {
      // Ignore if table doesn't exist yet
    }
  };

  // users table migrations
  addColumnIfNotExists('users', 'reset_token', 'TEXT');
  addColumnIfNotExists('users', 'reset_token_expiry', 'TEXT');

  // parking_slots migrations
  addColumnIfNotExists('parking_slots', 'parking_type', "TEXT NOT NULL DEFAULT 'standard'");
  addColumnIfNotExists('parking_slots', 'valet_available', 'INTEGER NOT NULL DEFAULT 0');

  // bookings migrations
  addColumnIfNotExists('bookings', 'parking_type', "TEXT NOT NULL DEFAULT 'standard'");
  addColumnIfNotExists('bookings', 'valet_requested', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfNotExists('bookings', 'amenity_fee', 'REAL NOT NULL DEFAULT 0');
  addColumnIfNotExists('bookings', 'qr_verified', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfNotExists('bookings', 'qr_verified_at', 'TEXT');

  // parking_rates migrations
  addColumnIfNotExists('parking_rates', 'parking_type', "TEXT NOT NULL DEFAULT 'standard'");
}

function seedInitialData() {
  const userCount = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count;
  if (userCount > 0) {
    // Check if VIP slots exist, if not seed VIP slots
    const vipCount = (db.prepare("SELECT COUNT(*) as count FROM parking_slots WHERE parking_type = 'vip'").get() as { count: number }).count;
    if (vipCount === 0) {
      seedVipSlots();
    }
    return;
  }

  const salt = bcrypt.genSaltSync(10);
  const adminPasswordHash = bcrypt.hashSync('Admin@123', salt);
  const userPasswordHash = bcrypt.hashSync('User@123', salt);

  // 1. Insert Default Rates (Standard + VIP)
  const insertRate = db.prepare('INSERT INTO parking_rates (id, vehicle_type, parking_type, rate_per_hour, updated_at) VALUES (?, ?, ?, ?, datetime(\'now\'))');
  insertRate.run('rate-std-bike', 'Bike', 'standard', 10.0);
  insertRate.run('rate-std-car', 'Car', 'standard', 20.0);
  insertRate.run('rate-std-suv', 'SUV', 'standard', 25.0);
  insertRate.run('rate-vip-car', 'Car', 'vip', 50.0);
  insertRate.run('rate-vip-suv', 'SUV', 'vip', 55.0);
  insertRate.run('rate-vip-lux', 'Luxury Car', 'vip', 60.0);

  // 2. Insert Admin User
  const insertUser = db.prepare(`
    INSERT INTO users (id, name, email, phone, password_hash, vehicle_number, vehicle_type, role, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))
  `);

  insertUser.run('usr-admin-1', 'Chief Administrator', 'admin@smartparking.com', '9876543210', adminPasswordHash, 'KA-01-AD-0001', 'Car', 'admin', 1, '-10 days');

  // 3. Insert Parking Areas
  const insertArea = db.prepare('INSERT INTO parking_areas (id, code, name, description, total_floors) VALUES (?, ?, ?, ?, ?)');
  insertArea.run('area-a', 'Area A', 'North Wing Premium & VIP Plaza', 'Covered automated multi-deck with VIP valet bays and luxury car zones', 2);
  insertArea.run('area-b', 'Area B', 'Central Standard & EV Hub', 'Standard four-wheelers and 22kW fast chargers', 2);
  insertArea.run('area-c', 'Area C', 'South Wing Two-Wheeler Plaza', 'Dedicated shaded bays for motorbikes and scooters', 1);

  // 4. Insert Parking Floors
  const insertFloor = db.prepare('INSERT INTO parking_floors (id, area_id, floor_number, floor_name) VALUES (?, ?, ?, ?)');
  insertFloor.run('flr-a-1', 'area-a', 1, 'Floor 1 (VIP & Executive Ground Deck)');
  insertFloor.run('flr-a-2', 'area-a', 2, 'Floor 2 (Standard Covered Deck)');
  insertFloor.run('flr-b-1', 'area-b', 1, 'Floor 1 (Standard & EV Bay)');
  insertFloor.run('flr-b-2', 'area-b', 2, 'Floor 2 (Standard Compact)');
  insertFloor.run('flr-c-1', 'area-c', 1, 'Ground Floor (Two-Wheelers)');

  // 5. Insert Slots (Standard & VIP)
  seedSlots();
}

function seedVipSlots() {
  const insertSlot = db.prepare(`
    INSERT OR REPLACE INTO parking_slots (id, slot_number, area_id, floor_id, vehicle_type, parking_type, status, hourly_rate, is_charging_slot, valet_available, occupied_by_vehicle, sensor_battery)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertSlot.run('s-vip101', 'VIP-101', 'area-a', 'flr-a-1', 'Luxury Car', 'vip', 'available', 60.0, 1, 1, null, 99);
  insertSlot.run('s-vip102', 'VIP-102', 'area-a', 'flr-a-1', 'Luxury Car', 'vip', 'available', 60.0, 1, 1, null, 98);
  insertSlot.run('s-vip103', 'VIP-103', 'area-a', 'flr-a-1', 'SUV', 'vip', 'available', 55.0, 0, 1, null, 95);
  insertSlot.run('s-vip104', 'VIP-104', 'area-a', 'flr-a-1', 'Car', 'vip', 'available', 50.0, 0, 1, null, 97);
  insertSlot.run('s-vip105', 'VIP-105', 'area-a', 'flr-a-2', 'Luxury Car', 'vip', 'available', 60.0, 1, 1, null, 99);
  insertSlot.run('s-vip106', 'VIP-106', 'area-a', 'flr-a-2', 'SUV', 'vip', 'available', 55.0, 0, 1, null, 98);
}

function seedSlots() {
  const insertSlot = db.prepare(`
    INSERT INTO parking_slots (id, slot_number, area_id, floor_id, vehicle_type, parking_type, status, hourly_rate, is_charging_slot, valet_available, occupied_by_vehicle, sensor_battery)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Premium VIP Slots in Area A Ground Floor
  insertSlot.run('s-vip101', 'VIP-101', 'area-a', 'flr-a-1', 'Luxury Car', 'vip', 'available', 60.0, 1, 1, null, 99);
  insertSlot.run('s-vip102', 'VIP-102', 'area-a', 'flr-a-1', 'Luxury Car', 'vip', 'available', 60.0, 1, 1, null, 98);
  insertSlot.run('s-vip103', 'VIP-103', 'area-a', 'flr-a-1', 'SUV', 'vip', 'available', 55.0, 0, 1, null, 95);
  insertSlot.run('s-vip104', 'VIP-104', 'area-a', 'flr-a-1', 'Car', 'vip', 'available', 50.0, 0, 1, null, 97);
  insertSlot.run('s-vip105', 'VIP-105', 'area-a', 'flr-a-2', 'Luxury Car', 'vip', 'available', 60.0, 1, 1, null, 99);
  insertSlot.run('s-vip106', 'VIP-106', 'area-a', 'flr-a-2', 'SUV', 'vip', 'available', 55.0, 0, 1, null, 98);

  // Area A Standard Slots (Cars & SUVs)
  insertSlot.run('s-a101', 'A-101', 'area-a', 'flr-a-1', 'Car', 'standard', 'available', 20.0, 0, 0, null, 99);
  insertSlot.run('s-a102', 'A-102', 'area-a', 'flr-a-1', 'Car', 'standard', 'available', 20.0, 0, 0, null, 98);
  insertSlot.run('s-a103', 'A-103', 'area-a', 'flr-a-1', 'SUV', 'standard', 'available', 25.0, 0, 0, null, 95);
  insertSlot.run('s-a104', 'A-104', 'area-a', 'flr-a-1', 'Car', 'standard', 'available', 20.0, 0, 0, null, 97);
  insertSlot.run('s-a105', 'A-105', 'area-a', 'flr-a-1', 'Car', 'standard', 'available', 20.0, 0, 0, null, 96);
  insertSlot.run('s-a106', 'A-106', 'area-a', 'flr-a-1', 'SUV', 'standard', 'available', 25.0, 0, 0, null, 94);

  // Area A Floor 2 (Standard)
  insertSlot.run('s-a201', 'A-201', 'area-a', 'flr-a-2', 'Car', 'standard', 'available', 20.0, 0, 0, null, 96);
  insertSlot.run('s-a202', 'A-202', 'area-a', 'flr-a-2', 'Car', 'standard', 'available', 20.0, 0, 0, null, 97);
  insertSlot.run('s-a203', 'A-203', 'area-a', 'flr-a-2', 'SUV', 'standard', 'available', 25.0, 0, 0, null, 99);
  insertSlot.run('s-a204', 'A-204', 'area-a', 'flr-a-2', 'Car', 'standard', 'available', 20.0, 0, 0, null, 93);

  // Area B Floor 1 & 2 (Standard & EV)
  insertSlot.run('s-b101', 'B-101', 'area-b', 'flr-b-1', 'Car', 'standard', 'available', 20.0, 1, 0, null, 99);
  insertSlot.run('s-b102', 'B-102', 'area-b', 'flr-b-1', 'Car', 'standard', 'available', 20.0, 1, 0, null, 98);
  insertSlot.run('s-b103', 'B-103', 'area-b', 'flr-b-1', 'SUV', 'standard', 'available', 25.0, 1, 0, null, 96);
  insertSlot.run('s-b104', 'B-104', 'area-b', 'flr-b-1', 'Car', 'standard', 'available', 20.0, 0, 0, null, 94);
  insertSlot.run('s-b201', 'B-201', 'area-b', 'flr-b-2', 'Car', 'standard', 'available', 20.0, 0, 0, null, 97);
  insertSlot.run('s-b202', 'B-202', 'area-b', 'flr-b-2', 'SUV', 'standard', 'available', 25.0, 0, 0, null, 99);

  // Area C (Two-Wheelers / Bikes)
  insertSlot.run('s-c101', 'C-101', 'area-c', 'flr-c-1', 'Bike', 'standard', 'available', 10.0, 0, 0, null, 98);
  insertSlot.run('s-c102', 'C-102', 'area-c', 'flr-c-1', 'Bike', 'standard', 'available', 10.0, 0, 0, null, 97);
  insertSlot.run('s-c103', 'C-103', 'area-c', 'flr-c-1', 'Bike', 'standard', 'available', 10.0, 0, 0, null, 99);
  insertSlot.run('s-c104', 'C-104', 'area-c', 'flr-c-1', 'Bike', 'standard', 'available', 10.0, 0, 0, null, 95);
  insertSlot.run('s-c105', 'C-105', 'area-c', 'flr-c-1', 'Bike', 'standard', 'available', 10.0, 0, 0, null, 92);
  insertSlot.run('s-c106', 'C-106', 'area-c', 'flr-c-1', 'Bike', 'standard', 'available', 10.0, 0, 0, null, 94);
}
