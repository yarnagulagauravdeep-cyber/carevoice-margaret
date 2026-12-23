# CareVoice: Margaret

A production-clean, voice-based AI training simulator prototype for aged-care students. Students speak with **Margaret**, a fictional 82-year-old retired librarian with mild memory loss who is reluctant to take a shower, and receive structured feedback on **Communication**, **Consent**, and **Dignity**.

> **Privacy & Safety Note:** All characters and scenarios are 100% fictional. Do not enter real student or resident data. No API keys are hardcoded anywhere in this repository.

---

## Features

- **Voice-First Interaction:** Uses the browser Web Speech API (`SpeechRecognition` for speech-to-text and `speechSynthesis` for calm, slightly slower female English text-to-speech at rate `0.89`).
- **Text Fallback:** Built-in message input for browsers without speech recognition or when microphone permissions are declined.
- **Session Memory & Tone Sensitivity:** Sends full conversation history to `gemini-3.5-flash-lite` on every turn via the official `google-genai` SDK. Rushed/forceful phrasing lowers `trust_level` and makes Margaret anxious or defensive; calm, choice-offering care raises `trust_level` and softens her response.
- **Safety Breakout Guardrail:** If a student expresses genuine distress, overwhelm, panic, crying, or self-harm, the simulator immediately switches to `mode: "safety_breakout"`, pauses the roleplay, speaks in a calm facilitator voice, and directs the student to speak with a human trainer.
- **Structured Session Debrief:** Clicking **End Session** evaluates the full transcript on **Communication**, **Consent**, and **Dignity** (`0–100` score + concise summary), plus **Strengths** and **One thing to try next time**.

---

## Folder Structure

```text
carevoice-margaret/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI app, CORS, router mounting, /health
│   │   ├── config.py                # Settings & GEMINI_API_KEY loaded from .env
│   │   ├── schemas.py               # Pydantic request/response models
│   │   ├── prompts.py               # Margaret persona, safety guardrail & feedback prompts
│   │   ├── services/gemini_service.py # Official google-genai SDK client calls
│   │   └── routers/session.py       # POST /api/chat and POST /api/feedback
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── index.html                   # Google Fonts: Fraunces + Plus Jakarta Sans
│   ├── package.json
│   ├── vite.config.js               # Dev server (port 5173) + proxy to backend (port 8000)
│   └── src/
│       ├── main.jsx
│       ├── index.css                # Tailwind v4 theme tokens & glass/ring animations
│       ├── App.jsx                  # Simulator vs Feedback state & orchestration
│       ├── hooks/useVoice.js        # Web Speech API (STT) & speechSynthesis (TTS)
│       ├── services/api.js          # Fetch wrappers for /api/chat and /api/feedback
│       └── components/              # TopBar, MargaretStage, SafetyBanner, ControlsBar,
│                                    # TranscriptDrawer, FeedbackView
├── README.md
└── DESIGN_NOTE.md
```

---

## Local Setup — Windows (PowerShell)

### 1. Backend

```powershell
cd carevoice-margaret\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit backend\.env and paste your real GEMINI_API_KEY
uvicorn app.main:app --reload --port 8000
```

Verify health check in a browser or PowerShell:
```powershell
Invoke-RestMethod http://localhost:8000/health
```

### 2. Frontend (new PowerShell window)

```powershell
cd carevoice-margaret\frontend
npm install
npm run dev
```

Open `http://localhost:5173` in **Google Chrome** or **Microsoft Edge** (recommended for Web Speech API support).

---

## Local Setup — macOS / Linux

### 1. Backend

```bash
cd carevoice-margaret/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env and paste your real GEMINI_API_KEY
uvicorn app.main:app --reload --port 8000
```

Verify health check:
```bash
curl http://localhost:8000/health
```

### 2. Frontend (new terminal window)

```bash
cd carevoice-margaret/frontend
npm install
npm run dev
```

Open `http://localhost:5173` in Chrome or Edge.

---

## API Endpoints

- `GET /health` — Service status, active model name, and whether `GEMINI_API_KEY` is configured.
- `POST /api/chat` — Accepts `{ session_id, message, history, trust_level }`; returns `{ mode, reply, trust_level, tone_detected, emotional_state }`.
- `POST /api/feedback` — Accepts `{ history, final_trust_level, safety_triggered }`; returns `{ communication, consent, dignity, strength, next_step }`.

---

## Environment Variables (`backend/.env`)

```env
GEMINI_API_KEY=your_key_here
```

Do not commit `backend/.env` to version control.
