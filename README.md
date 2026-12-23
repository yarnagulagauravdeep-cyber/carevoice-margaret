# CareVoice: Margaret

A voice-based AI training simulator prototype for aged-care students. Students speak with **Margaret**, a fictional 82-year-old retired librarian with mild memory loss who is reluctant to take a shower, and receive structured feedback on **Communication**, **Consent**, and **Dignity**.

> **Privacy & Safety Note:** All characters and scenarios are 100% fictional. Do not enter real student or resident data. No API keys are hardcoded or committed anywhere in this repository.

---

## Features

- **Voice-First Interaction:** Uses the browser Web Speech API (`SpeechRecognition` with `interimResults = true`, `continuous = true`, and a ~1.1s silence auto-send timer; `speechSynthesis` selecting the best available calm female English voice at rate `0.89`, `0.93` for the facilitator).
- **Text Fallback:** Built-in message input for browsers without speech recognition or when microphone permissions are declined.
- **Session Memory & Tone Sensitivity:** Sends recent conversation history (capped at the last 12 turns via `MAX_HISTORY_TURNS = 12` to keep latency flat) to the active LLM. Rushed or forceful phrasing lowers `trust_level` and makes Margaret anxious or defensive; calm, choice-offering care raises `trust_level` and softens her response.
- **Safety Breakout Guardrail:** If a student expresses genuine distress, overwhelm, panic, crying, or self-harm, the simulator immediately switches to `mode: "safety_breakout"`, pauses the roleplay and microphone, switches to the **Facilitator** voice, and directs the student to speak with a human trainer.
- **Structured Session Debrief:** Clicking **End Session** evaluates the full transcript on **Communication**, **Consent**, and **Dignity** (`0–100` score + concise summary), plus **Strengths** and **One thing to try next time**.
- **Async Low-Latency Backend:** FastAPI `async def` endpoints using module-level singleton clients initialized on startup (`AsyncGroq` for Groq, `genai.Client` with `client.aio` and `thinking_budget=0` for Gemini).

---

## Supported LLM Providers

Set **one** of the following in `backend/.env`:

- **Gemini (default spec):** `GEMINI_API_KEY` (or `GOOGLE_API_KEY`) → uses `gemini-3.5-flash-lite` via the official `google-genai` SDK.
- **Groq (optional fast fallback):** `GROQ_API_KEY` → automatically selected when present, using `openai/gpt-oss-120b` with JSON mode and `reasoning_effort="low"`.

Override manually if both keys are present with `LLM_PROVIDER=gemini` or `LLM_PROVIDER=groq`.

---

## Folder Structure

```text
carevoice-margaret/
├── backend/
│   ├── app/
│   │   ├── main.py                    # FastAPI app, lifespan client init, CORS, /health
│   │   ├── config.py                  # Settings & API keys loaded from backend/.env
│   │   ├── schemas.py                 # Pydantic request/response models
│   │   ├── prompts.py                 # Concise Margaret, safety guardrail & feedback prompts
│   │   ├── services/gemini_service.py # Async singleton Groq/Gemini client calls
│   │   └── routers/session.py         # Async POST /api/chat and POST /api/feedback
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── index.html                     # Google Fonts: Fraunces + Plus Jakarta Sans
│   ├── package.json
│   ├── vite.config.js                 # Dev server (port 5173) + proxy to backend (port 8001)
│   └── src/
│       ├── main.jsx
│       ├── index.css                  # Tailwind v4 theme tokens & glass/ring animations
│       ├── App.jsx                    # Simulator vs Feedback state & orchestration
│       ├── hooks/useVoice.js          # Web Speech API (STT + silence timer) & TTS
│       ├── services/api.js            # Fetch wrappers for /api/chat and /api/feedback
│       └── components/
│           ├── TopBar.jsx             # Title, Trust meter, End Session
│           ├── MargaretStage.jsx      # Avatar ring, emotional state, live subtitle
│           ├── SafetyBanner.jsx       # Shown only when mode === "safety_breakout"
│           ├── ControlsBar.jsx        # Speak/Stop toggle, text fallback, transcript toggle
│           ├── TranscriptDrawer.jsx   # Slide-over conversation history panel
│           └── FeedbackView.jsx       # Communication, Consent, Dignity cards + Next Step
├── README.md
├── DESIGN_NOTE.md
└── .gitignore
```

---

## Local Setup — Windows (PowerShell)

### 1. Backend

```powershell
cd carevoice-margaret\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Edit backend\.env and paste your GEMINI_API_KEY (or GROQ_API_KEY)
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```

> Using `python.exe -m uvicorn` avoids Windows Application Control policies that can block the `uvicorn.exe` shim script.

Verify health check:
```powershell
Invoke-RestMethod http://127.0.0.1:8001/health
```

### 2. Frontend (new PowerShell window)

```powershell
cd carevoice-margaret\frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in **Google Chrome** or **Microsoft Edge** (recommended for Web Speech API support). Vite proxies `/api` and `/health` to `http://127.0.0.1:8001`.

---

## Local Setup — macOS / Linux

### 1. Backend

```bash
cd carevoice-margaret/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env and paste your GEMINI_API_KEY (or GROQ_API_KEY)
python -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```

Verify health check:
```bash
curl http://127.0.0.1:8001/health
```

### 2. Frontend (new terminal window)

```bash
cd carevoice-margaret/frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in Chrome or Edge.

---

## API Endpoints

- `GET /health` — Service status, active model name, and whether the active API key is configured.
- `POST /api/chat` — Accepts `{ session_id, message, history, trust_level }`; returns `{ mode, reply, trust_level, tone_detected, emotional_state }`.
- `POST /api/feedback` — Accepts `{ history, final_trust_level, safety_triggered }`; returns `{ communication, consent, dignity, strength, next_step }`.

---

## Environment Variables (`backend/.env`)

```env
# Primary provider (used when GROQ_API_KEY is not set or LLM_PROVIDER=gemini)
GEMINI_API_KEY=your_key_here

# Optional alternative provider (auto-selected when set)
# GROQ_API_KEY=your_groq_key_here
# LLM_PROVIDER=groq
# GROQ_MODEL=openai/gpt-oss-120b
```

Do not commit `backend/.env` to version control (ignored by `.gitignore`).
