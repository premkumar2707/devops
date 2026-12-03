from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

def get_utc_now():
    return datetime.now(timezone.utc)

class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(120), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='student') # admin, faculty, student
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=get_utc_now)
    updated_at = db.Column(db.DateTime, default=get_utc_now, onupdate=get_utc_now)

    student_profile = db.relationship('Student', backref='user', uselist=False, cascade='all, delete-orphan')
    faculty_profile = db.relationship('Faculty', backref='user', uselist=False, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'email': self.email,
            'full_name': self.full_name,
            'role': self.role,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Department(db.Model):
    __tablename__ = 'departments'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    code = db.Column(db.String(20), unique=True, nullable=False)
    created_at = db.Column(db.DateTime, default=get_utc_now)

    subjects = db.relationship('Subject', backref='department', lazy=True)
    classes = db.relationship('ClassRoom', backref='department', lazy=True)

class AcademicYear(db.Model):
    __tablename__ = 'academic_years'
    id = db.Column(db.Integer, primary_key=True)
    year_label = db.Column(db.String(20), unique=True, nullable=False) # e.g. 2026-2027
    is_current = db.Column(db.Boolean, default=True)

    semesters = db.relationship('Semester', backref='academic_year', lazy=True)

class Semester(db.Model):
    __tablename__ = 'semesters'
    id = db.Column(db.Integer, primary_key=True)
    academic_year_id = db.Column(db.Integer, db.ForeignKey('academic_years.id'), nullable=False)
    semester_number = db.Column(db.Integer, nullable=False) # 1 through 8
    name = db.Column(db.String(50), nullable=False)

    classes = db.relationship('ClassRoom', backref='semester', lazy=True)

class ClassRoom(db.Model):
    __tablename__ = 'classes'
    id = db.Column(db.Integer, primary_key=True)
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id'), nullable=False)
    semester_id = db.Column(db.Integer, db.ForeignKey('semesters.id'), nullable=False)
    section_name = db.Column(db.String(20), nullable=False) # e.g. "Section A"

    students = db.relationship('Student', backref='classroom', lazy=True)

class Student(db.Model):
    __tablename__ = 'students'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True)
    roll_number = db.Column(db.String(50), unique=True, nullable=False)
    class_id = db.Column(db.Integer, db.ForeignKey('classes.id'), nullable=True)
    streak_count = db.Column(db.Integer, default=0)
    total_study_minutes = db.Column(db.Integer, default=0)

    attempts = db.relationship('ExamAttempt', backref='student', lazy=True)
    mastery_records = db.relationship('MasteryRecord', backref='student', lazy=True)
    study_plans = db.relationship('StudyPlan', backref='student', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'roll_number': self.roll_number,
            'full_name': self.user.full_name if self.user else '',
            'email': self.user.email if self.user else '',
            'class_id': self.class_id,
            'streak_count': self.streak_count,
            'total_study_minutes': self.total_study_minutes
        }

class Faculty(db.Model):
    __tablename__ = 'faculty'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True)
    employee_code = db.Column(db.String(50), unique=True, nullable=False)
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id'), nullable=True)
    designation = db.Column(db.String(80), default='Associate Professor')

    exams = db.relationship('Exam', backref='creator', lazy=True)
    questions = db.relationship('Question', backref='author', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'employee_code': self.employee_code,
            'full_name': self.user.full_name if self.user else '',
            'email': self.user.email if self.user else '',
            'department_id': self.department_id,
            'designation': self.designation
        }

class Subject(db.Model):
    __tablename__ = 'subjects'
    id = db.Column(db.Integer, primary_key=True)
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id'), nullable=False)
    code = db.Column(db.String(30), unique=True, nullable=False)
    name = db.Column(db.String(120), nullable=False)
    description = db.Column(db.Text, nullable=True)

    topics = db.relationship('Topic', backref='subject', lazy=True, cascade='all, delete-orphan')
    exams = db.relationship('Exam', backref='subject', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'department_id': self.department_id,
            'code': self.code,
            'name': self.name,
            'description': self.description,
            'topics_count': len(self.topics)
        }

class Topic(db.Model):
    __tablename__ = 'topics'
    id = db.Column(db.Integer, primary_key=True)
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'), nullable=False)
    name = db.Column(db.String(120), nullable=False)
    chapter_name = db.Column(db.String(120), default='General')
    description = db.Column(db.Text, nullable=True)

    materials = db.relationship('StudyMaterial', backref='topic', lazy=True)
    questions = db.relationship('Question', backref='topic', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'subject_id': self.subject_id,
            'name': self.name,
            'chapter_name': self.chapter_name,
            'description': self.description
        }

