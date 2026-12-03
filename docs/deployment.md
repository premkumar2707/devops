# EXAMNEXUS AI — Deployment, Security & Operations Guide

## 1. Local Development (Fastest)
1. Copy `.env.example` to `.env` and set secrets (`JWT_SECRET`, `JWT_REFRESH_SECRET`).
2. Start Node.js + Socket.IO backend:
   ```bash
   cd server && npm install && node src/server.js
   ```
3. Start React + Vite frontend:
   ```bash
   cd frontend && npm install && npm run dev
   ```
4. (Optional) Start Python FastAPI AI service:
   ```bash
   cd ai-service && pip install -r requirements.txt && uvicorn main:app --port 8000
   ```

## 2. Docker Compose (Full Stack + MySQL)
```bash
cp .env.example .env
docker compose up --build -d
```
- **MySQL** runs on port `3306` with persistent volume `mysql_data`.
- **Node.js Backend** runs on port `4000` (`/api/v1/health`).
- **Python AI Service** runs on port `8000` (`/health`).
- **Frontend (Nginx)** runs on port `80`.

## 3. Database Migrations & Seed
```bash
cd server
npx prisma migrate dev --name init
node prisma/seed.js
```

## 4. Security Controls & Limitations
- Passwords hashed with `bcryptjs` (cost 10).
- Access JWT (`8h`) + Refresh JWT (`7d`), Zod request validation, Helmet headers, CORS allowlist, and rate limiting.
- Exam timers and grading are 100% server-authoritative.
- **Integrity Limitation:** Browser visibility (`TAB_SWITCH`) events are logged as non-invasive indicators only; they are not proof of misconduct, and no invasive webcam/screen recording is performed.

## 5. Backup, Recovery & Rollback
- **MySQL Backup:** `docker exec examnexus-mysql mysqldump -u root -p"$MYSQL_ROOT_PASSWORD" examnexus > backup_$(date +%F).sql`
- **Restore:** `docker exec -i examnexus-mysql mysql -u root -p"$MYSQL_ROOT_PASSWORD" examnexus < backup_YYYY-MM-DD.sql`
- **Rollback:** `git checkout <previous-tag> && docker compose up --build -d`
