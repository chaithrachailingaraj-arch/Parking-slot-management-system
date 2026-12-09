from flask import Blueprint, request, jsonify, Response
from datetime import datetime
import io
import csv
from backend.app.models import db
from backend.app.models.user import User
from backend.app.models.parking import ParkingSlot, ParkingArea, ParkingRate
from backend.app.models.booking import Booking
from backend.app.models.payment import Payment, ActivityLog
from backend.app.utils.auth import admin_required

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/dashboard', methods=['GET'])
@admin_required
def dashboard(current_user):
    slots = ParkingSlot.query.all()
    total_slots = len(slots)
    available = sum(1 for s in slots if s.status == 'available')
    occupied = sum(1 for s in slots if s.status == 'occupied')
    reserved = sum(1 for s in slots if s.status == 'reserved')
    maintenance = sum(1 for s in slots if s.status == 'maintenance')

    occupancy_rate = round(((occupied + reserved) / total_slots * 100), 1) if total_slots > 0 else 0

    user_count = User.query.filter_by(role='user').count()
    total_bookings = Booking.query.count()

    today_str = datetime.utcnow().strftime('%Y-%m-%d')
    today_payments = Payment.query.filter(Payment.paid_at >= f"{today_str} 00:00:00").all()
    today_revenue = sum(p.amount for p in today_payments)

    all_payments = Payment.query.all()
    monthly_revenue = sum(p.amount for p in all_payments)

    recent_bookings = Booking.query.order_by(Booking.created_at.desc()).limit(6).all()
    recent_logs = ActivityLog.query.order_by(ActivityLog.created_at.desc()).limit(8).all()

    return jsonify({
        'slotStats': {
            'total_slots': total_slots,
            'available_slots': available,
            'occupied_slots': occupied,
            'reserved_slots': reserved,
            'maintenance_slots': maintenance
        },
        'userCount': user_count,
        'totalBookings': total_bookings,
        'todayRevenue': today_revenue,
        'monthlyRevenue': monthly_revenue,
        'occupancyRate': occupancy_rate,
        'recentBookings': [b.to_dict() for b in recent_bookings],
        'recentLogs': [l.to_dict() for l in recent_logs]
    })

@admin_bp.route('/users', methods=['GET'])
@admin_required
def get_users(current_user):
    users = User.query.order_by(User.created_at.desc()).all()
    user_list = []
    for u in users:
        data = u.to_dict()
        data['booking_count'] = len(u.bookings)
        data['total_spent'] = sum(b.final_amount or b.estimated_amount for b in u.bookings if b.status == 'completed')
        user_list.append(data)
    return jsonify(user_list)

@admin_bp.route('/users/<user_id>/toggle-status', methods=['PUT'])
@admin_required
def toggle_user_status(current_user, user_id):
    user = User.query.get(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    if user.role == 'admin':
        return jsonify({'error': 'Cannot deactivate admin'}), 400

    user.is_active = 0 if user.is_active == 1 else 1
    db.session.commit()
    return jsonify({
        'message': f"User {'activated' if user.is_active == 1 else 'deactivated'} successfully.",
        'is_active': user.is_active
    })

@admin_bp.route('/export-csv', methods=['GET'])
@admin_required
def export_csv(current_user):
    export_type = request.args.get('type', 'bookings')

    output = io.StringIO()
    writer = csv.writer(output)

    if export_type == 'payments':
        payments = Payment.query.order_by(Payment.paid_at.desc()).all()
        writer.writerow(['PaymentID', 'BookingID', 'AmountINR', 'PaymentMethod', 'TransactionRef', 'PaidAt'])
        for p in payments:
            writer.writerow([p.id, p.booking_id, p.amount, p.payment_method, p.transaction_ref, p.paid_at])
        filename = f"parking_payments_{int(datetime.utcnow().timestamp())}.csv"
    else:
        bookings = Booking.query.order_by(Booking.created_at.desc()).all()
        writer.writerow(['BookingID', 'SlotNumber', 'VehicleNumber', 'Status', 'Amount', 'CreatedAt'])
        for b in bookings:
            writer.writerow([b.id, b.slot.slot_number if b.slot else 'N/A', b.vehicle_number, b.status, b.final_amount or b.estimated_amount, b.created_at])
        filename = f"parking_bookings_{int(datetime.utcnow().timestamp())}.csv"

    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-disposition": f"attachment; filename={filename}"}
    )
