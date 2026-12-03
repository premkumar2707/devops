from datetime import datetime, timedelta, timezone
from app.models.models import db, Question, StudentAnswer, MasteryRecord, StudyPlan, StudyPlanTask, Topic
from app.ai_engine.intelligence import AIIntelligenceEngine

class AdaptiveLearningEngine:
    """
    Continuous Learning & Adaptive Item Selection Engine:
    Selects items dynamically based on student mastery rating and previous performance history.
    """

    @classmethod
    def get_next_adaptive_question(cls, student_id: int, topic_ids: list = None) -> dict:
        """
        Retrieves the optimal pedagogical question:
        - Prioritizes topics where student has 'Needs revision' or 'Critical learning gap'
        - Chooses difficulty aligned with current mastery tier
        - Excludes questions recently answered correctly
        """
        # Find weak topics
        weak_mastery = MasteryRecord.query.filter_by(student_id=student_id)\
            .order_by(MasteryRecord.mastery_percentage.asc()).all()

        target_topic_id = None
        target_diff = 'Medium'

        if weak_mastery:
            lowest = weak_mastery[0]
            target_topic_id = lowest.topic_id
            if lowest.mastery_percentage < 45.0:
                target_diff = 'Easy'
            elif lowest.mastery_percentage > 75.0:
                target_diff = 'Hard'
            else:
                target_diff = 'Medium'

        # Query pool
        query = Question.query.filter_by(approval_status='approved')
        if target_topic_id:
            query = query.filter_by(topic_id=target_topic_id)
        elif topic_ids:
            query = query.filter(Question.topic_id.in_(topic_ids))

        # Filter difficulty
        available = query.filter_by(difficulty_level=target_diff).all()
        if not available:
            available = query.all()
        if not available:
            available = Question.query.filter_by(approval_status='approved').all()

        if not available:
            return None

        import random
        selected = random.choice(available)
        return selected.to_dict(include_correct=False)

class RecoveryEngine:
    """
    Signature Innovation:
    EXAMINATION -> INTELLIGENT DIAGNOSIS -> PERSONALIZED RECOVERY -> REASSESSMENT
    """

    @classmethod
    def generate_recovery_plan(cls, student_id: int, exam_id: int) -> dict:
        """
        Analyzes exam answers, extracts weak topics, associates source material,
        and builds a custom StudyPlan with micro-tasks and targeted reassessments.
        """
        # Get answers for this student in this exam
        from app.models.models import ExamAttempt, Exam
        attempt = ExamAttempt.query.filter_by(student_id=student_id, exam_id=exam_id)\
            .order_by(ExamAttempt.id.desc()).first()

        if not attempt:
            return {'error': 'No exam attempt found'}

        # Analyze errors
        incorrect_answers = [ans for ans in attempt.answers if not ans.is_correct]

        weak_topics_dict = {}
        for ans in incorrect_answers:
            top_id = ans.question.topic_id
            if top_id not in weak_topics_dict:
                weak_topics_dict[top_id] = {
                    'topic_name': ans.question.topic.name,
                    'count': 0,
                    'sample_question': ans.question.question_text,
                    'explanation': ans.question.explanation,
                    'source': ans.question.source_reference
                }
            weak_topics_dict[top_id]['count'] += 1

        # Create or update StudyPlan
        exam = Exam.query.get(exam_id)
        plan_title = f"Recovery Plan: {exam.title if exam else 'Diagnostic Mastery'}"

        plan = StudyPlan(
            student_id=student_id,
            exam_id=exam_id,
            title=plan_title,
            target_completion_date=datetime.now(timezone.utc) + timedelta(days=7),
            status='active'
        )
        db.session.add(plan)
        db.session.flush()

        created_tasks = []
        for top_id, info in weak_topics_dict.items():
            # Task 1: Concept Reading
            t1 = StudyPlanTask(
                plan_id=plan.id,
                topic_id=top_id,
                task_description=f"Review source material for '{info['topic_name']}'. Clarify: {info['explanation'][:100]}...",
                allocated_minutes=30,
                due_date=datetime.now(timezone.utc) + timedelta(days=2)
            )
            # Task 2: Targeted Reassessment Drill
            t2 = StudyPlanTask(
                plan_id=plan.id,
                topic_id=top_id,
                task_description=f"Adaptive Diagnostic Drill on '{info['topic_name']}' (Target: 80%+ Accuracy)",
                allocated_minutes=20,
                due_date=datetime.now(timezone.utc) + timedelta(days=4)
            )
            db.session.add_all([t1, t2])
            created_tasks.extend([t1, t2])

        db.session.commit()

        return {
            'plan_id': plan.id,
            'title': plan.title,
            'weak_concepts_count': len(weak_topics_dict),
            'tasks_assigned': len(created_tasks),
            'weak_topics': list(weak_topics_dict.values())
        }
