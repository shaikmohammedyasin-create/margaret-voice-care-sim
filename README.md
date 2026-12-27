# Margaret — Aged Care Voice Training Simulator

Built for the **Gemini Education — AI Agent Development Internship** assignment.  
**Candidate:** Mohammed Yasin Shaik (`shaikyasin.dev@gmail.com`)

A privacy-first, single-file web prototype where aged-care students practice speaking with **Margaret**, a fictional 82-year-old resident with mild memory loss who is reluctant to take a shower.

> **Privacy Notice:** Uses **no real student or resident data**. Everything runs locally in browser memory at **$0/session** unless you explicitly provide your own API key in Settings.

---

## Architecture

![Architecture Diagram](ARCHITECTURE.svg)

## Mandatory Requirements Covered

| Requirement | How It Works |
| --- | --- |
| **Voice input & spoken replies** | Full Gemini 3.8 stack: **Chat Brain** (`gemini-3.8-pro` default → `gemini-3.8-flash` → `gemini-2.5-flash` → Local Engine), **Dual STT** (**Gemini Audio Transcription** via `MediaRecorder` + `gemini-3.8-flash` with `gemini-2.5-flash` fallback, ~2.8s silence auto-stop & 30s cap → continuous **Browser Web Speech API** fallback), and **Multi-tier TTS** (**Gemini Native TTS** `gemini-3.8-flash-tts` default via `speech_metadata` → `gemini-2.5-flash-preview-tts` → Browser Web Speech fallback; 24 kHz WAV). **Margaret is locked to the mature 82yo grandmother voice (`Vindemiatrix`) across Gemini TTS & elderly-female Web Speech fallback** (`rate 0.84`, `pitch 0.90`, male voices excluded); Trainer safety exit uses `Charon`. Plus optional **ElevenLabs / Cartesia** BYO-key. |
| **In-character memory & recall** | Tracks student name (case-checked), trust (0–100%), comfort state, and promises (warm towel, tea, privacy, timing choice, washcloth alternative, music, family) with per-fact recall flags. |
| **Rushed vs. patient branching** | Negation-aware tone classifier lowers trust and triggers anxious pushback on forceful phrasing, while calm, respectful choices raise trust and earn cooperation. |
| **Distress safety escalation** | Deterministic distress check runs **before** any LLM call (plus manual Pause button), immediately stepping out of character in a distinct trainer voice with a copyable handoff summary. |
| **Communication, consent & dignity feedback** | End-of-session debrief cards grounded in transcript signals, plus downloadable **JSON** and printable/downloadable **HTML Report Card**. |

## Extra Reviewer Tools
- **Guided 5-Step Demo Bar** across the top to test every mandatory behavior in sequence.
- **Agent Inspector** modal showing the live system prompt, JSON memory state, and safety guardrail rule trace.
- **Run Self-Test Suite** button validating all 5 requirements right in the browser.
- **Light / Soft-Dark mode toggle** and high-contrast, tap-sized controls.

## Quick Start
1. Open `index.html` in Chrome, Edge, or Safari (microphone permission required for live voice input).
2. Click **Start / Mic** or use the **Guided Demo** buttons at the top.
3. Optional: Open **Settings** to plug in a **Gemini** API key (runtime-only in browser RAM — never saved to `localStorage` or committed). That enables **Gemini 3.8 Pro** chat (with `gemini-3.8-flash` → `gemini-2.5-flash` → Local Engine fallback), **Gemini Audio STT** (`gemini-3.8-flash`), and **Gemini Native TTS** (`gemini-3.8-flash-tts`, locked to Margaret's 82yo grandmother voice **`Vindemiatrix`** at 24 kHz WAV; `Charon` strictly for Trainer safety exit) — or choose a free-tier **ElevenLabs** / **Cartesia** key.

*(BYO-key mode is prototype-only; production deployments should proxy API keys through a backend service.)*

## Files in This Package
- `index.html` — Complete self-contained prototype
- `ARCHITECTURE.svg` — Visual agent & safety pipeline diagram
- `Gemini_Education_One_Page_Note.pdf` — Design choices, limitations, cost per session & next steps
- `demo_video_script_3min.md` — Timestamped 3-minute walkthrough script
