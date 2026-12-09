from functools import wraps
from flask import request, jsonify, current_app
import jwt
from datetime import datetime, timedelta
from backend.app.models.user import User

def generate_jwt_token(user):
    payload = {
        'id': user.id,
        'email': user.email,
        'role': user.role,
        'name': user.name,
        'exp': datetime.utcnow() + timedelta(hours=current_app.config.get('JWT_EXPIRATION_HOURS', 168))
    }
    return jwt.encode(payload, current_app.config['JWT_SECRET'], algorithm='HS256')

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({'error': 'Authentication required. Please login.'}), 401

        token = auth_header.split(' ')[1]
        try:
            payload = jwt.decode(token, current_app.config['JWT_SECRET'], algorithms=['HS256'])
            current_user = User.query.get(payload['id'])
            if not current_user:
                return jsonify({'error': 'User not found.'}), 401
            if current_user.is_active == 0:
                return jsonify({'error': 'Your account has been deactivated.'}), 403
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Session expired. Please log in again.'}), 401
        except Exception:
            return jsonify({'error': 'Invalid session token.'}), 401

        return f(current_user, *args, **kwargs)
    return decorated

def admin_required(f):
    @wraps(f)
    @token_required
    def decorated(current_user, *args, **kwargs):
        if current_user.role != 'admin':
            return jsonify({'error': 'Access denied. Administrator privileges required.'}), 403
        return f(current_user, *args, **kwargs)
    return decorated
