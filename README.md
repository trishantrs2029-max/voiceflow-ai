# VoiceFlow AI — Real-Time Multilingual Speech-to-Text Web Application

VoiceFlow AI is a full-stack real-time speech-to-text web application built with **React (Vite + TypeScript + Tailwind CSS)**, **FastAPI (WebSockets + REST)**, **PostgreSQL (SQLAlchemy + Alembic)**, and self-hosted **faster-whisper**. It supports **English**, **Hindi**, and **Hindi-English code-switching (Hinglish)** with automatic PostgreSQL persistence and a searchable transcription history dashboard.

---

## Architecture & Streaming Design

### How Real-Time Transcription Works (Chunk-Based Streaming)
Whisper is an encoder-decoder model rather than a native token-by-token streaming architecture (such as RNN-T or Conformer). To provide responsive live updates without simulating or hardcoding results:
1. **Browser Audio Capture**: The frontend uses the Web Audio API (`AudioContext` + `ScriptProcessorNode`) to capture microphone audio, downsample it to **16kHz mono 16-bit PCM**, and stream binary frames over a WebSocket (`/ws/transcribe`).
2. **Incremental Partial Updates**: The FastAPI backend buffers incoming PCM chunks and runs `faster-whisper` (`beam_size=1`) every **~2 seconds** over a sliding 30-second window, emitting `{"type": "partial", ...}` messages to the UI.
3. **Final High-Accuracy Pass**: When the user clicks **Stop & Save**, the backend runs a final `faster-whisper` pass (`beam_size=5`) over the full session audio and emits `{"type": "final", ...}`. The frontend then automatically saves the transcription to PostgreSQL via `POST /api/transcriptions` (with duplicate-save protection).
4. **Hinglish Support**: Selecting **Hinglish (Hindi + English)** lets Whisper auto-detect language per segment while priming it with a bilingual Hindi-English `initial_prompt`.

---

## Project Structure

```text
.
├── backend/
│   ├── alembic/                # Database migrations
│   ├── app/
│   │   ├── main.py             # FastAPI app, CORS, health check
│   │   ├── config.py           # Environment settings
│   │   ├── database.py         # SQLAlchemy engine & session
│   │   ├── models.py           # Transcription ORM model
│   │   ├── schemas.py          # Pydantic request/response schemas
│   │   ├── routers/
│   │   │   ├── transcriptions.py  # REST CRUD endpoints
│   │   │   └── ws_transcribe.py   # WebSocket audio streaming
│   │   └── services/
│   │       └── speech_service.py  # Self-hosted faster-whisper service
│   ├── tests/                  # Pytest API test suite
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/         # Navigation, RecordingControls, HistoryTable, Modals, Toast
│   │   ├── pages/              # LandingPage, TranscribePage, HistoryPage
│   │   ├── services/api.ts     # Typed REST & WebSocket client
│   │   └── types/              # TypeScript interfaces
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Setup & Running Locally

### Option 1: Docker Compose (Recommended)

1. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL, FastAPI backend, and React frontend:
   ```bash
   docker compose up --build
   ```
3. Open the application:
   - **Frontend**: http://localhost:3000
   - **Backend API Docs (Swagger)**: http://localhost:8000/docs

### Option 2: Manual Local Development

#### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL 16 (running locally on port `5432`)

#### 1. Configure Environment
```bash
cp .env.example .env
```
Ensure `DATABASE_URL` in `.env` points to your PostgreSQL database.

#### 2. Backend Setup
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

> **Note on First Run**: On the first transcription request, `faster-whisper` will automatically download the configured model (default: `small`) from Hugging Face into the local cache.

#### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 in your browser.

---

## Running Tests

### Backend Unit & API Tests
```bash
cd backend
pytest -v
```

### Frontend Typecheck & Production Build
```bash
cd frontend
npm run build
```

---

## API Documentation

Interactive OpenAPI/Swagger documentation is available at `http://localhost:8000/docs`.

### REST Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health & database connectivity check |
| `GET` | `/api/transcriptions` | List transcriptions with `search`, `language`, `sort` (`newest`/`oldest`), `page`, `page_size` |
| `GET` | `/api/transcriptions/{id}` | Fetch a single transcription by ID |
| `POST` | `/api/transcriptions` | Create a new transcription |
| `PUT` | `/api/transcriptions/{id}` | Update title, text, language, or duration |
| `DELETE` | `/api/transcriptions/{id}` | Delete a transcription |

### WebSocket Endpoint
- **`WS /ws/transcribe`**:
  - **Client -> Server (Text JSON)**: `{"type": "config", "language": "auto" | "hi-en" | "en" | "hi"}`, `{"type": "stop"}`, `{"type": "reset"}`
  - **Client -> Server (Binary)**: 16kHz mono PCM16 little-endian audio frames
  - **Server -> Client (Text JSON)**: `ready`, `partial`, `final`, `error`

---

## Deployment Guide

1. **Managed PostgreSQL**: Provision a PostgreSQL 16 instance (e.g., RDS, Supabase, Neon, or Railway) and set `DATABASE_URL` in your production environment.
2. **Backend Hosting**: Deploy the `backend/` container to a GPU or multi-core CPU host (e.g., AWS ECS, Render, Fly.io, or a VPS). For GPU acceleration, set `WHISPER_DEVICE=cuda` and `WHISPER_COMPUTE_TYPE=float16`.
3. **Database Migrations**: Run `alembic upgrade head` during deployment startup.
4. **Frontend Hosting**: Build `frontend/` with `VITE_API_URL` and `VITE_WS_URL` pointing to your HTTPS/WSS backend domain (e.g., `https://api.example.com` and `wss://api.example.com`) and serve `dist/` via Nginx, Vercel, or Netlify.
   - **Important**: Browsers require **HTTPS** (or `localhost`) for `navigator.mediaDevices.getUserMedia` microphone access.