class StudyMaterial(db.Model):
    __tablename__ = 'study_materials'
    id = db.Column(db.Integer, primary_key=True)
    topic_id = db.Column(db.Integer, db.ForeignKey('topics.id'), nullable=False)
    uploaded_by = db.Column(db.Integer, db.ForeignKey('faculty.id'), nullable=False)
    file_name = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    file_size_bytes = db.Column(db.Integer, default=0)
    page_count = db.Column(db.Integer, default=0)
    extracted_text = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=get_utc_now)

    chunks = db.relationship('DocumentChunk', backref='material', lazy=True, cascade='all, delete-orphan')

class DocumentChunk(db.Model):
    __tablename__ = 'document_chunks'
    id = db.Column(db.Integer, primary_key=True)
    material_id = db.Column(db.Integer, db.ForeignKey('study_materials.id'), nullable=False)
    page_number = db.Column(db.Integer, nullable=False)
    chunk_index = db.Column(db.Integer, nullable=False)
    content = db.Column(db.Text, nullable=False)
    concept_tags = db.Column(db.String(255), nullable=True)

class Question(db.Model):
    __tablename__ = 'questions'
    id = db.Column(db.Integer, primary_key=True)
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'), nullable=False)
    topic_id = db.Column(db.Integer, db.ForeignKey('topics.id'), nullable=False)
    faculty_id = db.Column(db.Integer, db.ForeignKey('faculty.id'), nullable=True)
    question_type = db.Column(db.String(30), default='mcq') # mcq, multiple_select, true_false, fill_blank, descriptive
    question_text = db.Column(db.Text, nullable=False)
    difficulty_level = db.Column(db.String(20), default='Medium') # Easy, Medium, Hard, Advanced
    bloom_level = db.Column(db.String(30), default='Apply') # Remember, Understand, Apply, Analyze, Evaluate
    default_marks = db.Column(db.Float, default=1.0)
    explanation = db.Column(db.Text, nullable=True)
    source_reference = db.Column(db.String(255), nullable=True)
    source_page = db.Column(db.Integer, nullable=True)
    approval_status = db.Column(db.String(20), default='approved') # pending_approval, approved, rejected
    is_ai_generated = db.Column(db.Boolean, default=False)
    quality_score = db.Column(db.Float, default=0.92) # AI Quality Index (0.0 to 1.0)
    version = db.Column(db.Integer, default=1)
    created_at = db.Column(db.DateTime, default=get_utc_now)

    options = db.relationship('QuestionOption', backref='question', lazy=True, cascade='all, delete-orphan')

    def to_dict(self, include_correct=False):
        data = {
            'id': self.id,
            'subject_id': self.subject_id,
            'topic_id': self.topic_id,
            'topic_name': self.topic.name if self.topic else '',
            'question_type': self.question_type,
            'question_text': self.question_text,
            'difficulty_level': self.difficulty_level,
            'bloom_level': self.bloom_level,
            'default_marks': self.default_marks,
            'source_reference': self.source_reference,
            'source_page': self.source_page,
            'approval_status': self.approval_status,
            'is_ai_generated': self.is_ai_generated,
            'quality_score': self.quality_score,
            'options': [opt.to_dict(include_correct=include_correct) for opt in self.options]
        }
        if include_correct:
            data['explanation'] = self.explanation
        return data

class QuestionOption(db.Model):
    __tablename__ = 'question_options'
    id = db.Column(db.Integer, primary_key=True)
    question_id = db.Column(db.Integer, db.ForeignKey('questions.id'), nullable=False)
    option_key = db.Column(db.String(10), nullable=False) # A, B, C, D
    option_text = db.Column(db.Text, nullable=False)
    is_correct = db.Column(db.Boolean, default=False)

    def to_dict(self, include_correct=False):
        d = {
            'id': self.id,
            'option_key': self.option_key,
            'option_text': self.option_text
        }
        if include_correct:
            d['is_correct'] = self.is_correct
        return d

