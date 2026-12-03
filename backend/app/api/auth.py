from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app.models.models import db, User, Student, Faculty, AuditLog

auth_bp = Blueprint('auth_bp', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    full_name = data.get('full_name', '').strip()
    role = data.get('role', 'student').strip().lower()

    if not email or not password or not full_name:
        return jsonify({'error': 'Email, password, and full name are required'}), 400

    if role not in ['student', 'faculty', 'admin']:
        return jsonify({'error': 'Invalid role specified'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'An account with this email already exists'}), 409

    hashed_pw = generate_password_hash(password)
    user = User(
        email=email,
        password_hash=hashed_pw,
        full_name=full_name,
        role=role
    )
    db.session.add(user)
    db.session.flush()

    # Create associated profile
    if role == 'student':
        roll_no = data.get('roll_number') or f"STU-{user.id:04d}"
        student = Student(user_id=user.id, roll_number=roll_no)
        db.session.add(student)
    elif role == 'faculty':
        emp_code = data.get('employee_code') or f"FAC-{user.id:04d}"
        faculty = Faculty(user_id=user.id, employee_code=emp_code)
        db.session.add(faculty)

    # Log audit
    audit = AuditLog(
        user_id=user.id,
        action='USER_REGISTRATION',
        resource_type='User',
        resource_id=user.id,
        details=f"Registered user {email} with role {role}"
    )
    db.session.add(audit)
    db.session.commit()

    token = create_access_token(identity={'id': user.id, 'role': user.role, 'email': user.email})
    return jsonify({
        'message': 'Registration successful',
        'token': token,
        'user': user.to_dict()
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return jsonify({'error': 'Email and password required'}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({'error': 'Invalid credentials provided'}), 401

    if not user.is_active:
        return jsonify({'error': 'Account is deactivated. Contact institutional administrator.'}), 403

    token = create_access_token(identity={'id': user.id, 'role': user.role, 'email': user.email})

    extra_profile = {}
    if user.role == 'student' and user.student_profile:
        extra_profile = user.student_profile.to_dict()
    elif user.role == 'faculty' and user.faculty_profile:
        extra_profile = user.faculty_profile.to_dict()

    return jsonify({
        'message': 'Login successful',
        'token': token,
        'user': user.to_dict(),
        'profile': extra_profile
    }), 200

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    ident = get_jwt_identity()
    user = User.query.get(ident['id'])
    if not user:
        return jsonify({'error': 'User not found'}), 404

    profile = {}
    if user.role == 'student' and user.student_profile:
        profile = user.student_profile.to_dict()
    elif user.role == 'faculty' and user.faculty_profile:
        profile = user.faculty_profile.to_dict()

    return jsonify({
        'user': user.to_dict(),
        'profile': profile
    }), 200
