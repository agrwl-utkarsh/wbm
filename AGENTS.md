# wbm-web Rules

## Token Optimization
- Write minimal, clean code only: no boilerplate comments, no over-abstraction, no unused imports.
- Never re-read unchanged files or `whatsapp_automation.py` if selectors/logic are already in `backend/app/`.
- Execute strictly the requested phase/task—no unrequested tests, docs, or extra files.
- Keep responses terse. No long explanations.

## Architecture & Constraints
- Backend: FastAPI, SQLAlchemy 2.0 (PostgreSQL with SQLite fallback via `DATABASE_URL`), JWT + bcrypt.
- Automation: Sync Playwright in `run_in_threadpool`; per-user dirs `wa_sessions/{user_id}/`; cap via `MAX_CONCURRENT_SESSIONS=3`.
- Contacts: `csv` + `openpyxl` only (NO `pandas`, NO `numpy`); 5 MB multipart upload cap.
- Frontend: React + Vite + Tailwind (WhatsApp palette), React Context + hooks only (no Zustand/TanStack Query).
- Scheduling: Immediate start only in v1 (keep schema open for `scheduled_at`).
- Deploy target: Docker Compose locally; Vercel (frontend) + Render/VPS (backend) later.

## Verification Rule
- Before finishing any frontend edit, run `npm run build` inside `frontend/` (and fix any missing imports, undefined variables, or build errors it reports) before summarizing your changes.
- Never modify `frontend/src/lib/api.js` or backend files unless explicitly requested.
- Do not add pricing plans, fabricated metrics, percentages, or unapproved sections.

## End-of-Phase Report (Mandatory)
After completing any phase or task, output a concise plain-text report:
- Files created/modified (1 line each: path — key exports/models/routes)
- Deviations, missing deps, or TODOs
- Exact command to verify