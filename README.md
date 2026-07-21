# SplitNest — Expense Splitter

A modern Splitwise-style expense tracking and splitting web application built with **React 19** and **FastAPI**.

## Features

- **Authentication** — Register/Login with JWT tokens, password confirmation on signup
- **Groups** — Create expense groups, invite members by email with expiring tokens
- **Access Control** — Invite-only groups; non-members cannot see or guess any group data
- **Expenses** — Add, edit, delete expenses within groups
- **Split Methods** — Equal, exact amounts, percentages, weighted shares
- **Balances** — Real-time "who owes whom" calculation
- **Settlements** — Mark debts as settled
- **Recurring Expenses** — Weekly/monthly auto-generation
- **Export** — Detailed CSV and PDF reports with balance summaries
- **Dark Mode** — Full dark/light theme support
- **Responsive** — Works on desktop, tablet, and mobile

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite, TypeScript, TailwindCSS, React Hook Form, Zod, Axios, Framer Motion, Lucide Icons |
| Backend | FastAPI, SQLAlchemy 2.0, Pydantic, JWT (python-jose), bcrypt (passlib) |
| Database | MySQL (via PyMySQL) with Alembic migrations |

## Project Structure

```
expenseTracker/
├── frontend/          # React + Vite app
│   ├── src/
│   │   ├── components/   # UI components
│   │   ├── services/     # API client (Axios)
│   │   ├── utils/        # Balance calculation, currency formatting
│   │   └── types.ts      # TypeScript types
│   └── package.json
├── backend/           # FastAPI app
│   ├── app/
│   │   ├── api/routes/   # Route handlers (auth, groups, expenses, invites, etc.)
│   │   ├── core/         # Config, security, auth dependencies
│   │   ├── database/     # SQLAlchemy session
│   │   ├── models/       # ORM entities
│   │   ├── schemas/      # Pydantic request/response models
│   │   ├── services/     # Business logic (store)
│   │   └── main.py       # FastAPI app entry point
│   └── requirements.txt
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.12+
- Node.js 18+
- MySQL (or use SQLite for local development — default)

### Backend Setup

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file in `backend/`:

```env
APP_NAME=SplitNest API
ENVIRONMENT=development
SECRET_KEY=your-secret-key-here
ACCESS_TOKEN_EXPIRE_MINUTES=30
DATABASE_URL=sqlite+pysqlite:///./splitnest.db
FRONTEND_ORIGIN=http://127.0.0.1:5173
```

Run the backend:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API docs available at: http://127.0.0.1:8000/docs

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Opens at: http://127.0.0.1:5173

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login, get JWT |
| GET | `/api/auth/me` | Get current user profile |

### Groups (requires auth)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/groups` | Create a group |
| GET | `/api/groups` | List my groups |
| GET | `/api/groups/{id}` | Group detail (members only) |
| POST | `/api/groups/{id}/invite` | Invite by email |

### Invites (requires auth)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/invites` | My pending invites |
| POST | `/api/invites/{token}/accept` | Accept invite |
| POST | `/api/invites/{token}/decline` | Decline invite |

### Expenses (requires auth + membership)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/expenses` | Create expense |
| GET | `/api/expenses` | List my expenses |
| GET | `/api/expenses/group/{id}` | Group expenses |
| PUT | `/api/expenses/{id}` | Update expense |
| DELETE | `/api/expenses/{id}` | Delete expense |

### Balances & Settlements
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/balances` | All my balances |
| GET | `/api/balances/group/{id}` | Group balances |
| POST | `/api/settlements` | Record settlement |

## Security Model

- **Invite-only groups** — No public browsing or join-by-ID
- **404 on unauthorized** — Non-members get 404 (not 403) to prevent group enumeration
- **Token-based invites** — Single-use, 7-day expiry, email-matched
- **JWT auth** — Bearer token on all protected routes
- **CORS** — Configured for frontend origin only

## Scripts

```bash
# Frontend
npm run dev       # Development server
npm run build     # Production build
npm run preview   # Preview production build

# Backend
uvicorn app.main:app --reload   # Development server
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `SECRET_KEY` | `change-me-in-production` | JWT signing key |
| `DATABASE_URL` | `sqlite+pysqlite:///./splitnest.db` | Database connection string |
| `FRONTEND_ORIGIN` | `http://127.0.0.1:5173` | CORS allowed origin |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | Token lifetime |

## License

MIT
