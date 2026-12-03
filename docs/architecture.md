# EXAMNEXUS AI — System Audit, Architecture & Engineering Blueprint

## 1. Existing Project Audit

### 1.1 Existing Working Functionality
- **Vercel Serverless Prototype (`api/index.js`, `api/db.js`, `dev-server.js`)**: Node HTTP dev server on port 3000 with in-memory mock dataset (`api/db.js`, 227 lines) and single-file query router (`api/index.js`, 331 lines) supporting demo login, exam start, autosave, submit, and telemetry.
- **Python AI Micro-prototype (`api/ai_engine.py`)**: Pure-Python `AIIntelligence` class (120 lines) implementing Bloom taxonomy keyword classification, TF-IDF cosine similarity duplicate detection, and template-based question synthesis.
- **Legacy Flask Backend (`backend/`)**: SQLAlchemy models (`backend/app/models/models.py`, 498 lines), SQLite DB (`backend/instance/examnexus.db`), and 4 passing pytest unit tests (`backend/tests/test_core.py`).
- **Static Public UI (`public/`)**: Vanilla HTML/CSS/JS landing page (`public/index.html`, 1096 lines; `public/css/style.css`, 521 lines; `public/js/app.js`, 483 lines; `public/js/canvas.js`, 103 lines).

### 1.2 Partially Implemented Functionality
- **AI Question Generation**: Currently uses template string interpolation rather than real PDF/OCR extraction (PyMuPDF/pdfplumber/Tesseract), semantic chunking, or LLM/Sentence-Transformer grounding.
- **Portals (`public/index.html`, `public/js/app.js`)**: UI shells exist for Student, Faculty, and Admin portals, but CSS classes in `public/index.html` do not fully match `public/css/style.css`, and several actions rely on static/in-memory mock data.
- **Docker & CI (`Dockerfile`, `docker-compose.yml`, `.github/workflows/ci.yml`)**: Configured only for the legacy Flask SQLite monolith, not the 3-tier React + Node.js/Express/MySQL + FastAPI AI architecture.

### 1.3 Missing Functionality (vs. Master Specification)
- **Frontend Stack**: Missing React.js, Tailwind CSS, Framer Motion, React Router, Recharts/Chart.js, React Hook Form, and Zod validation.
- **Main Backend Stack**: Missing Node.js + Express.js `/api/v1/` modular REST API, Prisma ORM, MySQL database, Socket.IO real-time proctoring/autosave, Zod/Joi validation, rate limiting, and OpenAPI documentation.
- **AI Service**: Missing FastAPI service (`ai-service/`) with PDF text extraction, OCR, chunking, misconception analysis, adaptive engine, and question quality scoring.
- **Testing**: Missing Vitest/Jest, Supertest, and Playwright E2E/security tests.

### 1.4 Broken Integrations & Deficiencies
- **Broken Integrations**: `public/index.html` was rewritten with new class names (`snpsu-nav`, `portal-wrapper`, `student-dash-grid`) without corresponding CSS rules in `public/css/style.css` or matching handlers in `public/js/app.js`.
- **Backend Deficiencies**: Main application logic is split between legacy Python Flask and an in-memory Node script (`api/index.js`) with no persistence, no transactions, and no Socket.IO.
- **Database Deficiencies**: No MySQL/Prisma schema; legacy SQLite lacks full 33-table normalization (`document_chunks`, `question_versions`, `question_reviews`, `exam_sections`, `exam_blueprints`, `study_plan_tasks`, `ai_generation_jobs`, `model_feedback`, `system_settings`).
- **Security Deficiencies**: Plaintext passwords in `api/db.js`, fake non-cryptographic tokens (`AUTH-STU-...`), `Access-Control-Allow-Origin: *`, no bcrypt/argon2, no JWT verification middleware, no RBAC/resource-ownership enforcement, no Helmet/rate-limiting.

---

## 2. Final System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (React 18 + Vite + Tailwind + Framer Motion)"]
        LP["Landing Page & Design System"]
        SP["Student Portal & Exam Arena"]
        FP["Faculty Portal & AI Studio"]
        AP["Admin Governance Portal"]
    end

    subgraph Backend["Main Backend (Node.js + Express.js + Prisma)"]
        API["REST API (/api/v1/*)"]
        AUTH["JWT Auth + RBAC + Resource Guards"]
        EXAM["Exam Engine (Server Timer, Autosave, Grading)"]
        WS["Socket.IO (Real-time Telemetry & Sync)"]
        PRISMA["Prisma ORM"]
    end

    subgraph Database["MySQL 8.0"]
        MYSQL[("33 Normalized Tables\nTransactions & Indexes")]
    end

    subgraph AIService["Python AI Service (FastAPI)"]
        PDF["PyMuPDF / pdfplumber / Tesseract OCR"]
        QGEN["Syllabus-Grounded Question Generator"]
        KGI["Knowledge Gap & Misconception Engine"]
        ADAPT["Adaptive Learning & Quality Analyzer"]
        LLM["Ollama / Sentence-Transformers (Optional Local)"]
    end

    Client <-->|"HTTPS REST + WSS"| API
    Client <-->|"Socket.IO"| WS
    API --> AUTH --> EXAM --> PRISMA
    WS --> EXAM
    PRISMA <-->|"SQL / Transactions"| MYSQL
    EXAM <-->|"Internal HTTP API (with Graceful Fallback)"| AIService
    PDF --> QGEN --> LLM
    KGI --> ADAPT