class Exam(db.Model):
    __tablename__ = 'exams'
    id = db.Column(db.Integer, primary_key=True)
    faculty_id = db.Column(db.Integer, db.ForeignKey('faculty.id'), nullable=False)
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    code = db.Column(db.String(50), unique=True, nullable=False)
    description = db.Column(db.Text, nullable=True)
    duration_minutes = db.Column(db.Integer, default=30)
    total_marks = db.Column(db.Float, default=100.0)
    passing_percentage = db.Column(db.Float, default=40.0)
    negative_marking = db.Column(db.Float, default=0.25)
    is_randomized = db.Column(db.Boolean, default=True)
    shuffle_options = db.Column(db.Boolean, default=True)
    status = db.Column(db.String(20), default='published') # draft, published, archived
    results_published = db.Column(db.Boolean, default=True)
    scheduled_start = db.Column(db.DateTime, default=get_utc_now)
    scheduled_end = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=get_utc_now)

    exam_questions = db.relationship('ExamQuestion', backref='exam', lazy=True, cascade='all, delete-orphan')
    attempts = db.relationship('ExamAttempt', backref='exam', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'code': self.code,
            'subject_id': self.subject_id,
            'subject_name': self.subject.name if self.subject else '',
            'faculty_name': self.creator.user.full_name if (self.creator and self.creator.user) else '',
            'duration_minutes': self.duration_minutes,
            'total_marks': self.total_marks,
            'passing_percentage': self.passing_percentage,
            'negative_marking': self.negative_marking,
            'is_randomized': self.is_randomized,
            'shuffle_options': self.shuffle_options,
            'status': self.status,
            'results_published': self.results_published,
            'question_count': len(self.exam_questions),
            'scheduled_start': self.scheduled_start.isoformat() if self.scheduled_start else None,
            'scheduled_end': self.scheduled_end.isoformat() if self.scheduled_end else None
        }

class ExamQuestion(db.Model):
    __tablename__ = 'exam_questions'
    id = db.Column(db.Integer, primary_key=True)
    exam_id = db.Column(db.Integer, db.ForeignKey('exams.id'), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey('questions.id'), nullable=False)
    order_index = db.Column(db.Integer, default=1)
    marks = db.Column(db.Float, default=1.0)

    question = db.relationship('Question')

class ExamAttempt(db.Model):
    __tablename__ = 'exam_attempts'
    id = db.Column(db.Integer, primary_key=True)
    exam_id = db.Column(db.Integer, db.ForeignKey('exams.id'), nullable=False)
    student_id = db.Column(db.Integer, db.ForeignKey('students.id'), nullable=False)
    start_time = db.Column(db.DateTime, default=get_utc_now)
    submission_time = db.Column(db.DateTime, nullable=True)
    time_spent_seconds = db.Column(db.Integer, default=0)
    status = db.Column(db.String(20), default='in_progress') # in_progress, submitted, expired, evaluated
    tab_switch_count = db.Column(db.Integer, default=0)
    fullscreen_exit_count = db.Column(db.Integer, default=0)
    is_flagged = db.Column(db.Boolean, default=False)

    answers = db.relationship('StudentAnswer', backref='attempt', lazy=True, cascade='all, delete-orphan')
    result = db.relationship('ExamResult', backref='attempt', uselist=False, cascade='all, delete-orphan')
    telemetry_events = db.relationship('ExamEvent', backref='attempt', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'exam_id': self.exam_id,
            'exam_title': self.exam.title if self.exam else '',
            'student_id': self.student_id,
            'start_time': self.start_time.isoformat() if self.start_time else None,
            'submission_time': self.submission_time.isoformat() if self.submission_time else None,
            'time_spent_seconds': self.time_spent_seconds,
            'status': self.status,
            'tab_switch_count': self.tab_switch_count,
            'fullscreen_exit_count': self.fullscreen_exit_count,
            'is_flagged': self.is_flagged,
            'result': self.result.to_dict() if self.result else None
        }

class StudentAnswer(db.Model):
    __tablename__ = 'student_answers'
    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(db.Integer, db.ForeignKey('exam_attempts.id'), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey('questions.id'), nullable=False)
    selected_option_key = db.Column(db.String(100), nullable=True) # "A" or "A,B" or descriptive text
    is_marked_for_review = db.Column(db.Boolean, default=False)
    is_correct = db.Column(db.Boolean, nullable=True)
    marks_awarded = db.Column(db.Float, default=0.0)
    response_time_seconds = db.Column(db.Integer, default=0)
    last_updated = db.Column(db.DateTime, default=get_utc_now, onupdate=get_utc_now)

    question = db.relationship('Question')

class ExamResult(db.Model):
    __tablename__ = 'exam_results'
    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(db.Integer, db.ForeignKey('exam_attempts.id'), nullable=False, unique=True)
    score_obtained = db.Column(db.Float, nullable=False)
    total_possible = db.Column(db.Float, nullable=False)
    percentage = db.Column(db.Float, nullable=False)
    grade = db.Column(db.String(10), default='F')
    is_passed = db.Column(db.Boolean, default=False)
    topic_breakdown_json = db.Column(db.Text, nullable=True) # JSON string
    difficulty_breakdown_json = db.Column(db.Text, nullable=True)
    evaluated_at = db.Column(db.DateTime, default=get_utc_now)

    def to_dict(self):
        import json
        return {
            'id': self.id,
            'attempt_id': self.attempt_id,
            'score_obtained': self.score_obtained,
            'total_possible': self.total_possible,
            'percentage': round(self.percentage, 2),
            'grade': self.grade,
            'is_passed': self.is_passed,
            'topic_breakdown': json.loads(self.topic_breakdown_json) if self.topic_breakdown_json else {},
            'difficulty_breakdown': json.loads(self.difficulty_breakdown_json) if self.difficulty_breakdown_json else {},
            'evaluated_at': self.evaluated_at.isoformat() if self.evaluated_at else None
        }

