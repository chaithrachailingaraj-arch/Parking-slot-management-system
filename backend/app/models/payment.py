from datetime import datetime
from backend.app.models import db

class Payment(db.Model):
    __tablename__ = 'payments'

    id = db.Column(db.String(64), primary_key=True)
    booking_id = db.Column(db.String(64), db.ForeignKey('bookings.id'), nullable=False)
    user_id = db.Column(db.String(64), db.ForeignKey('users.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    payment_method = db.Column(db.String(32), nullable=False) # 'cash', 'upi', 'online_gateway'
    payment_status = db.Column(db.String(32), default='paid', nullable=False)
    transaction_ref = db.Column(db.String(64), nullable=False, unique=True)
    paid_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'booking_id': self.booking_id,
            'user_id': self.user_id,
            'amount': self.amount,
            'payment_method': self.payment_method,
            'payment_status': self.payment_status,
            'transaction_ref': self.transaction_ref,
            'paid_at': self.paid_at.isoformat() if self.paid_at else None,
            'vehicle_number': self.booking.vehicle_number if self.booking else None,
            'vehicle_type': self.booking.vehicle_type if self.booking else None,
            'slot_number': self.booking.slot.slot_number if self.booking and self.booking.slot else None,
            'area_name': self.booking.slot.area.name if self.booking and self.booking.slot and self.booking.slot.area else None,
            'user_name': self.user.name if self.user else None,
            'user_email': self.user.email if self.user else None
        }

class Notification(db.Model):
    __tablename__ = 'notifications'

    id = db.Column(db.String(64), primary_key=True)
    user_id = db.Column(db.String(64), db.ForeignKey('users.id'), nullable=False)
    title = db.Column(db.String(128), nullable=False)
    message = db.Column(db.Text, nullable=False)
    type = db.Column(db.String(32), default='booking') # 'booking', 'checkin', 'checkout', 'cancellation', 'payment'
    is_read = db.Column(db.Integer, default=0, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'title': self.title,
            'message': self.message,
            'type': self.type,
            'is_read': self.is_read,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class ActivityLog(db.Model):
    __tablename__ = 'activity_logs'

    id = db.Column(db.String(64), primary_key=True)
    slot_id = db.Column(db.String(64), nullable=True)
    event_type = db.Column(db.String(64), nullable=False)
    description = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'slot_id': self.slot_id,
            'event_type': self.event_type,
            'description': self.description,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
