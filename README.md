# Timret — ጥምርት

> **AI-Powered Ethiopian Matchmaking Platform**

Timret (ጥምርት — meaning *hope* in Tigrinya) is a serious, culturally-aware matchmaking platform built specifically for Ethiopians and the Tigrayan community. It is not a swipe app — it is a structured platform for people seeking meaningful relationships and marriage, deeply respecting Ethiopian culture, family values, and religious traditions.

---

## Screenshots

| Landing Page | Profile Wizard | Match Feed |
|---|---|---|
| ![Landing](docs/landing.png) | ![Profile](docs/profile.png) | ![Matches](docs/matches.png) |

---

## Features

### Core
- **Deep 8-Step Profile Wizard** — name, appearance, faith, family, education, lifestyle, values, partner requirements
- **AI Matching Engine** — 100-point compatibility scoring across 8 dimensions using OpenAI embeddings + ChromaDB vector search
- **Real-time Chat** — WebSocket messaging with typing indicators, read receipts, voice notes
- **Virtual Gifts** — roses, coffee, rings and more
- **Family Portal** — family members can browse and suggest matches with the member's permission

### Auth & Security
- Register and login with **phone or email**
- **JWT access + refresh tokens** stored in localStorage (survives page refresh)
- No OTP required in development — instant account activation
- bcrypt password hashing
- Rate limiting on all sensitive endpoints

### Profile
- 8-step guided profile wizard
- Photo upload (local disk in dev, AWS S3 in production)
- Privacy controls — photos blurred until mutual match
- Completion percentage tracking

### Matching
- AI semantic matching using OpenAI embeddings
- Hard filter system (deal-breakers)
- Compatibility score with explanation
- Interest system — send / accept / decline
- Structured relationship stages: Matched → Chatting → Video Call → Meeting → Dating → Decision

### Admin Dashboard
- User management (approve, suspend, ban)
- Profile verification review (ID documents)
- Reports and moderation
- Platform analytics

### Public Pages
- Landing page with features, social proof, CTAs
- Success stories
- About, Contact, Privacy Policy, Terms of Service

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 14, TypeScript, Tailwind CSS, Framer Motion |
| **Backend** | FastAPI (Python), SQLAlchemy, SQLite (dev) / PostgreSQL (prod) |
| **AI Matching** | OpenAI Embeddings, ChromaDB, Custom scoring algorithm |
| **Real-time** | WebSockets (native) |
| **Auth** | JWT (access + refresh), bcrypt |
| **Storage** | Local disk (dev), AWS S3 (prod) |
| **Queue** | Celery + Redis (nightly match computation) |
| **Deployment** | Docker, Nginx |

---

## Project Structure

```
timret/
├── backend/                  FastAPI application
│   ├── app/
│   │   ├── api/routes/       Auth, profiles, matches, messages, admin
│   │   ├── core/             Config, database, security, redis, logging
│   │   ├── matching/         AI engine, scorer, embeddings, explainer
│   │   ├── models/           SQLAlchemy models
│   │   ├── schemas/          Pydantic request/response schemas
│   │   ├── services/         Business logic (matching, messaging, storage)
│   │   ├── tasks/            Celery background jobs
│   │   └── websockets/       WebSocket connection manager
│   ├── seed.py               Database seeder
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/                 Next.js application
│   ├── src/
│   │   ├── app/              Pages (App Router)
│   │   ├── components/       UI components, forms, layout
│   │   ├── hooks/            React hooks (auth, matches, WebSocket)
│   │   ├── lib/              API client, utilities
│   │   ├── store/            Zustand state management
│   │   └── types/            TypeScript types
│   └── Dockerfile
├── docker/nginx/nginx.conf   Nginx reverse proxy config
├── docker-compose.yml        Full stack orchestration
└── README.md
```

---

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 20+
- Git

### Option A — Run with Docker (Recommended)

```bash
git clone https://github.com/Gere-M/timret.git
cd timret

# Copy environment file
cp backend/.env.example backend/.env

# Start everything
docker compose up --build
```

Open:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/api/docs

---

### Option B — Run Locally

**Backend:**
```bash
cd backend

# Create virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1        # Windows
# source venv/bin/activate         # Mac/Linux

# Install dependencies
pip install -r requirements.txt
pip install aiosqlite fakeredis

# Configure environment
cp .env.example .env

# Start backend
$env:PYTHONPATH = "."
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**Seed test users:**
```bash
$env:PYTHONPATH = "."
python seed.py
```

**Frontend:**
```bash
cd frontend

# Install dependencies
npm install --legacy-peer-deps

# Configure environment
echo "NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1" > .env.local
echo "NEXT_PUBLIC_WS_URL=ws://localhost:8000" >> .env.local

# Start frontend
npm run dev
```

---

## Test Accounts

After running `python seed.py`:

| Phone | Password | Role |
|---|---|---|
| +251911111111 | Admin1234 | Admin |
| +251922222222 | Test1234 | User (Female) |
| +251933333333 | Test1234 | User (Male) |

---

## API Documentation

Full interactive API documentation available at:
```
http://localhost:8000/api/docs
```

Key endpoints:

```
POST   /api/v1/auth/register          Register (phone or email)
POST   /api/v1/auth/login             Login
PUT    /api/v1/profiles/me/step/{n}   Save profile step 1-8
POST   /api/v1/profiles/me/photos     Upload profile photo
GET    /api/v1/matches/               Get AI match recommendations
POST   /api/v1/matches/interests      Send interest
GET    /api/v1/messages/conversations List conversations
GET    /api/v1/admin/dashboard        Admin statistics
```

---

## Environment Variables

```env
# Application
APP_NAME=Timret Matchmaking Platform
DEBUG=true
ENVIRONMENT=development
SECRET_KEY=your-secret-key

# Database (SQLite for dev, PostgreSQL for prod)
DATABASE_URL=sqlite+aiosqlite:///./timret_dev.db

# Redis (fakeredis for dev, real Redis for prod)
REDIS_URL=fakeredis://

# JWT
JWT_SECRET_KEY=your-jwt-secret
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=60

# AI (optional — uses template fallback without key)
OPENAI_API_KEY=

# File Storage (optional — uses local disk without key)
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=

# SMS (optional — OTP logged to console without key)
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
```

---

## Roadmap

- [ ] Tigrinya and Amharic full translation
- [ ] Telebirr payment integration
- [ ] Video calling (WebRTC)
- [ ] Mobile app (React Native)
- [ ] AI match explanation in Tigrinya
- [ ] Diaspora premium tier
- [ ] Wedding vendor marketplace
- [ ] SMS OTP via Ethio Telecom

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "feat: add your feature"`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

## Contact

Built with ❤️ for Ethiopia and the Tigrayan community.

- GitHub: [https://github.com/Gere-M](https://github.com/Gere-M)
- Email: support@timret.com

---

*Timret — ጥምርት — Find your life partner with confidence.*
