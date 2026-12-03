from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.models import (db, User, Student, Faculty, Subject, Topic, Question, 
                               QuestionOption, Exam, ExamQuestion, ExamAttempt, ExamResult,
                               MasteryRecord, StudyPlan, StudyPlanTask, AuditLog)
from app.services.exam_engine import ExamEngine
from app.services.learning_services import AdaptiveLearningEngine, RecoveryEngine
from app.ai_engine.intelligence import AIIntelligenceEngine

api_bp = Blueprint('api_bp', __name__)

# --- STUDENT PORTAL ENDPOINTS ---

@api_bp.route('/student/dashboard', methods=['GET'])
@jwt_required()
def student_dashboard():
    ident = get_jwt_identity()
    user = User.query.get(ident['id'])
    student = user.student_profile
    if not student:
        return jsonify({'error': 'Student record not found'}), 404

    # Available Exams
    exams = Exam.query.filter_by(status='published').all()
    exams_data = [e.to_dict() for e in exams]

    # Mastery / Heatmap
    mastery = MasteryRecord.query.filter_by(student_id=student.id).all()
    mastery_data = [m.to_dict() for m in mastery]

    # Exam History
    attempts = ExamAttempt.query.filter_by(student_id=student.id).order_by(ExamAttempt.id.desc()).all()
    history_data = [a.to_dict() for a in attempts]

    # Active Study Plans
    plans = StudyPlan.query.filter_by(student_id=student.id, status='active').all()
    plans_data = [p.to_dict() for p in plans]

    return jsonify({
        'student': student.to_dict(),
        'available_exams': exams_data,
        'mastery': mastery_data,
        'exam_history': history_data,
        'active_study_plans': plans_data,
        'stats': {
            'streak': student.streak_count,
            'study_minutes': student.total_study_minutes,
            'exams_taken': len(attempts),
            'avg_score': round(sum([a.result.percentage for a in attempts if a.result]) / max(1, len([a for a in attempts if a.result])), 1)
        }
    }), 200

@api_bp.route('/student/exam/<int:exam_id>/start', methods=['POST'])
@jwt_required()
def start_exam_session(exam_id):
    ident = get_jwt_identity()
    user = User.query.get(ident['id'])
    student = user.student_profile
    if not student:
        return jsonify({'error': 'Student profile required'}), 403

    res = ExamEngine.start_exam(exam_id, student.id)
    if 'error' in res:
        return jsonify(res), 400
    return jsonify(res), 200

@api_bp.route('/student/attempt/<int:attempt_id>/autosave', methods=['POST'])
@jwt_required()
def autosave_exam(attempt_id):
    ident = get_jwt_identity()
    user = User.query.get(ident['id'])
    student = user.student_profile
    if not student:
        return jsonify({'error': 'Unauthorized'}), 403

    data = request.get_json() or {}
    res = ExamEngine.autosave_answer(
        attempt_id=attempt_id,
        student_id=student.id,
        question_id=data.get('question_id'),
        selected_option=data.get('selected_option'),
        is_marked_for_review=data.get('is_marked_for_review', False),
        time_spent=data.get('time_spent', 0)
    )
    if 'error' in res:
        return jsonify(res), 400
    return jsonify(res), 200

@api_bp.route('/student/attempt/<int:attempt_id>/telemetry', methods=['POST'])
@jwt_required()
def exam_telemetry(attempt_id):
    ident = get_jwt_identity()
    student = User.query.get(ident['id']).student_profile
    data = request.get_json() or {}
    res = ExamEngine.record_telemetry(
        attempt_id=attempt_id,
        student_id=student.id,
        event_type=data.get('event_type'),
        details=data.get('details', '')
    )
    return jsonify(res), 200

