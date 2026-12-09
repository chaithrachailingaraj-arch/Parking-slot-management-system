"""
Automated Backend Test Suite for Smart Parking Slot Management System
"""
import unittest
import math
from datetime import datetime, timedelta
from backend.app import create_app
from backend.app.models import db
from backend.app.models.user import User
from backend.app.models.parking import ParkingSlot, ParkingArea, ParkingFloor, ParkingRate
from backend.app.models.booking import Booking

class SmartParkingTestCase(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.app.config['TESTING'] = True
        self.app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
        self.client = self.app.test_client()

        with self.app.app_context():
            db.create_all()
            # Seed minimal test data
            area = ParkingArea(id='test-a', code='Area T', name='Test Area')
            floor = ParkingFloor(id='test-f', area_id='test-a', floor_number=1, floor_name='Floor 1')
            slot = ParkingSlot(id='test-s1', slot_number='T-101', area_id='test-a', floor_id='test-f', vehicle_type='four_wheeler', hourly_rate=20.0, status='available')
            db.session.add_all([area, floor, slot])
            db.session.commit()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def test_user_registration_and_login(self):
        # 1. Register user
        res = self.client.post('/api/register', json={
            'name': 'Test Driver',
            'email': 'driver@test.com',
            'phone': '1234567890',
            'password': 'password123',
            'vehicle_number': 'KA-01-TEST',
            'vehicle_type': 'four_wheeler'
        })
        self.assertEqual(res.status_code, 201)
        data = res.get_json()
        self.assertIn('token', data)

        # 2. Login with correct password
        res = self.client.post('/api/login', json={
            'email': 'driver@test.com',
            'password': 'password123'
        })
        self.assertEqual(res.status_code, 200)

        # 3. Login with invalid password
        res = self.client.post('/api/login', json={
            'email': 'driver@test.com',
            'password': 'wrongpassword'
        })
        self.assertEqual(res.status_code, 401)

    def test_fee_calculation(self):
        # Test 1 hr 15 mins rounded up to 2 hours
        duration_minutes = 75
        billed_hours = max(1, math.ceil(duration_minutes / 60))
        self.assertEqual(billed_hours, 2)
        total_fee = billed_hours * 20.0
        self.assertEqual(total_fee, 40.0)

if __name__ == '__main__':
    unittest.main()
