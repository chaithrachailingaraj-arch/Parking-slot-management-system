from datetime import datetime
from backend.app.models import db

class ParkingArea(db.Model):
    __tablename__ = 'parking_areas'

    id = db.Column(db.String(64), primary_key=True)
    code = db.Column(db.String(32), unique=True, nullable=False)
    name = db.Column(db.String(128), nullable=False)
    description = db.Column(db.Text, nullable=True)
    total_floors = db.Column(db.Integer, default=1, nullable=False)

    floors = db.relationship('ParkingFloor', backref='area', lazy=True, cascade='all, delete-orphan')
    slots = db.relationship('ParkingSlot', backref='area', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'code': self.code,
            'name': self.name,
            'description': self.description,
            'total_floors': self.total_floors
        }

class ParkingFloor(db.Model):
    __tablename__ = 'parking_floors'

    id = db.Column(db.String(64), primary_key=True)
    area_id = db.Column(db.String(64), db.ForeignKey('parking_areas.id'), nullable=False)
    floor_number = db.Column(db.Integer, nullable=False)
    floor_name = db.Column(db.String(64), nullable=False)

    slots = db.relationship('ParkingSlot', backref='floor', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'area_id': self.area_id,
            'floor_number': self.floor_number,
            'floor_name': self.floor_name
        }

class ParkingSlot(db.Model):
    __tablename__ = 'parking_slots'

    id = db.Column(db.String(64), primary_key=True)
    slot_number = db.Column(db.String(32), unique=True, nullable=False, index=True)
    area_id = db.Column(db.String(64), db.ForeignKey('parking_areas.id'), nullable=False)
    floor_id = db.Column(db.String(64), db.ForeignKey('parking_floors.id'), nullable=False)
    vehicle_type = db.Column(db.String(32), nullable=False) # 'two_wheeler', 'four_wheeler', 'electric_vehicle'
    status = db.Column(db.String(32), default='available', nullable=False) # 'available', 'occupied', 'reserved', 'maintenance'
    hourly_rate = db.Column(db.Float, nullable=False, default=20.0)
    is_charging_slot = db.Column(db.Integer, default=0, nullable=False)
    occupied_by_vehicle = db.Column(db.String(32), nullable=True)
    sensor_battery = db.Column(db.Integer, default=98)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    bookings = db.relationship('Booking', backref='slot', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'slot_number': self.slot_number,
            'area_id': self.area_id,
            'floor_id': self.floor_id,
            'vehicle_type': self.vehicle_type,
            'status': self.status,
            'hourly_rate': self.hourly_rate,
            'is_charging_slot': self.is_charging_slot,
            'occupied_by_vehicle': self.occupied_by_vehicle,
            'sensor_battery': self.sensor_battery,
            'area_name': self.area.name if self.area else None,
            'area_code': self.area.code if self.area else None,
            'floor_name': self.floor.floor_name if self.floor else None,
            'floor_number': self.floor.floor_number if self.floor else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

class ParkingRate(db.Model):
    __tablename__ = 'parking_rates'

    id = db.Column(db.String(64), primary_key=True)
    vehicle_type = db.Column(db.String(32), unique=True, nullable=False)
    rate_per_hour = db.Column(db.Float, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'vehicle_type': self.vehicle_type,
            'rate_per_hour': self.rate_per_hour,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
