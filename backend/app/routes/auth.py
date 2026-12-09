from flask import Blueprint, request, jsonify
from datetime import datetime
import uuid
from backend.app.models import db
from backend.app.models.user import User
from backend.app.models.booking import Booking
from backend.app.models.payment import Notification
from backend.app.utils.auth import generate_jwt_token, token_required

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    name = data.get('name')
    email = data.get('email')
    phone = data.get('phone')
    password = data.get('password')
    vehicle_number = data.get('vehicle_number', '')
    vehicle_type = data.get('vehicle_type', 'four_wheeler')

    if not name or not email or not phone or not password:
        return jsonify({'error': 'Name, email, phone, and password are required.'}), 400

    email_clean = email.strip().lower()
    if User.query.filter_by(email=email_clean).first():
        return jsonify({'error': 'An account with this email already exists.'}), 409

    user_id = f"usr-{uuid.uuid4().hex[:8]}"
    user = User(
        id=user_id,
        name=name.strip(),
        email=email_clean,
        phone=phone.strip(),
        vehicle_number=vehicle_number.strip().upper(),
        vehicle_type=vehicle_type,
        role='user',
        is_active=1
    )
    user.set_password(password)

    db.session.add(user)

    # Initial notification
    notif = Notification(
        id=f"notif-{uuid.uuid4().hex[:8]}",
        user_id=user_id,
        title="Welcome to Smart Parking",
        message="Your account has been registered successfully. Explore real-time slots and reserve parking.",
        type="system"
    )
    db.session.add(notif)
    db.session.commit()

    token = generate_jwt_token(user)
    return jsonify({
        'message': 'Registration successful',
        'token': token,
        'user': user.to_dict()
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'error': 'Email and password are required.'}), 400

    user = User.query.filter_by(email=email.strip().lower()).first()
    if not user or not user.check_password(password):
        return jsonify({'error': 'Invalid email or password.'}), 401

    if user.is_active == 0:
        return jsonify({'error': 'Your account has been deactivated. Please contact support.'}), 403

    token = generate_jwt_token(user)
    return jsonify({
        'message': 'Login successful',
        'token': token,
        'user': user.to_dict()
    })

@auth_bp.route('/me', methods=['GET'])
@token_required
def get_me(current_user):
    total_bookings = Booking.query.filter_by(user_id=current_user.id).count()
    completed_bookings = Booking.query.filter_by(user_id=current_user.id, status='completed').all()
    total_spent = sum([b.final_amount or b.estimated_amount for b in completed_bookings])

    active_booking = Booking.query.filter(
        Booking.user_id == current_user.id,
        Booking.status.in_(['active', 'confirmed'])
    ).order_by(Booking.created_at.desc()).first()

    return jsonify({
        'user': current_user.to_dict(),
        'stats': {
            'total_bookings': total_bookings,
            'total_spent': total_spent
        },
        'activeBooking': active_booking.to_dict() if active_booking else None
    })

@auth_bp.route('/logout', methods=['POST'])
def logout():
    return jsonify({'message': 'Logged out successfully'})
