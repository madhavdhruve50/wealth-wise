# WealthWise

Personal finance, live portfolio tracking, and estate-planning app with an AI advisor powered by Claude.

![WealthWise Dashboard](docs/screenshots/dashboard.png)

Track your net worth across brokers in real time, manage your family tree and will allocations, and configure an **Afterlife** check-in so your family receives your estate packet if you ever go silent.

## Features

| Feature            | What it does                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| **Dashboard**      | Net worth, asset breakdown, financial tips                                                     |
| **Portfolio**      | CRUD for manually-tracked assets (bank, real estate, gold, crypto, etc.)                       |
| **Live Portfolio** | Real-time prices for Indian stocks (NSE), Indian direct MFs, US/UK ETFs. INR + USD totals.     |
| **Family**         | Manage family members and relationships                                                        |
| **Will & Estate**  | Percentage-based estate allocation + simulation                                                |
| **Afterlife**      | "Dead-man's switch" — if you miss check-ins, family gets an auto-generated estate packet       |
| **AI Advisor**     | Streaming chat with Claude, grounded in Indian tax & financial regulations                     |

See [`docs/`](docs/) for a user walkthrough and feature-by-feature screenshots.

## Stack

- **Backend**: Python 3.12 · FastAPI · SQLAlchemy (SQLite) · Anthropic Python SDK
- **Frontend**: React 18 · Vite · TypeScript · TailwindCSS · shadcn/ui · React Router
- **AI**: `claude-opus-4-7` with adaptive thinking, prompt-cached system prompt, SSE streaming
- **Live prices**: `yfinance` (NSE/US/LSE equities, forex) + `api.mfapi.in` (Indian direct MF NAV)

## Directory Layout

```
wealth-wise/
├── backend/
│   ├── main.py              # FastAPI entrypoint (load_dotenv + CORS + routers)
│   ├── database.py          # SQLite + SQLAlchemy setup
│   ├── models.py            # ORM models + Pydantic schemas
│   ├── requirements.txt
│   ├── seed_sample_data.py  # One-shot script to populate a sample profile
│   ├── routers/
│   │   ├── portfolio.py       # Manual assets CRUD
│   │   ├── live_portfolio.py  # Live-priced holdings across brokers
│   │   ├── family.py          # Family members CRUD
│   │   ├── will.py            # Will entries + estate simulation
│   │   ├── afterlife.py       # Check-in flow, packet generation, notification log
│   │   └── advisor.py         # Streaming Claude advisor
│   └── services/
│       ├── claude_service.py  # Anthropic client, system prompt, streaming
│       └── price_service.py   # yfinance + mfapi.in with 15-min cache
└── frontend/
    └── src/
        ├── pages/            # Dashboard, Portfolio, LivePortfolio, Family, Will, Afterlife, Advisor
        ├── components/
        │   ├── Layout.tsx    # Sidebar + outlet
        │   ├── Sidebar.tsx
        │   └── ui/           # shadcn/ui primitives
        └── lib/
            ├── api.ts        # Typed fetch wrappers for every backend endpoint
            └── utils.ts      # formatCurrency, cn()
```

## Prerequisites

