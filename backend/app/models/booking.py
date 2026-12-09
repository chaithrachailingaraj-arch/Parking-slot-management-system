from datetime import datetime
from backend.app.models import db

class Booking(db.Model):
    __tablename__ = 'bookings'

    id = db.Column(db.String(64), primary_key=True)
    user_id = db.Column(db.String(64), db.ForeignKey('users.id'), nullable=False)
    slot_id = db.Column(db.String(64), db.ForeignKey('parking_slots.id'), nullable=False)
    vehicle_number = db.Column(db.String(32), nullable=False)
    vehicle_type = db.Column(db.String(32), nullable=False)
    start_time = db.Column(db.DateTime, nullable=False)
    expected_end_time = db.Column(db.DateTime, nullable=False)
    actual_checkin_time = db.Column(db.DateTime, nullable=True)
    actual_checkout_time = db.Column(db.DateTime, nullable=True)
    estimated_amount = db.Column(db.Float, nullable=False)
    final_amount = db.Column(db.Float, nullable=True)
    status = db.Column(db.String(32), default='confirmed', nullable=False) # 'pending', 'confirmed', 'active', 'completed', 'cancelled'
    qr_code_hash = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    payments = db.relationship('Payment', backref='booking', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'slot_id': self.slot_id,
            'vehicle_number': self.vehicle_number,
            'vehicle_type': self.vehicle_type,
            'start_time': self.start_time.isoformat() if self.start_time else None,
            'expected_end_time': self.expected_end_time.isoformat() if self.expected_end_time else None,
            'actual_checkin_time': self.actual_checkin_time.isoformat() if self.actual_checkin_time else None,
            'actual_checkout_time': self.actual_checkout_time.isoformat() if self.actual_checkout_time else None,
            'estimated_amount': self.estimated_amount,
            'final_amount': self.final_amount,
            'status': self.status,
            'qr_code_hash': self.qr_code_hash,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'slot_number': self.slot.slot_number if self.slot else None,
            'hourly_rate': self.slot.hourly_rate if self.slot else None,
            'area_name': self.slot.area.name if self.slot and self.slot.area else None,
            'user_name': self.user.name if self.user else None,
            'user_email': self.user.email if self.user else None,
            'user_phone': self.user.phone if self.user else None
        }
