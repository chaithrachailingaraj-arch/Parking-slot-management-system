from flask import Blueprint, request, jsonify
from datetime import datetime
import math
import uuid
import qrcode
import io
import base64
from backend.app.models import db
from backend.app.models.booking import Booking
from backend.app.models.parking import ParkingSlot
from backend.app.models.payment import Notification, ActivityLog
from backend.app.utils.auth import token_required

booking_bp = Blueprint('booking', __name__)

@booking_bp.route('/', methods=['POST'])
@token_required
def create_booking(current_user):
    data = request.get_json() or {}
    slot_id = data.get('slot_id')
    vehicle_number = data.get('vehicle_number', current_user.vehicle_number or 'UNKNOWN')
    vehicle_type = data.get('vehicle_type', current_user.vehicle_type or 'four_wheeler')
    start_time_str = data.get('start_time')
    expected_end_time_str = data.get('expected_end_time')

    if not slot_id or not start_time_str or not expected_end_time_str:
        return jsonify({'error': 'Slot ID, entry time, and expected exit time are required.'}), 400

    start_time = datetime.fromisoformat(start_time_str.replace('Z', '+00:00'))
    expected_end_time = datetime.fromisoformat(expected_end_time_str.replace('Z', '+00:00'))

    if expected_end_time <= start_time:
        return jsonify({'error': 'Expected exit time must be strictly after entry time.'}), 400

    slot = ParkingSlot.query.get(slot_id)
    if not slot:
        return jsonify({'error': 'Slot does not exist.'}), 404

    # Check overlapping bookings
    overlap = Booking.query.filter(
        Booking.slot_id == slot_id,
        Booking.status.in_(['confirmed', 'active']),
        Booking.expected_end_time > start_time,
        Booking.start_time < expected_end_time
    ).first()

    if overlap:
        return jsonify({'error': f'Slot {slot.slot_number} is already booked for this timeframe.'}), 409

    # Fee calculation: round up partial hours to next full hour, minimum 1 hour
    duration_hours = max(1, math.ceil((expected_end_time - start_time).total_seconds() / 3600))
    estimated_amount = duration_hours * slot.hourly_rate

    booking_id = f"BK-{uuid.uuid4().hex[:8].upper()}"

    # Generate QR Code image as data URI
    qr = qrcode.QRCode(version=1, box_size=6, border=2)
    qr.add_data(f"BOOKING:{booking_id}|SLOT:{slot.slot_number}|VEHICLE:{vehicle_number}")
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buffered = io.BytesIO()
    img.save(buffered, format="PNG")
    qr_data_url = f"data:image/png;base64,{base64.b64encode(buffered.getvalue()).decode()}"

    booking = Booking(
        id=booking_id,
        user_id=current_user.id,
        slot_id=slot_id,
        vehicle_number=vehicle_number.strip().upper(),
        vehicle_type=vehicle_type,
        start_time=start_time,
        expected_end_time=expected_end_time,
        estimated_amount=estimated_amount,
        status='confirmed',
        qr_code_hash=qr_data_url
    )
    db.session.add(booking)

    if slot.status == 'available':
        slot.status = 'reserved'

    # User notification
    notif = Notification(
        id=f"notif-{uuid.uuid4().hex[:8]}",
        user_id=current_user.id,
        title="Reservation Confirmed",
        message=f"Bay {slot.slot_number} booked for {vehicle_number}. Entry QR generated.",
        type="booking"
    )
    db.session.add(notif)
    db.session.commit()

    return jsonify({
        'message': 'Booking confirmed successfully',
        'booking': booking.to_dict(),
        'qrCodeDataUrl': qr_data_url
    }), 201

@booking_bp.route('/', methods=['GET'])
@token_required
def get_bookings(current_user):
    query = Booking.query
    if current_user.role != 'admin':
        query = query.filter_by(user_id=current_user.id)

    status = request.args.get('status')
    if status and status != 'all':
        query = query.filter_by(status=status)

    search = request.args.get('search')
    if search:
        query = query.filter(
            (Booking.id.like(f"%{search}%")) |
            (Booking.vehicle_number.like(f"%{search}%"))
        )

    bookings = query.order_by(Booking.created_at.desc()).all()
    return jsonify([b.to_dict() for b in bookings])

@booking_bp.route('/<booking_id>/cancel', methods=['PUT'])
@token_required
def cancel_booking(current_user, booking_id):
    booking = Booking.query.get(booking_id)
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404

    if current_user.role != 'admin' and booking.user_id != current_user.id:
        return jsonify({'error': 'Access denied'}), 403

    if booking.status in ['active', 'completed', 'cancelled']:
        return jsonify({'error': f'Cannot cancel booking with status {booking.status}'}), 400

    booking.status = 'cancelled'

    # Release slot if no other active booking
    other_booking = Booking.query.filter(
        Booking.slot_id == booking.slot_id,
        Booking.id != booking.id,
        Booking.status.in_(['confirmed', 'active'])
    ).first()

    if not other_booking:
        slot = ParkingSlot.query.get(booking.slot_id)
        if slot:
            slot.status = 'available'

    db.session.commit()
    return jsonify({'message': 'Reservation cancelled successfully'})

@booking_bp.route('/<booking_id>/checkin', methods=['POST'])
@token_required
def checkin_booking(current_user, booking_id):
    booking = Booking.query.get(booking_id)
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404

    if booking.status == 'active':
        return jsonify({'error': 'Vehicle is already checked in.'}), 400

    data = request.get_json() or {}
    v_num = data.get('vehicle_number', booking.vehicle_number).strip().upper()

    now = datetime.utcnow()
    booking.actual_checkin_time = now
    booking.status = 'active'
    booking.vehicle_number = v_num

    slot = ParkingSlot.query.get(booking.slot_id)
    if slot:
        slot.status = 'occupied'
        slot.occupied_by_vehicle = v_num

    db.session.commit()
    return jsonify({
        'message': 'Check-in confirmed',
        'checkin_time': now.isoformat(),
        'slot_number': slot.slot_number if slot else 'N/A',
        'vehicle_number': v_num
    })

@booking_bp.route('/<booking_id>/checkout', methods=['POST'])
@token_required
def checkout_booking(current_user, booking_id):
    booking = Booking.query.get(booking_id)
    if not booking:
        return jsonify({'error': 'Booking not found'}), 404

    if booking.status != 'active':
        return jsonify({'error': 'Booking is not currently active.'}), 400

    now = datetime.utcnow()
    entry = booking.actual_checkin_time or booking.start_time

    duration_seconds = max(60, (now - entry).total_seconds())
    duration_minutes = math.ceil(duration_seconds / 60)
    billed_hours = max(1, math.ceil(duration_minutes / 60))
    rate = booking.slot.hourly_rate if booking.slot else 20.0
    final_amount = billed_hours * rate

    return jsonify({
        'booking_id': booking.id,
        'slot_number': booking.slot.slot_number if booking.slot else 'N/A',
        'vehicle_number': booking.vehicle_number,
        'checkin_time': entry.isoformat(),
        'checkout_time': now.isoformat(),
        'duration_minutes': duration_minutes,
        'billed_hours': billed_hours,
        'hourly_rate': rate,
        'final_amount': final_amount,
        'ready_for_payment': True
    })