class ExamEvent(db.Model):
    __tablename__ = 'exam_events'
    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(db.Integer, db.ForeignKey('exam_attempts.id'), nullable=False)
    event_type = db.Column(db.String(50), nullable=False) # tab_switch, fullscreen_exit, visibility_change, reconnect
    details = db.Column(db.String(255), nullable=True)
    timestamp = db.Column(db.DateTime, default=get_utc_now)

class MasteryRecord(db.Model):
    __tablename__ = 'mastery_records'
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('students.id'), nullable=False)
    topic_id = db.Column(db.Integer, db.ForeignKey('topics.id'), nullable=False)
    mastery_percentage = db.Column(db.Float, default=0.0) # 0 to 100
    learning_status = db.Column(db.String(50), default='Developing understanding')
    # Strong understanding, Developing understanding, Needs revision, Critical learning gap, Insufficient evidence
    attempts_count = db.Column(db.Integer, default=0)
    correct_count = db.Column(db.Integer, default=0)
    last_evaluated = db.Column(db.DateTime, default=get_utc_now, onupdate=get_utc_now)

    topic = db.relationship('Topic')

    def to_dict(self):
        return {
            'id': self.id,
            'topic_id': self.topic_id,
            'topic_name': self.topic.name if self.topic else '',
            'chapter_name': self.topic.chapter_name if self.topic else '',
            'mastery_percentage': round(self.mastery_percentage, 1),
            'learning_status': self.learning_status,
            'attempts_count': self.attempts_count,
            'correct_count': self.correct_count,
            'last_evaluated': self.last_evaluated.isoformat() if self.last_evaluated else None
        }

class StudyPlan(db.Model):
    __tablename__ = 'study_plans'
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('students.id'), nullable=False)
    exam_id = db.Column(db.Integer, db.ForeignKey('exams.id'), nullable=True)
    title = db.Column(db.String(200), nullable=False)
    target_completion_date = db.Column(db.DateTime, nullable=True)
    status = db.Column(db.String(20), default='active') # active, completed, archived
    created_at = db.Column(db.DateTime, default=get_utc_now)

    tasks = db.relationship('StudyPlanTask', backref='plan', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'exam_id': self.exam_id,
            'status': self.status,
            'target_completion_date': self.target_completion_date.isoformat() if self.target_completion_date else None,
            'tasks': [t.to_dict() for t in self.tasks]
        }

class StudyPlanTask(db.Model):
    __tablename__ = 'study_plan_tasks'
    id = db.Column(db.Integer, primary_key=True)
    plan_id = db.Column(db.Integer, db.ForeignKey('study_plans.id'), nullable=False)
    topic_id = db.Column(db.Integer, db.ForeignKey('topics.id'), nullable=False)
    task_description = db.Column(db.Text, nullable=False)
    allocated_minutes = db.Column(db.Integer, default=45)
    is_completed = db.Column(db.Boolean, default=False)
    due_date = db.Column(db.DateTime, nullable=True)

    topic = db.relationship('Topic')

    def to_dict(self):
        return {
            'id': self.id,
            'topic_id': self.topic_id,
            'topic_name': self.topic.name if self.topic else '',
            'task_description': self.task_description,
            'allocated_minutes': self.allocated_minutes,
            'is_completed': self.is_completed,
            'due_date': self.due_date.isoformat() if self.due_date else None
        }

class AuditLog(db.Model):
    __tablename__ = 'audit_logs'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=True)
    action = db.Column(db.String(100), nullable=False)
    resource_type = db.Column(db.String(50), nullable=False)
    resource_id = db.Column(db.Integer, nullable=True)
    details = db.Column(db.Text, nullable=True)
    ip_address = db.Column(db.String(50), nullable=True)
    timestamp = db.Column(db.DateTime, default=get_utc_now)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'action': self.action,
            'resource_type': self.resource_type,
            'resource_id': self.resource_id,
            'details': self.details,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None
        }

class Notification(db.Model):
    __tablename__ = 'notifications'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    title = db.Column(db.String(150), nullable=False)
    message = db.Column(db.Text, nullable=False)
    notification_type = db.Column(db.String(30), default='info') # info, warning, success, exam
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=get_utc_now)

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'message': self.message,
            'notification_type': self.notification_type,
            'is_read': self.is_read,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class SystemSetting(db.Model):
    __tablename__ = 'system_settings'
    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(100), unique=True, nullable=False)
    value = db.Column(db.Text, nullable=False)
    description = db.Column(db.String(255), nullable=True)