@api_bp.route('/student/attempt/<int:attempt_id>/submit', methods=['POST'])
@jwt_required()
def submit_exam_session(attempt_id):
    ident = get_jwt_identity()
    student = User.query.get(ident['id']).student_profile
    data = request.get_json() or {}
    res = ExamEngine.submit_exam(attempt_id, student.id, reason=data.get('reason', 'user_submitted'))
    if 'error' in res:
        return jsonify(res), 400
    return jsonify(res), 200

@api_bp.route('/student/attempt/<int:attempt_id>/recovery', methods=['POST'])
@jwt_required()
def trigger_recovery(attempt_id):
    ident = get_jwt_identity()
    student = User.query.get(ident['id']).student_profile
    attempt = ExamAttempt.query.get(attempt_id)
    if not attempt or attempt.student_id != student.id:
        return jsonify({'error': 'Attempt not found'}), 404

    res = RecoveryEngine.generate_recovery_plan(student.id, attempt.exam_id)
    return jsonify(res), 200

@api_bp.route('/student/adaptive/next', methods=['GET'])
@jwt_required()
def adaptive_next():
    ident = get_jwt_identity()
    student = User.query.get(ident['id']).student_profile
    q = AdaptiveLearningEngine.get_next_adaptive_question(student.id)
    if not q:
        return jsonify({'message': 'No questions available in adaptive bank'}), 404
    return jsonify(q), 200


# --- FACULTY PORTAL ENDPOINTS ---

@api_bp.route('/faculty/dashboard', methods=['GET'])
@jwt_required()
def faculty_dashboard():
    ident = get_jwt_identity()
    user = User.query.get(ident['id'])
    faculty = user.faculty_profile
    if not faculty:
        return jsonify({'error': 'Faculty profile required'}), 403

    exams = Exam.query.filter_by(faculty_id=faculty.id).all()
    questions = Question.query.all()
    subjects = Subject.query.all()

    # Calculate overall stats
    total_attempts = ExamAttempt.query.filter(ExamAttempt.exam_id.in_([e.id for e in exams])).count()

    return jsonify({
        'faculty': faculty.to_dict(),
        'exams': [e.to_dict() for e in exams],
        'total_questions': len(questions),
        'total_subjects': len(subjects),
        'total_attempts': total_attempts,
        'recent_questions': [q.to_dict(include_correct=True) for q in questions[-8:]]
    }), 200

@api_bp.route('/faculty/questions/create', methods=['POST'])
@jwt_required()
def create_question():
    ident = get_jwt_identity()
    faculty = User.query.get(ident['id']).faculty_profile
    data = request.get_json() or {}

    question_text = data.get('question_text', '').strip()
    topic_id = data.get('topic_id')
    subject_id = data.get('subject_id')
    options_data = data.get('options', [])

    if not question_text or not topic_id or not subject_id or len(options_data) < 2:
        return jsonify({'error': 'Incomplete question specifications'}), 400

    # Quality and Bloom check
    quality = AIIntelligenceEngine.evaluate_question_quality(question_text, options_data, data.get('explanation', ''))
    bloom = AIIntelligenceEngine.classify_bloom_level(question_text)

    # Duplicate check
    existing = [{'question_text': q.question_text} for q in Question.query.all()]
    dup_check = AIIntelligenceEngine.detect_duplicates(question_text, existing)

    q = Question(
        subject_id=subject_id,
        topic_id=topic_id,
        faculty_id=faculty.id,
        question_type=data.get('question_type', 'mcq'),
        question_text=question_text,
        difficulty_level=data.get('difficulty_level', 'Medium'),
        bloom_level=bloom,
        default_marks=data.get('default_marks', 1.0),
        explanation=data.get('explanation', ''),
        source_reference=data.get('source_reference', 'Manual Faculty Entry'),
        source_page=data.get('source_page', 1),
        approval_status='approved',
        quality_score=quality['quality_score'],
        is_ai_generated=data.get('is_ai_generated', False)
    )
    db.session.add(q)
    db.session.flush()

    for opt in options_data:
        db.session.add(QuestionOption(
            question_id=q.id,
            option_key=opt.get('option_key'),
            option_text=opt.get('option_text'),
            is_correct=opt.get('is_correct', False)
        ))

    db.session.commit()
    return jsonify({
        'message': 'Question created successfully',
        'question': q.to_dict(include_correct=True),
        'duplicate_warning': dup_check if dup_check['is_duplicate'] else None,
        'ai_quality_evaluation': quality
    }), 201

