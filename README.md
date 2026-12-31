# WBM Web - WhatsApp Bulk Messenger (Web Version)

Full-stack web application for sending personalized WhatsApp messages in bulk via WhatsApp Web.

## Tech Stack

- **Backend**: FastAPI, SQLAlchemy 2.0, PostgreSQL (SQLite for local dev), Playwright
- **Auth**: JWT + bcrypt
- **Frontend**: React + Vite + Tailwind CSS
- **Real-time**: WebSockets for QR codes and live campaign progress

---

## Quick Start (Local Development)

### Option 1: Docker Compose (Recommended - Full Stack)

```bash
# 1. Copy env file and edit JWT_SECRET_KEY
cp .env.example .env
# Edit .env and set a strong JWT_SECRET_KEY (32+ chars)

# 2. Start all services (Postgres + Backend + Frontend)
docker-compose up -d --build

# 3. Frontend at http://localhost:5173
#    Backend API at http://localhost:8000
#    API docs at http://localhost:8000/docs

# 4. Stop services
docker-compose down

# 5. Stop + remove volumes (reset DB)
docker-compose down -v
```

### Option 2: Local Python (No Docker - SQLite)

```bash
# Backend
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp ../.env.example .env
uvicorn app.main:app --reload --port 8000

# Frontend (separate terminal)
cd frontend
npm install
npm run dev

# Backend API at http://localhost:8000
# Frontend at http://localhost:5173 (proxies /api & /ws to backend)
```

### Option 3: Local Python + Local Postgres

```bash
# 1. Start Postgres
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=wbm postgres:16

# 2. Update .env with Postgres URL:
# DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/wbm

# 3. Run backend as in Option 2
```

---

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login (OAuth2 password flow) |
| GET | /api/auth/me | Get current user profile |

### Contacts

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/contacts/upload | Upload CSV/XLSX (5 MB max) |
| GET | /api/contacts | List contacts (paginated, search) |
| DELETE | /api/contacts/{id} | Delete contact |

### Campaigns

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/campaigns | Create DRAFT campaign |
| GET | /api/campaigns | List campaigns |
| GET | /api/campaigns/{id} | Get campaign details |
| POST | /api/campaigns/{id}/start | Start campaign |
| POST | /api/campaigns/{id}/pause | Pause campaign |
| POST | /api/campaigns/{id}/resume | Resume campaign |
| POST | /api/campaigns/{id}/stop | Stop campaign |
| POST | /api/campaigns/{id}/retry-failed | Retry failed messages |
| GET | /api/campaigns/{id}/logs | Get logs (paginated, filter) |
| GET | /api/campaigns/{id}/export | Export logs CSV |

### WebSockets

| Endpoint | Description |
|----------|-------------|
| WS /ws/whatsapp/qr?token= | Stream QR frames + connection status |
| WS /ws/campaign/{id}?token= | Live progress (sent/failed/pending/current) |

---

## Example Usage

### Register
```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "securepass123", "full_name": "John Doe"}'
```

### Login
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=user@example.com&password=securepass123"
```

### Get Profile (with token)
```bash
curl -X GET http://localhost:8000/api/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Upload Contacts
```bash
curl -X POST http://localhost:8000/api/contacts/upload \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -F "file=@sample_contacts.csv"
```

### Create Campaign
```bash
curl -X POST http://localhost:8000/api/campaigns \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Campaign","message_template":"Hello {name}!"}'
```

---

## Project Structure

```
wbm-web/
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI app, CORS, lifespan
│   │   ├── config.py         # Settings, env vars, WA selectors
│   │   ├── database.py       # Async engine, models, session
│   │   ├── auth.py           # Password hashing, JWT
│   │   ├── contacts.py       # CSV/XLSX parser, phone normalization
│   │   ├── wa_worker.py      # Playwright sync worker, WS streaming
│   │   └── routes/
│   │       ├── auth.py
│   │       ├── contacts.py
│   │       ├── campaigns.py
│   │       └── ws.py
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── pages/            # Login, Dashboard, Contacts, Campaigns, Logs
│   │   ├── components/       # Layout
│   │   ├── context/          # AuthContext
│   │   ├── lib/              # api.js (fetch + WS helpers)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js        # Proxy /api & /ws to backend
│   ├── tailwind.config.js    # WhatsApp color palette
│   ├── nginx.conf            # SPA + API/WS proxy
│   └── Dockerfile
├── .env.example
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## Database Models

- **User**: email, hashed_password, full_name, is_active, is_superuser
- **Contact**: name, phone, extra_data (JSON), owner_id
- **Campaign**: name, message_template, status, counts, owner_id
- **CampaignLog**: campaign_id, contact_id, status, phone, name, error_message
- **WhatsAppSession**: session_path, is_connected, last_qr_code, owner_id

---

## Environment Variables

See `.env.example` for all options. Key ones:

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite+aiosqlite:///./wbm.db` | Database connection |
| `JWT_SECRET_KEY` | **required** | JWT signing secret (32+ chars) |
| `MAX_CONCURRENT_SESSIONS` | `3` | Max Playwright contexts |
| `WA_SESSION_BASE_DIR` | `./wa_sessions` | WhatsApp session storage |
| `WA_QR_TIMEOUT_SECONDS` | `120` | QR scan timeout |
| `WA_INTER_MESSAGE_DELAY_MIN` | `8.0` | Min delay between messages |
| `WA_INTER_MESSAGE_DELAY_MAX` | `14.0` | Max delay between messages |

---

## Default URLs (Docker Compose)

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| API Docs | http://localhost:8000/docs |
| Postgres | localhost:5432 (user: postgres, pass: postgres, db: wbm) |

---

## License

MIT