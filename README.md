# SMART PARKING SLOT MANAGEMENT SYSTEM

A full-stack, real-time intelligent parking platform engineered for smart-city transportation facilities, multi-deck parking terminals, and automated barrier operations.

---

## 1. System Overview & Technology Stack

The application provides a live, interactive web application with real SQLite database persistence, JWT authentication, dynamic bay status visualization, automated fee calculation, QR gate passes, and comprehensive admin analytics.

### Runtime Environment (AI Studio Full-Stack Node/Express + SQLite):
- **Frontend**: React 19, Tailwind CSS v4, Lucide React icons, Plus Jakarta Sans & JetBrains Mono typography
- **Server Entry**: Express 4 with Vite middlewares on Port 3000 (`server.ts`)
- **Database**: SQLite3 in WAL mode (`better-sqlite3`), persisted in `./parking.db`
- **Security**: Bcrypt password hashing, JWT bearer tokens, role-based authorization

### Python Flask Backend Package (Included for College Project Submission):
- Located in `/backend/`
- **Framework**: Python Flask 3.0, Flask-CORS, Flask-SQLAlchemy
- **ORM & Database**: SQLAlchemy with SQLite
- **Security & QR**: PyJWT, Werkzeug password hashing, `qrcode` library

---

## 2. Key Modules & Functional Architecture

### A. Real-Time Bay Status Visualization
Individual parking bays are rendered with standardized color states:
- **GREEN**: Available (sensor clear, ready for reservation or drive-in)
- **RED**: Occupied (vehicle currently parked, license plate displayed)
- **YELLOW**: Reserved (held for driver reservation, awaiting gate arrival)
- **GREY**: Maintenance (charger service or asphalt painting)

### B. Parking Fee Calculation
Automatic formula executed during vehicle check-out:
$$\text{Total Fee} = \text{Billed Hours} \times \text{Hourly Tariff}$$
- Partial hours are automatically rounded up to the next full hour.
- Minimum billable duration is 1 hour.
- Configurable base rates:
  - Two-Wheelers: ₹10 / hour
  - Four-Wheelers: ₹20 / hour
  - Electric Vehicles (EV): ₹15 / hour (includes 22kW fast charging)

### C. Gate Barrier Check-In & Check-Out
- **Check-In**: Driver or gate attendant enters booking ID or scans QR code. Validates vehicle plate, shifts bay to **Occupied**, and starts active parking timer.
- **Check-Out**: Computes actual duration from entry timestamp, rounds up billable hours, displays itemized fee breakdown, and redirects to payment.
- **Settlement**: Supports UPI (dynamic QR), Cash at booth, and Online Card Gateway (test sandbox). Generates GST-compliant official tax invoice.

### D. Overlap Prevention
The system enforces database constraints:
$$\text{Overlap Condition}: \quad (\text{Existing Start} < \text{New End}) \land (\text{Existing End} > \text{New Start})$$
Double-booking of the same bay during overlapping time periods is blocked at both database and API levels.

---

## 3. Demo Credentials

| Role | Email | Password | Features Accessible |
| :--- | :--- | :--- | :--- |
| **Admin Supervisor** | `admin@smartparking.com` | `admin123` | Full dashboard, slot CRUD, rates manager, user deactivation, sensor simulation, CSV export |
| **Demo Driver (Car)** | `rajesh@example.com` | `user123` | Bay booking, QR pass, active parking check-in/out, receipts |
| **Demo Driver (EV)** | `priya@example.com` | `user123` | EV bay booking, fast charger status, reservations |

*Tip: Click the one-click demo credentials buttons on the login modal or the top bar demo role switcher (`User` / `Admin`) to quickly toggle views during demonstrations.*

---

## 4. How to Run the Application

### Option 1: Live Interactive Node/Express + SQLite Server (Active Dev Server)
The live application runs on Port 3000:
```bash
npm run dev
# Starts tsx server.ts with Vite middlewares and SQLite database
```

To build for production:
```bash
npm run build
npm start
```

### Option 2: Running the Python Flask Backend
If you wish to run the standalone Flask backend:
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python seed.py     # Initializes SQLite tables & seeds default data
python app.py      # Starts Flask server at http://127.0.0.1:5000
```

To run the automated backend test suite:
```bash
python -m unittest backend/test_api.py
```

---

## 5. Verification Checklist for Evaluators

1. **User Registration & Login**: Test registering a new driver with vehicle registration plate. Verify password validation.
2. **Real-Time Visualizer**: Navigate to *Live Parking Grid*. Observe real-time bay colors (Green, Red, Yellow, Grey). Click any slot to view detailed specifications.
3. **Slot Reservation**: Select an available slot (e.g. `A-102` or `B-102`), select duration, and confirm. Verify cryptographic QR code pass is generated.
4. **Barrier Check-In**: Open the gate terminal, enter the booking ID, and click *Confirm Check-In*. Observe slot status instantly transition from *Reserved* to *Occupied* on the map.
5. **Exit Settlement & Fee Calculation**: Check out the active booking. Verify duration calculation and formula $Duration \times Rate$.
6. **Payment & Receipt**: Settle using UPI or Cash. Print or save the official tax invoice receipt.
7. **Admin Controls**: Switch to Admin mode. Add a new parking bay, override status, modify tariffs in *Tariff Manager*, deactivate a user, and export the booking report to CSV.
8. **IoT Sensor Simulation**: In Admin Dashboard, toggle any bay sensor to simulate hardware vehicle arrival or departure.
