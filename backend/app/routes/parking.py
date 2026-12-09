from flask import Blueprint, request, jsonify
import uuid
from backend.app.models import db
from backend.app.models.parking import ParkingArea, ParkingFloor, ParkingSlot, ParkingRate
from backend.app.utils.auth import admin_required

parking_bp = Blueprint('parking', __name__)

@parking_bp.route('/slots', methods=['GET'])
def get_slots():
    area = request.args.get('area')
    floor = request.args.get('floor')
    vehicle_type = request.args.get('vehicle_type')
    status = request.args.get('status')

    query = ParkingSlot.query

    if area and area != 'all':
        query = query.filter((ParkingSlot.area_id == area) | (ParkingSlot.area.has(code=area)))
    if floor and floor != 'all':
        query = query.filter(ParkingSlot.floor.has(floor_number=int(floor)))
    if vehicle_type and vehicle_type != 'all':
        query = query.filter(ParkingSlot.vehicle_type == vehicle_type)
    if status and status != 'all':
        query = query.filter(ParkingSlot.status == status)

    slots = query.order_by(ParkingSlot.slot_number.asc()).all()
    return jsonify([s.to_dict() for s in slots])

@parking_bp.route('/available', methods=['GET'])
def get_available():
    vehicle_type = request.args.get('vehicle_type')
    query = ParkingSlot.query.filter_by(status='available')
    if vehicle_type:
        query = query.filter_by(vehicle_type=vehicle_type)
    slots = query.order_by(ParkingSlot.slot_number.asc()).all()
    return jsonify([s.to_dict() for s in slots])

@parking_bp.route('/areas', methods=['GET'])
def get_areas():
    areas = ParkingArea.query.order_by(ParkingArea.code.asc()).all()
    floors = ParkingFloor.query.order_by(ParkingFloor.area_id.asc(), ParkingFloor.floor_number.asc()).all()

    area_list = []
    for a in areas:
        data = a.to_dict()
        data['total_slots'] = len(a.slots)
        data['available_slots'] = sum(1 for s in a.slots if s.status == 'available')
        data['occupied_slots'] = sum(1 for s in a.slots if s.status == 'occupied')
        data['reserved_slots'] = sum(1 for s in a.slots if s.status == 'reserved')
        data['maintenance_slots'] = sum(1 for s in a.slots if s.status == 'maintenance')
        area_list.append(data)

    return jsonify({
        'areas': area_list,
        'floors': [f.to_dict() for f in floors]
    })

@parking_bp.route('/rates', methods=['GET'])
def get_rates():
    rates = ParkingRate.query.order_by(ParkingRate.rate_per_hour.asc()).all()
    return jsonify([r.to_dict() for r in rates])

@parking_bp.route('/slots', methods=['POST'])
@admin_required
def create_slot(current_user):
    data = request.get_json() or {}
    slot_number = data.get('slot_number', '').strip().upper()
    area_id = data.get('area_id')
    floor_id = data.get('floor_id')
    vehicle_type = data.get('vehicle_type')
    hourly_rate = data.get('hourly_rate')
    is_charging_slot = 1 if data.get('is_charging_slot') else 0

    if not slot_number or not area_id or not floor_id or not vehicle_type or hourly_rate is None:
        return jsonify({'error': 'All fields are required.'}), 400

    if ParkingSlot.query.filter_by(slot_number=slot_number).first():
        return jsonify({'error': f'Slot {slot_number} already exists.'}), 409

    slot_id = f"s-{slot_number.lower().replace('-', '')}-{uuid.uuid4().hex[:4]}"
    slot = ParkingSlot(
        id=slot_id,
        slot_number=slot_number,
        area_id=area_id,
        floor_id=floor_id,
        vehicle_type=vehicle_type,
        hourly_rate=float(hourly_rate),
        is_charging_slot=is_charging_slot,
        status='available'
    )
    db.session.add(slot)
    db.session.commit()

    return jsonify({'message': 'Parking bay created', 'slotId': slot_id}), 201

@parking_bp.route('/slots/<slot_id>', methods=['PUT'])
@admin_required
def update_slot(current_user, slot_id):
    slot = ParkingSlot.query.get(slot_id)
    if not slot:
        return jsonify({'error': 'Slot not found'}), 404

    data = request.get_json() or {}
    if 'status' in data:
        slot.status = data['status']
    if 'hourly_rate' in data:
        slot.hourly_rate = float(data['hourly_rate'])
    if 'vehicle_type' in data:
        slot.vehicle_type = data['vehicle_type']
    if 'is_charging_slot' in data:
        slot.is_charging_slot = 1 if data['is_charging_slot'] else 0
    if 'occupied_by_vehicle' in data:
        slot.occupied_by_vehicle = data['occupied_by_vehicle']

    db.session.commit()
    return jsonify({'message': 'Slot updated successfully'})

@parking_bp.route('/slots/<slot_id>', methods=['DELETE'])
@admin_required
def delete_slot(current_user, slot_id):
    slot = ParkingSlot.query.get(slot_id)
    if not slot:
        return jsonify({'error': 'Slot not found'}), 404

    db.session.delete(slot)
    db.session.commit()
    return jsonify({'message': 'Slot deleted successfully'})
