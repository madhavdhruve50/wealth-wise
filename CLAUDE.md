# WealthWise — Personal Finance & Estate Planning App

## Project Overview
Full-stack personal finance, wealth management, and estate planning application with an AI advisor powered by Claude.

## Stack
- **Backend**: FastAPI + SQLAlchemy (SQLite) + Anthropic Python SDK
- **Frontend**: React 18 + Vite + TypeScript + TailwindCSS + shadcn/ui
- **AI**: claude-opus-4-7 with adaptive thinking, prompt caching on system prompt, streaming

## Directory Structure
```
claude-demo/
├── backend/          # FastAPI backend
│   ├── main.py       # App entrypoint with CORS
│   ├── database.py   # SQLite + SQLAlchemy setup
│   ├── models.py     # ORM models + Pydantic schemas
│   ├── routers/      # portfolio, family, will, advisor
│   └── services/     # claude_service.py for streaming AI
└── frontend/         # React frontend
    └── src/
        ├── pages/    # Dashboard, Portfolio, Family, Will, Advisor
        ├── components/ui/  # shadcn/ui components
        └── lib/      # api.ts, utils.ts
```

## Running the App

### Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Edit .env and add ANTHROPIC_API_KEY
uvicorn main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Backend runs on port 8000, frontend on port 5173.

## Key Features
- **Dashboard**: Net worth overview, asset breakdown, financial tips
- **Portfolio**: CRUD for assets (bank, stocks, mutual funds, real estate, gold, crypto)
- **Family**: Manage family members with relationship types
- **Will & Estate**: Configure percentage allocations, run estate simulation
- **AI Advisor**: Streaming chat with WealthWise AI using Claude claude-opus-4-7

## Claude Integration Details
- Model: `claude-opus-4-7`
- Thinking: `{"type": "adaptive"}` for intelligent responses
- System prompt: Cached with `cache_control: {"type": "ephemeral"}` for efficiency
- Streaming: SSE via FastAPI `StreamingResponse`
- Context: Indian financial regulations, tax laws (80C, LTCG, etc.)

## Currency
All amounts are displayed in Indian Rupees (INR) using `en-IN` locale formatting.
