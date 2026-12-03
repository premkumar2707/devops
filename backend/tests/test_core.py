import json
import pytest
from run import create_app
from app.models.models import db, User, Exam, Question, Student
from app.services.exam_engine import ExamEngine
from app.ai_engine.intelligence import AIIntelligenceEngine

@pytest.fixture
def client():
    app = create_app()
    app.config['TESTING'] = True
    with app.test_client() as client:
        with app.app_context():
            yield client

def test_health_check(client):
    rv = client.get('/health')
    assert rv.status_code == 200
    data = json.loads(rv.data)
    assert data['status'] == 'healthy'
    assert data['ai_engine'] == 'ready'

def test_login_flow(client):
    # Test Student Login
    rv = client.post('/api/v1/auth/login', json={
        'email': 'student@examnexus.ai',
        'password': 'Student@2026'
    })
    assert rv.status_code == 200
    data = json.loads(rv.data)
    assert 'token' in data
    assert data['user']['role'] == 'student'

    # Test Faculty Login
    rv = client.post('/api/v1/auth/login', json={
        'email': 'faculty@examnexus.ai',
        'password': 'Faculty@2026'
    })
    assert rv.status_code == 200
    assert json.loads(rv.data)['user']['role'] == 'faculty'

def test_duplicate_question_detection():
    q1 = "Under network partitioning in Brewer's CAP Theorem, what fundamental trade-off is required?"
    existing = [{'question_text': "Under network partitioning (P) in Brewer's CAP Theorem, what fundamental trade-off must a distributed database make?"}]
    res = AIIntelligenceEngine.detect_duplicates(q1, existing)
    assert res['is_duplicate'] is True
    assert res['similarity_score'] > 0.70

def test_exam_lifecycle(client):
    # Student starts exam
    with client.application.app_context():
        student = Student.query.first()
        exam = Exam.query.first()
        start_res = ExamEngine.start_exam(exam.id, student.id)
        assert 'attempt_id' in start_res
        attempt_id = start_res['attempt_id']
        first_q = start_res['questions'][0]

        # Autosave answer
        save_res = ExamEngine.autosave_answer(
            attempt_id=attempt_id,
            student_id=student.id,
            question_id=first_q['id'],
            selected_option='A',
            is_marked_for_review=False
        )
        assert save_res['status'] == 'saved'

        # Submit exam
        sub_res = ExamEngine.submit_exam(attempt_id, student.id)
        assert sub_res['status'] == 'evaluated'
        assert 'score' in sub_res
        assert 'grade' in sub_res
