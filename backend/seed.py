import os
import uuid
from datetime import datetime, timedelta
from backend.app import create_app
from backend.app.models import db
from backend.app.models.user import User
from backend.app.models.parking import ParkingArea, ParkingFloor, ParkingSlot, ParkingRate
from backend.app.models.booking import Booking
from backend.app.models.payment import Payment, Notification, ActivityLog

app = create_app()

with app.app_context():
    print("Initializing and seeding SQLite database...")
    db.create_all()

    if User.query.count() > 0:
        print("Database already contains data. Skipping re-seed.")
        exit(0)

    # 1. Rates
    r1 = ParkingRate(id='rate-2w', vehicle_type='two_wheeler', rate_per_hour=10.0)
    r2 = ParkingRate(id='rate-4w', vehicle_type='four_wheeler', rate_per_hour=20.0)
    r3 = ParkingRate(id='rate-ev', vehicle_type='electric_vehicle', rate_per_hour=15.0)
    db.session.add_all([r1, r2, r3])

    # 2. Users
    admin = User(
        id='usr-admin-1',
        name='Chief Administrator',
        email='admin@smartparking.com',
        phone='+91 98765 43210',
        vehicle_number='KA-01-AD-0001',
        vehicle_type='four_wheeler',
        role='admin',
        is_active=1
    )
    admin.set_password('admin123')

    user1 = User(
        id='usr-demo-1',
        name='Rajesh Sharma',
        email='rajesh@example.com',
        phone='+91 98450 11223',
        vehicle_number='KA-03-MJ-7821',
        vehicle_type='four_wheeler',
        role='user',
        is_active=1
    )
    user1.set_password('user123')

    user2 = User(
        id='usr-demo-2',
        name='Priya Patel',
        email='priya@example.com',
        phone='+91 97312 44556',
        vehicle_number='KA-05-EV-4091',
        vehicle_type='electric_vehicle',
        role='user',
        is_active=1
    )
    user2.set_password('user123')

    db.session.add_all([admin, user1, user2])

    # 3. Areas & Floors
    area_a = ParkingArea(id='area-a', code='Area A', name='North Wing Premium Parking', description='Covered multi-level bay', total_floors=2)
    area_b = ParkingArea(id='area-b', code='Area B', name='Central EV & Eco Hub', description='Equipped with 22kW fast chargers', total_floors=2)
    area_c = ParkingArea(id='area-c', code='Area C', name='South Wing Two-Wheeler Plaza', description='Shaded bike parking', total_floors=1)
    db.session.add_all([area_a, area_b, area_c])

    flr_a1 = ParkingFloor(id='flr-a-1', area_id='area-a', floor_number=1, floor_name='Floor 1 (Ground Level)')
    flr_a2 = ParkingFloor(id='flr-a-2', area_id='area-a', floor_number=2, floor_name='Floor 2 (Upper Deck)')
    flr_b1 = ParkingFloor(id='flr-b-1', area_id='area-b', floor_number=1, floor_name='Floor 1 (EV Bay)')
    flr_b2 = ParkingFloor(id='flr-b-2', area_id='area-b', floor_number=2, floor_name='Floor 2 (EV & Compact)')
    flr_c1 = ParkingFloor(id='flr-c-1', area_id='area-c', floor_number=1, floor_name='Ground Floor (Bikes)')
    db.session.add_all([flr_a1, flr_a2, flr_b1, flr_b2, flr_c1])

    # 4. Slots
    slots = [
        ParkingSlot(id='s-a101', slot_number='A-101', area_id='area-a', floor_id='flr-a-1', vehicle_type='four_wheeler', status='occupied', hourly_rate=20.0, is_charging_slot=0, occupied_by_vehicle='KA-03-MJ-7821'),
        ParkingSlot(id='s-a102', slot_number='A-102', area_id='area-a', floor_id='flr-a-1', vehicle_type='four_wheeler', status='available', hourly_rate=20.0, is_charging_slot=0),
        ParkingSlot(id='s-a103', slot_number='A-103', area_id='area-a', floor_id='flr-a-1', vehicle_type='four_wheeler', status='reserved', hourly_rate=20.0, is_charging_slot=0),
        ParkingSlot(id='s-b101', slot_number='B-101', area_id='area-b', floor_id='flr-b-1', vehicle_type='electric_vehicle', status='occupied', hourly_rate=15.0, is_charging_slot=1, occupied_by_vehicle='KA-05-EV-4091'),
        ParkingSlot(id='s-b102', slot_number='B-102', area_id='area-b', floor_id='flr-b-1', vehicle_type='electric_vehicle', status='available', hourly_rate=15.0, is_charging_slot=1),
        ParkingSlot(id='s-c101', slot_number='C-101', area_id='area-c', floor_id='flr-c-1', vehicle_type='two_wheeler', status='available', hourly_rate=10.0, is_charging_slot=0),
    ]
    db.session.add_all(slots)

    db.session.commit()
    print("Database seeding completed successfully!")
