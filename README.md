# EXAMNEXUS AI

**Enterprise-Grade AI-Powered Examination, Assessment Intelligence & Adaptive Learning Ecosystem**

Built for **Sapthagiri NPS University (SNPSU)** with an Apple-inspired Liquid Glass + Neo Glassmorphism UI, real-time Socket.IO exam telemetry, server-authoritative timing and grading, and syllabus-grounded AI question synthesis.

---

## Core Learning Cycle

`Examination -> Intelligent Performance Analysis -> Knowledge Gap Detection -> Personalized Learning Recovery -> Adaptive Practice -> Targeted Reassessment -> Updated Learning Mastery`

---

## Architecture & Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS, Framer Motion, Recharts, React Router v7, React Hook Form + Zod, Axios, Socket.IO Client |
| **Backend** | Node.js, Express.js, Socket.IO, JWT + Refresh Tokens, `bcryptjs`, `express-rate-limit`, `helmet`, Zod |
| **Database** | Prisma ORM + MySQL 8.0 schema (with built-in in-memory demo mode for instant startup) |
| **AI Service** | Python FastAPI, PyMuPDF (PDF extraction), scikit-learn TF-IDF similarity deduplication |
| **DevOps & CI** | Docker & Docker Compose, GitHub Actions CI, Node native test runner, Pytest |

---

## Quick Start (Local Development)

### 1. Start the Backend Server
```bash
cd server
npm install
npm start
# Runs on http://localhost:4000
```

### 2. Start the Frontend Dev Server
```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5174 (or 5173)
```

### 3. (Optional) Start the Python AI Service
```bash
cd ai-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 4. Docker Compose (Full Stack)
```bash
cp .env.example .env
docker compose up --build
```

---

## Demo Accounts (1-Click Login Available at `/login`)

| Role | Email | Password | Portal |
| --- | --- | --- | --- |
| **Student** | `student@snpsu.edu.in` | `Student@2026` | `/portal/student` |
| **Faculty** | `faculty@snpsu.edu.in` | `Faculty@2026` | `/portal/faculty` |
| **Admin** | `admin@snpsu.edu.in` | `Admin@2026` | `/portal/admin` |

---

## Testing

```bash
# Backend API & RBAC integration tests (requires server on :4000)
cd server && npm test

# Frontend production build check
cd frontend && npm run build

# AI service tests
cd ai-service && python -m pytest tests/
```

---

## Security Highlights

- Passwords hashed with `bcryptjs` (`compareSync` / `hashSync`).
- Short-lived JWT access tokens + 7-day refresh tokens (`/api/v1/auth/refresh`) with automatic Axios retry.
- Strict Role-Based Access Control (`STUDENT`, `FACULTY`, `ADMIN`).
- Server-authoritative exam timers, autosave, and server-side evaluation.
- AI-generated questions are gated behind `PENDING` -> Faculty `APPROVED` before appearing in live exams.
- Rate limiting (`express-rate-limit`), secure headers (`helmet`), and Zod request validation.
