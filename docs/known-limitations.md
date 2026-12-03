# EXAMNEXUS AI — Known Limitations & Future Improvements

## Current Known Limitations

1. **In-Memory Runtime Store vs. MySQL Persistence**
   - While the full 36-table normalized Prisma schema (`server/prisma/schema.prisma`) and seed script (`server/prisma/seed.js`) are implemented, the live Node.js server currently operates against `server/src/demoData.js` in memory so the demo runs without requiring a local MySQL daemon.
   - Restarting the Node server resets runtime exam attempts and newly generated questions unless wired to MySQL via `npx prisma migrate dev`.

2. **Non-Invasive Integrity Telemetry (Not Cheat-Proof)**
   - Browser `visibilitychange` (`TAB_SWITCH`) events are logged to the Faculty Live Telemetry stream as neutral indicators only. No invasive webcam, microphone, or OS-level lockdown is performed, and browser telemetry cannot prevent external devices.

3. **Python FastAPI AI Service Dependencies**
   - `ai-service/` (`main.py`, `requirements.txt`, `tests/test_ai.py`) is implemented with PyMuPDF and scikit-learn TF-IDF deduplication, but the local Python `venv` does not have `fastapi` installed yet. The Node.js backend automatically provides a syllabus-grounded fallback when `AI_SERVICE_URL` is unreachable.

4. **PDF Export Format**
   - Student Results CSV export generates a downloadable `.csv` file directly in-browser; PDF export uses browser print-to-PDF (`window.print()`).

## Planned Future Improvements

- Wire `server/src/server.js` controllers directly to `PrismaClient` + MySQL 8.0 for full multi-user persistence.
- Split `server/src/server.js` into modular `routes/`, `controllers/`, `services/`, `middleware/`, and `sockets/` directories.
- Connect Ollama / local LLM inference in `ai-service/main.py` for offline open-source question synthesis.
- Add Playwright end-to-end browser CI checks in `.github/workflows/ci.yml`.
