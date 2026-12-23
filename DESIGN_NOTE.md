# Design Note — CareVoice: Margaret

**Purpose:** Prototype aged-care student training simulator demonstrating empathetic, consent-driven communication with a fictional resident experiencing mild memory loss.

---

## 1. Design Choices

- **Voice-First, Zero-Install Architecture:** Pairing the browser's built-in Web Speech API (`SpeechRecognition` + `speechSynthesis`) with a lightweight FastAPI proxy keeps setup simple for students and removes paid audio streaming infrastructure. A calm, slower speech rate (`0.89`) and curated English female voice ranking make Margaret feel grounded and human, while a built-in text fallback ensures accessibility if microphone access fails or is unsupported.
- **Clinical-Warm Visual Craft:** Rather than bright marketing layouts or generic neon gradients, the UI opens directly into a low-distraction dark slate workspace (`#0f1115`) with glass panels, warm amber/cream accents, and `Fraunces` serif typography for Margaret's voice. Muted rose accents appear **only** when the safety guardrail triggers, giving immediate visual clarity that the roleplay has paused.
- **Stateless Full-History Backend + Strict JSON Schemas:** Passing the full conversation history on every turn (`POST /api/chat`) preserves conversational memory across turns without introducing a database in the prototype. Structured JSON output (`response_mime_type="application/json"` with Pydantic `response_schema`) guarantees deterministic frontend handling of `mode`, `trust_level`, `tone_detected`, and `emotional_state`.
- **Two-Layer Safety Posture:** The system prompt evaluates student distress *before* generating any in-character reply, distinguishing comforting language directed at Margaret from genuine distress expressed by the student. When triggered, Margaret stops immediately, a calm facilitator voice takes over, microphone capture halts, and the student is directed to a human trainer.

---

## 2. Limitations

- **Browser Voice Variability:** Web Speech API support and TTS voice quality vary across browsers and operating systems (best in Chrome/Edge; limited `SpeechRecognition` in Firefox/some Safari configurations). Voice output relies on whichever English female voices are locally installed.
- **Text-Only Tone Analysis:** Because STT sends transcribed text to Gemini, vocal prosody (loudness, speaking speed, sighs, sarcasm) is inferred from wording and phrasing rather than raw audio acoustics.
- **Single-Turn Latency & No Streaming:** Each reply waits for the full JSON payload before TTS begins; keeping replies to 1–3 concise sentences minimizes perceived lag, though streaming text/audio would feel faster.
- **No Persistent Records or Auth:** Sessions live in browser memory and reset on refresh. There is no educator dashboard, LMS integration, or multi-session progress tracking yet.
- **Safety Guardrail Boundaries:** While prompt-level distress detection is strong for explicit expressions, an LLM prototype is not a substitute for clinical oversight, human trainers, or dedicated crisis-response protocols.

---

## 3. Estimated Cost per 5-Minute Session

Assumptions for a typical 5-minute voice practice session (**10 student turns** + **1 end-of-session feedback call**), using official **`gemini-3.5-flash-lite`** pricing:

- **Input tokens:** `$0.30 / 1M` tokens
- **Output tokens:** `$2.50 / 1M` tokens
- **Browser Web Speech API (STT + TTS):** **`$0.00`** (client-side, zero API cost)

| Component | Est. Input Tokens | Est. Output Tokens | Est. Cost |
| --- | ---: | ---: | ---: |
| 10 chat turns (growing history + ~900-token system prompt) | ~12,000 | ~1,000 | `$0.0036 + $0.0025 = $0.0061` |
| 1 feedback call (~500-token rubric + full transcript) | ~1,400 | ~300 | `$0.0004 + $0.0008 = $0.0012` |
| **Total per 5-minute session** | **~13,400** | **~1,300** | **≈ `$0.0073` (< 1 cent USD)** |

At ~**$0.007–$0.01 per session**, **1,000 student sessions cost roughly $7–$10 USD** (even less if context caching is enabled at `$0.03 / 1M` cached read tokens for the static system prompt).

---

## 4. Next Steps

1. **Audio-Native Turn-Taking:** Evaluate Gemini Live / audio-input models so prosody (tone, rushing, speaking volume) directly informs Margaret's emotional state without relying solely on text transcription.
2. **Educator Dashboard & Scenario Library:** Add anonymized session summaries, cohort trends, and additional aged-care scenarios (medication refusal, mealtime confusion, family concern).
3. **Deterministic Safety Layer + Institutional Escalation:** Pair LLM classification with configurable institution-specific trainer contact details and crisis helpline resources.
4. **Accessibility & Offline Hardening:** Add configurable speech rate/volume sliders, keyboard push-to-talk shortcuts, and automated regression tests for persona consistency and safety breakout recall.