- Python **3.12** (via `pyenv` or similar; `uv` is recommended as the package manager)
- Node.js **18+** and npm
- An **Anthropic API key** — [get one here](https://console.anthropic.com/)

## Setup

### 1. Clone

```bash
git clone https://github.com/madhavdhruve50/wealth-wise.git
cd wealth-wise
```

### 2. Backend

```bash
cd backend

# Create virtualenv + install deps (uv recommended)
uv venv
uv pip install -r requirements.txt

# Or with plain pip:
# python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt

# Configure your API key
cp .env.example .env
# Edit .env and set ANTHROPIC_API_KEY=sk-ant-...

# (Optional) Seed sample profile so the dashboard isn't empty
.venv/bin/python seed_sample_data.py

# Run (hot-reload on :8000)
.venv/bin/uvicorn main:app --reload --port 8000
```

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

## Configuration

| Variable            | Required | Purpose                                                   |
| ------------------- | -------- | --------------------------------------------------------- |
| `ANTHROPIC_API_KEY` | yes      | Claude API key, used by the AI Advisor                    |

CORS is permissive to `http://localhost:5173` only. Change `allow_origins` in `backend/main.py` if you deploy the frontend elsewhere.

The SQLite database lives at `backend/data/app.db` (auto-created on first run; gitignored).

## Architecture Notes

### Load order matters

`load_dotenv()` is the **first** import in `backend/main.py`, before any router or service is loaded. The Anthropic client is instantiated at module import time inside `services/claude_service.py`, so the env var must already be in `os.environ` when that import happens.

### Live prices + cache

`services/price_service.py` has a simple in-memory TTL cache:

| Data type       | Source      | Cache TTL |
| --------------- | ----------- | --------- |
| Equity / ETF    | `yfinance`  | 15 min    |
| Forex (USDINR)  | `yfinance`  | 5 min     |
| MF scheme search| mfapi.in    | 24 h      |
| MF NAV          | mfapi.in    | 1 h       |

The cache is in-process. Restarting uvicorn clears it; you can also hit `POST /api/live-portfolio/refresh`.

### Claude integration

`services/claude_service.py` uses `client.messages.stream()` with:

- `model="claude-opus-4-7"`
- `thinking={"type": "adaptive"}` — Claude decides how much to think per turn
- `system=[{"type": "text", "text": SYSTEM_PROMPT, "cache_control": {"type": "ephemeral"}}]` — prompt caching keeps repeat conversations cheap
- Response streamed back to the browser via FastAPI `StreamingResponse` (SSE)

The system prompt (~1500 tokens) is tuned for Indian financial regulations (80C, LTCG, HUF, nominees, etc.). Edit it in `services/claude_service.py`.

### Afterlife

All in `backend/routers/afterlife.py`:

- `AfterlifeSettings` is a singleton (row id=1) holding mode, interval, last check-in, triggered state, legal advisor, and last-letter.
- `GET /api/afterlife/status` lazily evaluates the state on every call. In `auto` mode, if `days_remaining < 0`, the request itself triggers the packet generator and persists letters to `NotificationLog`. This avoids pulling in a background scheduler.
- `POST /api/afterlife/simulate-absence?days=N` backdates `last_checkin_at` — the easiest way to test warning / overdue / triggered states.
- Email delivery is **not** wired. Letters are rendered and persisted to the notification log with `status=simulated_sent`; click any row to preview the full letter a recipient would receive.

### Live portfolio holdings

Holdings are seeded once (on first GET of `/api/live-portfolio`) from the `SEED_HOLDINGS` list in `routers/live_portfolio.py`. To customize, either edit that list or update holdings via the frontend pencil-edit UI (which `PATCH`es `quantity` and `mf_scheme_code`).

## API

All endpoints are prefixed with `/api`.

| Method | Path                                   | What it does                            |
| ------ | -------------------------------------- | --------------------------------------- |
| GET    | `/portfolio/assets`                    | List manual assets                      |
| POST   | `/portfolio/assets`                    | Create asset                            |
| PUT    | `/portfolio/assets/{id}`               | Update asset                            |
| DELETE | `/portfolio/assets/{id}`               | Delete asset                            |
| GET    | `/portfolio/summary`                   | Net worth + by-type breakdown           |
| GET    | `/live-portfolio`                      | All holdings enriched with live prices  |
| PATCH  | `/live-portfolio/holdings/{id}`        | Update qty / MF scheme code             |
| POST   | `/live-portfolio/refresh`              | Clear price cache                       |
| GET/POST/DELETE | `/family`                     | Family members CRUD                     |
| GET/POST/DELETE | `/will`                       | Will entries CRUD                       |
| GET    | `/will/simulate`                       | Estate distribution simulation          |
| GET    | `/afterlife/status`                    | Current state (auto-triggers if due)    |
| PATCH  | `/afterlife/settings`                  | Update any settings field               |
| POST   | `/afterlife/checkin`                   | Reset the timer ("I'm Alive")           |
| POST   | `/afterlife/trigger`                   | Manually trigger packet generation      |
| POST   | `/afterlife/reset`                     | Clear triggered state + reset timer     |
| POST   | `/afterlife/simulate-absence?days=N`   | Backdate last check-in                  |
| GET    | `/afterlife/preview`                   | Preview packet letters                  |
| GET/POST/DELETE | `/afterlife/documents`         | Legal documents CRUD                    |
| GET/DELETE | `/afterlife/notifications`         | Notification log                        |
| POST   | `/advisor/chat`                        | SSE-streaming chat with Claude          |
| GET    | `/advisor/history`                     | Chat history                            |

Full OpenAPI docs are generated at <http://localhost:8000/docs> when the backend is running.

## Known limitations

- No authentication. Single-user, run-it-on-your-laptop demo.
- Email / SMS delivery for Afterlife is stubbed (notifications are logged, not sent).
- Price cache is in-process; horizontal scaling would need Redis.
- No tests yet.

## License

MIT
