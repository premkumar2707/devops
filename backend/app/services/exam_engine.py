import json
from datetime import datetime, timezone
from app.models.models import db, Exam, ExamAttempt, ExamQuestion, Question, StudentAnswer, ExamResult, MasteryRecord, ExamEvent, Student
from app.ai_engine.intelligence import AIIntelligenceEngine

class ExamEngine:
    """
    Authoritative Exam Execution & Security Engine:
    - Server-controlled countdown & automatic expiry enforcement
    - Atomic autosave & state restoration
    - Anti-cheating telemetry logging (Tab switch, Fullscreen exit, Visibility change)
    - Deterministic evaluation & negative marking calculation
    - Dynamic topic mastery record updates
    """

    @classmethod
    def start_exam(cls, exam_id: int, student_id: int) -> dict:
        exam = Exam.query.get(exam_id)
        if not exam:
            return {'error': 'Exam not found'}

        # Check existing attempt
        existing = ExamAttempt.query.filter_by(exam_id=exam_id, student_id=student_id).first()
        if existing and existing.status in ['submitted', 'expired', 'evaluated']:
            return {'error': 'Exam already completed. Duplicate submissions not permitted.'}

        if not existing:
            existing = ExamAttempt(
                exam_id=exam_id,
                student_id=student_id,
                status='in_progress',
                start_time=datetime.now(timezone.utc)
            )
            db.session.add(existing)
            db.session.flush()

        # Questions payload (Do not send correct answer or explanations to student!)
        questions_data = []
        for eq in exam.exam_questions:
            q = eq.question
            if q.approval_status != 'approved':
                continue
            q_dict = q.to_dict(include_correct=False)
            q_dict['marks'] = eq.marks
            # Shuffling options if configured
            if exam.shuffle_options and q_dict.get('options'):
                import random
                random.seed(existing.id + q.id)
                random.shuffle(q_dict['options'])
            questions_data.append(q_dict)

        # Restore any autosaved answers
        saved_answers = {ans.question_id: {
            'selected_option': ans.selected_option_key,
            'is_marked_for_review': ans.is_marked_for_review
        } for ans in existing.answers}

        db.session.commit()

        # Server-authoritative time calculation
        elapsed_sec = int((datetime.now(timezone.utc) - existing.start_time.replace(tzinfo=timezone.utc)).total_seconds())
        remaining_sec = max(0, (exam.duration_minutes * 60) - elapsed_sec)

        return {
            'attempt_id': existing.id,
            'exam_id': exam.id,
            'exam_title': exam.title,
            'duration_minutes': exam.duration_minutes,
            'remaining_seconds': remaining_sec,
            'questions': questions_data,
            'saved_answers': saved_answers,
            'total_questions': len(questions_data)
        }

    @classmethod
    def autosave_answer(cls, attempt_id: int, student_id: int, question_id: int,
                        selected_option: str, is_marked_for_review: bool = False,
                        time_spent: int = 0) -> dict:
        attempt = ExamAttempt.query.filter_by(id=attempt_id, student_id=student_id).first()
        if not attempt or attempt.status != 'in_progress':
            return {'error': 'Attempt inactive or expired'}

        # Server expiry validation
        elapsed_sec = int((datetime.now(timezone.utc) - attempt.start_time.replace(tzinfo=timezone.utc)).total_seconds())
        if elapsed_sec > (attempt.exam.duration_minutes * 60) + 15: # 15s grace for network
            cls.submit_exam(attempt_id, student_id, reason='expired')
            return {'error': 'Exam time has expired. Submission triggered automatically.'}

        answer = StudentAnswer.query.filter_by(attempt_id=attempt_id, question_id=question_id).first()
        if not answer:
            answer = StudentAnswer(
                attempt_id=attempt_id,
                question_id=question_id,
                selected_option_key=selected_option,
                is_marked_for_review=is_marked_for_review,
                response_time_seconds=time_spent
            )
            db.session.add(answer)
        else:
            answer.selected_option_key = selected_option
            answer.is_marked_for_review = is_marked_for_review
            answer.response_time_seconds = time_spent

        db.session.commit()
        return {'status': 'saved', 'question_id': question_id, 'timestamp': datetime.now(timezone.utc).isoformat()}

    @classmethod
    def record_telemetry(cls, attempt_id: int, student_id: int, event_type: str, details: str = '') -> dict:
        attempt = ExamAttempt.query.filter_by(id=attempt_id, student_id=student_id).first()
        if not attempt:
            return {'error': 'Attempt not found'}

        if event_type == 'tab_switch':
            attempt.tab_switch_count += 1
        elif event_type == 'fullscreen_exit':
            attempt.fullscreen_exit_count += 1

        if attempt.tab_switch_count >= 3 or attempt.fullscreen_exit_count >= 3:
            attempt.is_flagged = True

        event = ExamEvent(
            attempt_id=attempt_id,
            event_type=event_type,
            details=details
        )
        db.session.add(event)
        db.session.commit()
        return {
            'status': 'recorded',
            'tab_switches': attempt.tab_switch_count,
            'fullscreen_exits': attempt.fullscreen_exit_count,
            'is_flagged': attempt.is_flagged
        }

    @classmethod
    def submit_exam(cls, attempt_id: int, student_id: int, reason: str = 'user_submitted') -> dict:
        attempt = ExamAttempt.query.filter_by(id=attempt_id, student_id=student_id).first()
        if not attempt:
            return {'error': 'Attempt not found'}

        if attempt.status in ['submitted', 'evaluated']:
            return {'error': 'Exam has already been submitted.'}

        attempt.status = 'submitted' if reason != 'expired' else 'expired'
        attempt.submission_time = datetime.now(timezone.utc)
        attempt.time_spent_seconds = int((attempt.submission_time - attempt.start_time.replace(tzinfo=timezone.utc)).total_seconds())

        # Evaluate Deterministically
        exam = attempt.exam
        total_possible = sum(eq.marks for eq in exam.exam_questions)
        score_obtained = 0.0

        topic_stats = {}
        diff_stats = {'Easy': {'total': 0, 'correct': 0}, 'Medium': {'total': 0, 'correct': 0}, 'Hard': {'total': 0, 'correct': 0}}

        for eq in exam.exam_questions:
            q = eq.question
            top_name = q.topic.name if q.topic else 'General'
            if top_name not in topic_stats:
                topic_stats[top_name] = {'total': 0, 'correct': 0, 'marks_earned': 0.0, 'topic_id': q.topic_id}

            topic_stats[top_name]['total'] += 1
            if q.difficulty_level in diff_stats:
                diff_stats[q.difficulty_level]['total'] += 1

            ans = StudentAnswer.query.filter_by(attempt_id=attempt.id, question_id=q.id).first()
            if ans and ans.selected_option_key:
                # Find correct option
                correct_opt = next((opt for opt in q.options if opt.is_correct), None)
                if correct_opt and correct_opt.option_key.strip().upper() == ans.selected_option_key.strip().upper():
                    ans.is_correct = True
                    ans.marks_awarded = eq.marks
                    score_obtained += eq.marks
                    topic_stats[top_name]['correct'] += 1
                    topic_stats[top_name]['marks_earned'] += eq.marks
                    if q.difficulty_level in diff_stats:
                        diff_stats[q.difficulty_level]['correct'] += 1
                else:
                    ans.is_correct = False
                    penalty = eq.marks * exam.negative_marking
                    ans.marks_awarded = -penalty
                    score_obtained -= penalty
            else:
                if ans:
                    ans.is_correct = False
                    ans.marks_awarded = 0.0

        score_obtained = max(0.0, score_obtained)
        percentage = (score_obtained / max(1.0, total_possible)) * 100.0

        # Grading logic
        if percentage >= 90: grade = 'A+'
        elif percentage >= 80: grade = 'A'
        elif percentage >= 70: grade = 'B'
        elif percentage >= 60: grade = 'C'
        elif percentage >= 50: grade = 'D'
        else: grade = 'F'

        is_passed = percentage >= exam.passing_percentage

        result = ExamResult(
            attempt_id=attempt.id,
            score_obtained=round(score_obtained, 2),
            total_possible=round(total_possible, 2),
            percentage=round(percentage, 2),
            grade=grade,
            is_passed=is_passed,
            topic_breakdown_json=json.dumps(topic_stats),
            difficulty_breakdown_json=json.dumps(diff_stats),
            evaluated_at=datetime.now(timezone.utc)
        )
        db.session.add(result)
        attempt.status = 'evaluated'

        # Update Student Streak & Mastery records
        student = Student.query.get(student_id)
        if student:
            student.streak_count += 1
            student.total_study_minutes += max(10, attempt.time_spent_seconds // 60)

        for top_name, t_data in topic_stats.items():
            top_id = t_data.get('topic_id')
            if top_id:
                m_rec = MasteryRecord.query.filter_by(student_id=student_id, topic_id=top_id).first()
                if not m_rec:
                    m_rec = MasteryRecord(student_id=student_id, topic_id=top_id)
                    db.session.add(m_rec)

                m_rec.attempts_count += t_data['total']
                m_rec.correct_count += t_data['correct']
                if m_rec.attempts_count > 0:
                    m_rec.mastery_percentage = (m_rec.correct_count / m_rec.attempts_count) * 100.0
                diag = AIIntelligenceEngine.diagnose_knowledge_gap(
                    m_rec.attempts_count, m_rec.correct_count, 45.0
                )
                m_rec.learning_status = diag['status']

        db.session.commit()

        return {
            'status': 'evaluated',
            'attempt_id': attempt.id,
            'score': result.score_obtained,
            'total': result.total_possible,
            'percentage': result.percentage,
            'grade': result.grade,
            'is_passed': result.is_passed,
            'topic_breakdown': topic_stats,
            'difficulty_breakdown': diff_stats
        }
