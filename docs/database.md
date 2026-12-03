# EXAMNEXUS AI — Database Architecture (MySQL + Prisma)

## Complete Mermaid ER Diagram (33 Normalized Tables)

```mermaid
erDiagram
    users ||--o| students : "has profile"
    users ||--o| faculty : "has profile"
    users ||--o{ notifications : "receives"
    users ||--o{ activity_logs : "generates"
    users ||--o{ audit_logs : "audited"

    departments ||--o{ students : "enrolls"
    departments ||--o{ faculty : "employs"
    departments ||--o{ classes : "contains"
    departments ||--o{ subjects : "offers"

    academic_years ||--o{ semesters : "contains"
    semesters ||--o{ classes : "runs"
    semesters ||--o{ subjects : "schedules"
    classes ||--o{ students : "assigns"

    subjects ||--o{ topics : "contains"
    subjects ||--o{ study_materials : "has"
    subjects ||--o{ exams : "assesses"

    topics ||--o{ questions : "categorizes"
    topics ||--o{ topic_performance : "tracks"
    topics ||--o{ mastery_records : "measures"
    topics ||--o{ study_plan_tasks : "targets"

    study_materials ||--o{ document_chunks : "split into"
    study_materials ||--o{ ai_generation_jobs : "processes"
    document_chunks ||--o{ questions : "grounds"

    questions ||--o{ question_options : "has"
    questions ||--o{ question_versions : "tracks"
    questions ||--o{ question_reviews : "reviewed in"
    questions ||--o{ exam_questions : "included in"
    questions ||--o{ student_answers : "answered in"

    exams ||--o{ exam_sections : "divided into"
    exams ||--o{ exam_blueprints : "configured by"
    exams ||--o{ exam_questions : "contains"
    exams ||--o{ exam_attempts : "attempted in"

    exam_attempts ||--o{ student_answers : "records"
    exam_attempts ||--o| results : "produces"
    exam_attempts ||--o{ exam_events : "logs"
    exam_attempts ||--o{ topic_performance : "summarizes"

    students ||--o{ exam_attempts : "takes"
    students ||--o{ mastery_records : "maintains"
    students ||--o{ study_plans : "follows"
    study_plans ||--o{ study_plan_tasks : "contains"

    ai_generation_jobs ||--o{ model_feedback : "evaluated by"

    users {
        bigint id PK
        string email UK
        string password_hash
        enum role "STUDENT, FACULTY, ADMIN"
        boolean is_active
        datetime created_at
        datetime updated_at
    }
    students {
        bigint id PK
        bigint user_id FK
        string register_number UK
        bigint department_id FK
        bigint class_id FK
        int study_streak
    }
    faculty {
        bigint id PK
        bigint user_id FK
        string employee_id UK
        bigint department_id FK
        string designation
    }
    departments {
        bigint id PK
        string code UK
        string name
    }
    academic_years {
        bigint id PK
        string label UK
        boolean is_current
    }
    semesters {
        bigint id PK
        bigint academic_year_id FK
        int number
    }
    classes {
        bigint id PK
        bigint department_id FK
        bigint semester_id FK
        string section
    }
    subjects {
        bigint id PK
        bigint department_id FK
        bigint semester_id FK
        string code UK
        string name
    }
    topics {
        bigint id PK
        bigint subject_id FK
        string chapter_name
        string name
        int importance_weight
    }
    study_materials {
        bigint id PK
        bigint subject_id FK
        bigint uploaded_by FK
        string file_name
        string file_path
        int page_count
    }
    document_chunks {
        bigint id PK
        bigint material_id FK
        int page_number
        string heading
        text content
    }
    questions {
        bigint id PK
        bigint topic_id FK
        bigint source_chunk_id FK
        enum type "MCQ, MSQ, TF, FIB, SHORT, DESC, SCENARIO"
        enum difficulty "EASY, MEDIUM, HARD"
        enum approval_status "PENDING, APPROVED, REJECTED"
        text stem
        text explanation
        float quality_score
    }
    question_options {
        bigint id PK
        bigint question_id FK
        string option_key
        text option_text
        boolean is_correct
    }
    question_versions {
        bigint id PK
        bigint question_id FK
        int version_number
        json snapshot
        bigint edited_by FK
    }
    question_reviews {
        bigint id PK
        bigint question_id FK
        bigint reviewer_id FK
        enum decision
        text comments
    }
    exams {
        bigint id PK
        bigint subject_id FK
        bigint created_by FK
        string title
        enum mode "SCHEDULED, INSTANT, PRACTICE"
        int duration_minutes
        float total_marks
        float negative_marking
        boolean is_published
    }
    exam_sections {
        bigint id PK
        bigint exam_id FK
        string title
        int sort_order
    }
    exam_blueprints {
        bigint id PK
        bigint exam_id FK
        bigint topic_id FK
        enum difficulty
        int question_count
    }
    exam_questions {
        bigint id PK
        bigint exam_id FK
        bigint section_id FK
        bigint question_id FK
        float marks
        int sort_order
    }
    exam_attempts {
        bigint id PK
        bigint exam_id FK
        bigint student_id FK
        enum status "IN_PROGRESS, SUBMITTED, EXPIRED"
        datetime started_at
        datetime expires_at
        datetime submitted_at
    }
    student_answers {
        bigint id PK
        bigint attempt_id FK
        bigint question_id FK
        json selected_answer
        boolean is_marked_review
        int time_spent_sec
        boolean is_correct
        float marks_awarded
    }
    results {
        bigint id PK
        bigint attempt_id FK
        float score
        float max_score
        float percentage
        boolean is_published
    }
    topic_performance {
        bigint id PK
        bigint attempt_id FK
        bigint topic_id FK
        float accuracy
        int avg_time_sec
    }
    mastery_records {
        bigint id PK
        bigint student_id FK
        bigint topic_id FK
        float mastery_score
        enum status "STRONG, DEVELOPING, NEEDS_REVISION, CRITICAL_GAP, INSUFFICIENT_EVIDENCE"
        int attempt_count
    }
    study_plans {
        bigint id PK
        bigint student_id FK
        int daily_minutes
        datetime target_exam_date
    }
    study_plan_tasks {
        bigint id PK
        bigint study_plan_id FK
        bigint topic_id FK
        date scheduled_date
        int duration_minutes
        boolean is_completed
    }
    ai_generation_jobs {
        bigint id PK
        bigint material_id FK
        bigint requested_by FK
        enum status "QUEUED, PROCESSING, COMPLETED, FAILED"
        int generated_count
    }
    notifications {
        bigint id PK
        bigint user_id FK
        string title
        text message
        boolean is_read
    }
    activity_logs {
        bigint id PK
        bigint user_id FK
        string action
        json metadata
    }
    exam_events {
        bigint id PK
        bigint attempt_id FK
        enum event_type "TAB_SWITCH, FULLSCREEN_EXIT, VISIBILITY_HIDDEN"
        datetime occurred_at
    }
    model_feedback {
        bigint id PK
        bigint job_id FK
        bigint faculty_id FK
        int rating
        text notes
    }
    audit_logs {
        bigint id PK
        bigint actor_id FK
        string resource
        string action
        string ip_address
        datetime created_at
    }
    system_settings {
        bigint id PK
        string setting_key UK
        json setting_value
    }
```
