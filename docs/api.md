# EXAMNEXUS AI — API Reference

Base URL: `/api/v1`

## Authentication
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | Public | Authenticate with email + password, returns `token`, `refreshToken`, `user` |
| `POST` | `/auth/refresh` | Public | Exchange `refreshToken` for a new `token` |
| `GET` | `/auth/me` | Bearer | Get current authenticated user profile |
| `PATCH` | `/auth/profile` | Bearer | Update display name and `dailyGoalMinutes` |

## Student Portal & Examinations
| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| `GET` | `/student/dashboard` | `STUDENT` | Exams, mastery records, study plan, achievements, notifications, activity feed |
| `POST` | `/student/study-plan` | `STUDENT` | Add a new study plan task |
| `PATCH` | `/student/study-plan/:id` | `STUDENT` | Toggle study task completion |
| `PATCH` | `/notifications/:id/read` | Bearer | Mark notification as read |
| `POST` | `/ai/assistant` | Bearer | Syllabus-grounded AI assistant query |
| `POST` | `/attempts/start` | `STUDENT` | Start a server-timed exam attempt |
| `PUT` | `/attempts/:id/autosave` | `STUDENT` | Autosave selected answer & review flag |
| `POST` | `/attempts/:id/submit` | `STUDENT` | Submit exam for server-side grading & mastery update |

## Faculty AI Studio
| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| `GET` | `/faculty/overview` | `FACULTY` | Question bank, exams, telemetry, analytics |
| `POST` | `/faculty/ai-generate` | `FACULTY` | Generate syllabus-grounded questions (creates `PENDING` items) |
| `PATCH` | `/faculty/questions/:id/approval` | `FACULTY` | Approve or reject AI-generated questions |
| `POST` | `/faculty/exams` | `FACULTY` | Create a new examination |

## Admin Console & Health
| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| `GET` | `/admin/overview` | `ADMIN` | Platform users, audit logs, real-time client count |
| `POST` | `/admin/demo-reset` | `ADMIN` | Reset in-memory demo environment |
| `GET` | `/health` | Public | Server health status |
