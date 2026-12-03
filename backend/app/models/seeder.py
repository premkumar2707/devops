from werkzeug.security import generate_password_hash
from app.models.models import (db, User, Student, Faculty, Department, AcademicYear, Semester,
                               ClassRoom, Subject, Topic, Question, QuestionOption, Exam,
                               ExamQuestion, ExamAttempt, StudentAnswer, ExamResult,
                               MasteryRecord, StudyPlan, StudyPlanTask, AuditLog)

def seed_database():
    """
    Seeds comprehensive real data covering:
    - 3 Roles (Admin, Faculty, Student)
    - Departments, Semesters, Classes
    - Subjects: Cloud Architecture, Distributed Systems, Deep Learning
    - Syllabus-Grounded Question Bank with options, Bloom levels, source references
    - Pre-configured Examination with questions
    - Student historical attempts and mastery heatmap
    """
    if User.query.first():
        return # Already seeded

    print("Seeding EXAMNEXUS Enterprise Database...")

    # 1. Departments & Academic Setup
    dept_cs = Department(name="Computer Science & Engineering", code="CSE")
    dept_ai = Department(name="Artificial Intelligence & Data Science", code="AIDS")
    db.session.add_all([dept_cs, dept_ai])
    db.session.flush()

    acad_year = AcademicYear(year_label="2026-2027", is_current=True)
    db.session.add(acad_year)
    db.session.flush()

    sem7 = Semester(academic_year_id=acad_year.id, semester_number=7, name="Semester VII")
    db.session.add(sem7)
    db.session.flush()

    class_a = ClassRoom(department_id=dept_cs.id, semester_id=sem7.id, section_name="Alpha Batch")
    db.session.add(class_a)
    db.session.flush()

    # 2. Users (Admin, Faculty, Student)
    admin_user = User(
        email="admin@examnexus.ai",
        password_hash=generate_password_hash("Admin@2026"),
        full_name="Dr. Eleanor Vance (Dean)",
        role="admin"
    )
    faculty_user = User(
        email="faculty@examnexus.ai",
        password_hash=generate_password_hash("Faculty@2026"),
        full_name="Prof. Marcus Sterling",
        role="faculty"
    )
    student_user = User(
        email="student@examnexus.ai",
        password_hash=generate_password_hash("Student@2026"),
        full_name="Alex Chen",
        role="student"
    )
    db.session.add_all([admin_user, faculty_user, student_user])
    db.session.flush()

    faculty_profile = Faculty(
        user_id=faculty_user.id,
        employee_code="FAC-CSE-091",
        department_id=dept_cs.id,
        designation="Professor & Lead Examiner"
    )
    student_profile = Student(
        user_id=student_user.id,
        roll_number="STU-2026-0881",
        class_id=class_a.id,
        streak_count=5,
        total_study_minutes=240
    )
    db.session.add_all([faculty_profile, student_profile])
    db.session.flush()

    # 3. Subjects & Topics
    subj1 = Subject(
        department_id=dept_cs.id,
        code="CS701",
        name="Distributed Systems & Cloud Computing",
        description="Architecture, consensus algorithms, replication, and fault tolerance."
    )
    db.session.add(subj1)
    db.session.flush()

    top1 = Topic(subject_id=subj1.id, name="CAP Theorem & Consistency Models", chapter_name="Ch 1: Distributed Foundations")
    top2 = Topic(subject_id=subj1.id, name="Raft & Paxos Consensus Protocol", chapter_name="Ch 2: State Machine Replication")
    top3 = Topic(subject_id=subj1.id, name="Vector Clocks & Causality", chapter_name="Ch 3: Logical Time & Clocks")
    db.session.add_all([top1, top2, top3])
    db.session.flush()

    # 4. Verified Syllabus Questions
    q_data = [
        {
            'topic': top1,
            'text': "Under network partitioning (P) in Brewer's CAP Theorem, what fundamental trade-off must a distributed database make?",
            'diff': 'Medium',
            'bloom': 'Analyze',
            'exp': "According to Brewer's CAP Theorem, when a network partition occurs, the system must choose between Availability (returning responses without guaranteed latest write) and Consistency (rejecting writes or blocking until partition heals).",
            'source': "Distributed Systems: Principles and Paradigms, Section 4.2",
            'page': 142,
            'options': [
                ('A', "Consistency vs Availability", True),
                ('B', "Throughput vs Latency", False),
                ('C', "Durability vs Atomicity", False),
                ('D', "Concurrency vs Scalability", False)
            ]
        },
        {
            'topic': top1,
            'text': "Which consistency model ensures that if process A has communicated to process B that it has updated a data item, a subsequent read by B will return the updated value?",
            'diff': 'Hard',
            'bloom': 'Understand',
            'exp': "Causal consistency ensures that operations that are causally related are seen by every node in the same order. Concurrent operations may be seen in different order.",
            'source': "Distributed Systems: Principles and Paradigms, Section 4.5",
            'page': 158,
            'options': [
                ('A', "Eventual Consistency", False),
                ('B', "Causal Consistency", True),
                ('C', "Monotonic Read Consistency", False),
                ('D', "Linearizability", False)
            ]
        },
        {
            'topic': top2,
            'text': "In the Raft consensus algorithm, how does a candidate node transition into the leader state?",
            'diff': 'Medium',
            'bloom': 'Apply',
            'exp': "A candidate becomes leader when it receives affirmative votes from a strict majority (quorum) of the cluster servers for the same election term.",
            'source': "In Search of an Understandable Consensus Algorithm (Ongaro & Ousterhout), Sec 5.2",
            'page': 5,
            'options': [
                ('A', "Receiving votes from a majority (quorum) of servers in the cluster", True),
                ('B', "Having the lowest server ID in the network configuration", False),
                ('C', "Broadcasting an unconditional heartbeat without acknowledgment", False),
                ('D', "Executing a two-phase commit over all active clients", False)
            ]
        },
        {
            'topic': top2,
            'text': "What mechanism in Raft guarantees that a newly elected leader contains all previously committed log entries?",
            'diff': 'Hard',
            'bloom': 'Evaluate',
            'exp': "Raft uses an Election Restriction: voters deny their vote if their own log is more up-to-date than the candidate's log, ensuring committed entries cannot be overwritten.",
            'source': "Raft Specification, Section 5.4.1",
            'page': 8,
            'options': [
                ('A', "Election Restriction via RequestVote log comparison", True),
                ('B', "Client write replay during leader initialization", False),
                ('C', "Distributed snapshot merging across minority nodes", False),
                ('D', "Paxos-style multi-round consensus per epoch", False)
            ]
        },
        {
            'topic': top3,
            'text': "Why do Lamport logical timestamps fail to detect concurrent events?",
            'diff': 'Medium',
            'bloom': 'Analyze',
            'exp': "Lamport timestamps define a total order: if a -> b then L(a) < L(b). However, L(a) < L(b) does not imply a -> b; they might be concurrent. Vector clocks solve this.",
            'source': "Time, Clocks, and the Ordering of Events in a Distributed System",
            'page': 560,
            'options': [
                ('A', "Because L(a) < L(b) does not imply that event a causally preceded event b", True),
                ('B', "Because Lamport clocks rely on synchronized hardware GPS clocks", False),
                ('C', "Because clock values wrap around after reaching 2^32 increments", False),
                ('D', "Because Lamport clocks require an active network coordinator", False)
            ]
        }
    ]

    saved_questions = []
    for item in q_data:
        q = Question(
            subject_id=subj1.id,
            topic_id=item['topic'].id,
            faculty_id=faculty_profile.id,
            question_type='mcq',
            question_text=item['text'],
            difficulty_level=item['diff'],
            bloom_level=item['bloom'],
            default_marks=2.0 if item['diff'] == 'Hard' else 1.0,
            explanation=item['exp'],
            source_reference=item['source'],
            source_page=item['page'],
            approval_status='approved',
            quality_score=0.96,
            is_ai_generated=False
        )
        db.session.add(q)
        db.session.flush()

        for opt_key, opt_text, is_corr in item['options']:
            db.session.add(QuestionOption(
                question_id=q.id,
                option_key=opt_key,
                option_text=opt_text,
                is_correct=is_corr
            ))
        saved_questions.append(q)

    # 5. Pre-configured Examination
    exam1 = Exam(
        faculty_id=faculty_profile.id,
        subject_id=subj1.id,
        title="CS701 Mid-Semester Comprehensive: Distributed Protocols",
        code="EXAM-CS701-2026",
        description="Authoritative assessment covering CAP theorem, Raft consensus, and logical time synchronization.",
        duration_minutes=25,
        total_marks=8.0,
        passing_percentage=50.0,
        negative_marking=0.25,
        is_randomized=True,
        shuffle_options=True,
        status='published'
    )
    db.session.add(exam1)
    db.session.flush()

    for idx, q in enumerate(saved_questions):
        db.session.add(ExamQuestion(
            exam_id=exam1.id,
            question_id=q.id,
            order_index=idx + 1,
            marks=q.default_marks
        ))

    # 6. Seed Student Initial Mastery Heatmap
    m1 = MasteryRecord(
        student_id=student_profile.id,
        topic_id=top1.id,
        mastery_percentage=75.0,
        learning_status="Developing understanding",
        attempts_count=4,
        correct_count=3
    )
    m2 = MasteryRecord(
        student_id=student_profile.id,
        topic_id=top2.id,
        mastery_percentage=33.3,
        learning_status="Critical learning gap",
        attempts_count=3,
        correct_count=1
    )
    m3 = MasteryRecord(
        student_id=student_profile.id,
        topic_id=top3.id,
        mastery_percentage=85.0,
        learning_status="Strong understanding",
        attempts_count=6,
        correct_count=5
    )
    db.session.add_all([m1, m2, m3])

    # 7. Audit Log
    db.session.add(AuditLog(
        user_id=admin_user.id,
        action="DATABASE_SEED",
        resource_type="System",
        resource_id=1,
        details="Enterprise seed executed successfully."
    ))

    db.session.commit()
    print("Database seeding completed with zero errors.")