@api_bp.route('/faculty/ai/generate-questions', methods=['POST'])
@jwt_required()
def ai_generate_questions():
    data = request.get_json() or {}
    text_content = data.get('text_content', '')
    topic_id = data.get('topic_id')
    topic = Topic.query.get(topic_id) if topic_id else None
    topic_name = topic.name if topic else 'Core Syllabus'

    count = int(data.get('count', 3))
    generated = AIIntelligenceEngine.generate_syllabus_questions(text_content, topic_name, count)

    return jsonify({
        'status': 'success',
        'topic': topic_name,
        'generated_count': len(generated),
        'questions': generated
    }), 200

@api_bp.route('/faculty/exams/create', methods=['POST'])
@jwt_required()
def create_exam():
    ident = get_jwt_identity()
    faculty = User.query.get(ident['id']).faculty_profile
    data = request.get_json() or {}

    exam = Exam(
        faculty_id=faculty.id,
        subject_id=data.get('subject_id'),
        title=data.get('title'),
        code=data.get('code') or f"EXAM-{datetime.now().strftime('%m%d%H%M%S')}",
        description=data.get('description', ''),
        duration_minutes=int(data.get('duration_minutes', 30)),
        total_marks=float(data.get('total_marks', 50.0)),
        passing_percentage=float(data.get('passing_percentage', 40.0)),
        negative_marking=float(data.get('negative_marking', 0.25)),
        is_randomized=data.get('is_randomized', True),
        shuffle_options=data.get('shuffle_options', True),
        status='published'
    )
    db.session.add(exam)
    db.session.flush()

    # Link questions
    question_ids = data.get('question_ids', [])
    for idx, qid in enumerate(question_ids):
        db.session.add(ExamQuestion(
            exam_id=exam.id,
            question_id=qid,
            order_index=idx + 1,
            marks=1.0
        ))

    db.session.commit()
    return jsonify({'message': 'Exam configured and published', 'exam': exam.to_dict()}), 201


# --- ADMIN PORTAL ENDPOINTS ---

@api_bp.route('/admin/dashboard', methods=['GET'])
@jwt_required()
def admin_dashboard():
    ident = get_jwt_identity()
    user = User.query.get(ident['id'])
    if user.role != 'admin':
        return jsonify({'error': 'Admin role required'}), 403

    users = User.query.all()
    students_count = Student.query.count()
    faculty_count = Faculty.query.count()
    exams_count = Exam.query.count()
    attempts_count = ExamAttempt.query.count()
    audit_logs = AuditLog.query.order_by(AuditLog.id.desc()).limit(15).all()

    return jsonify({
        'metrics': {
            'total_users': len(users),
            'students': students_count,
            'faculty': faculty_count,
            'exams': exams_count,
            'attempts': attempts_count,
            'ai_status': 'Operational (TF-IDF, Bloom Classifier & Heuristic Active)'
        },
        'users': [u.to_dict() for u in users[-15:]],
        'audit_logs': [a.to_dict() for a in audit_logs]
    }), 200

# --- METADATA SEED API (SUBJECTS, TOPICS) ---
@api_bp.route('/meta/subjects', methods=['GET'])
def get_subjects():
    subjects = Subject.query.all()
    data = []
    for s in subjects:
        s_dict = s.to_dict()
        s_dict['topics'] = [t.to_dict() for t in s.topics]
        data.append(s_dict)
    return jsonify(data), 200