```

---

## 3. Monorepo Repository Structure

```text
EXAMNEXUS-AI/
├── frontend/                  # React.js + Vite + Tailwind CSS + Framer Motion
│   ├── src/
│   │   ├── components/        # Reusable UI primitives, charts, modals
│   │   ├── pages/             # Landing, Login, Register, ExamArena
│   │   ├── layouts/           # PublicLayout, PortalLayout
│   │   ├── dashboards/        # StudentDashboard, FacultyDashboard, AdminDashboard
│   │   ├── student/           # Exam interface, study planner, gap reports
│   │   ├── faculty/           # Question bank, AI studio, blueprint builder
│   │   ├── admin/             # User/dept/system governance
│   │   ├── services/          # Axios API clients & Socket.IO client
│   │   ├── hooks/             # Custom React hooks
│   │   ├── context/           # AuthContext, ThemeContext, ToastContext
│   │   ├── utils/             # Formatters, validators
│   │   └── styles/            # Tailwind & design tokens
│   └── package.json
├── backend/                   # Node.js + Express.js + Prisma + Socket.IO
│   ├── src/
│   │   ├── config/            # Env, CORS, logger, rate-limit
│   │   ├── controllers/       # Route controllers
│   │   ├── routes/v1/         # /api/v1/* modular routers
│   │   ├── services/          # Business logic & transactions
│   │   ├── middleware/        # JWT auth, RBAC, error handler, Zod validate
│   │   ├── validators/        # Zod schemas
│   │   ├── sockets/           # Socket.IO exam timer & telemetry
│   │   ├── app.js
│   │   └── server.js
│   ├── prisma/
│   │   └── schema.prisma
│   ├── tests/                 # Vitest + Supertest
│   └── package.json
├── ai-service/                # Python + FastAPI (Specialized AI/ML only)
│   ├── app/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── pdf/
│   │   ├── generation/
│   │   ├── learning/
│   │   └── main.py
│   └── requirements.txt
├── docs/
│   ├── architecture.md
│   ├── database.md
│   └── project-tracker.md
├── .github/workflows/
├── docker-compose.yml
└── README.md
```

---

## 4. API Architecture (`/api/v1/`)

| Module | Base Path | Key Endpoints | Auth / Roles |
| :--- | :--- | :--- | :--- |
| Auth | `/api/v1/auth` | `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `GET /me` | Public / Authenticated |
| Users & Admin | `/api/v1/admin` | `GET /stats`, `GET/PATCH /users`, `GET /audit-logs`, `GET /health`, `GET/PUT /settings` | `ADMIN` |
| Academics | `/api/v1/academics` | CRUD `/departments`, `/academic-years`, `/semesters`, `/classes`, `/subjects`, `/topics` | `ADMIN`, `FACULTY` (read: `STUDENT`) |
| Study Materials | `/api/v1/materials` | `POST /upload`, `GET /`, `GET /:id/chunks`, `DELETE /:id` | `FACULTY`, `ADMIN` |
| AI Orchestration | `/api/v1/ai` | `POST /generate-questions`, `GET /jobs/:id`, `POST /quality-check`, `POST /recovery-plan` | `FACULTY`, `STUDENT` (recovery) |
| Question Bank | `/api/v1/questions` | CRUD `/`, `POST /:id/approve`, `POST /:id/reject`, `GET /:id/versions`, `POST /import`, `GET /export` | `FACULTY`, `ADMIN` |
| Examinations | `/api/v1/exams` | CRUD `/`, `POST /:id/blueprint`, `POST /:id/publish`, `GET /:id/analytics` | `FACULTY`, `STUDENT` (assigned) |
| Exam Attempts | `/api/v1/attempts` | `POST /start`, `PUT /:id/autosave`, `POST /:id/events`, `POST /:id/submit`, `GET /:id/result` | `STUDENT` (owner only) |
| Adaptive & Planner | `/api/v1/learning` | `GET /mastery`, `GET /gaps`, `POST /adaptive/next`, `GET/PUT /study-plan`, `GET /misconceptions` | `STUDENT` (owner), `FACULTY` |
| Notifications | `/api/v1/notifications` | `GET /`, `PATCH /:id/read`, `POST /broadcast` | Authenticated / `ADMIN` |

---

## 5. Two-Member Team Division

- **Developer 1 (Frontend & Product Engineering)**: React + Vite architecture, Tailwind design system, 15-section Landing Page, Student Portal & Distraction-Free Exam Arena, Faculty Studio, Admin Portal, Recharts visualizations, Socket.IO client, Playwright E2E tests.
- **Developer 2 (Backend, AI & DevOps)**: Node.js + Express `/api/v1` modular monolith, Prisma + MySQL 33-table schema, JWT + RBAC + resource guards, Transaction-safe Exam Engine, FastAPI Python AI service (PyMuPDF, OCR, TF-IDF/LLM, Knowledge Gap, Adaptive Engine), Docker Compose & GitHub Actions CI/CD, Vitest/Supertest/Pytest.
