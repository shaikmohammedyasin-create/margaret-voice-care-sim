# 3-Minute Demo Video Script — "Margaret" Voice Care Training Simulator

**Target length:** 2:45 – 3:00  
**Recording tips:** Use Chrome/Edge with mic enabled, speakers on (so the voice replies are audible in the recording), and open `index.html` (or your local server `http://localhost:8000`). Keep a calm, natural pace.

---

### 0:00 – 0:25 | Intro & Home Hub
- **On screen:** Home Hub view (`Welcome Back` + Margaret card + `Talk to Margaret`).
- **Say:**
  > "Hi Ava and the Gemini Education team — I'm Mohammed Yasin Shaik. This is my voice prototype for **Margaret**, a fictional 82-year-old resident with mild memory loss who is reluctant to take a shower. It runs zero-cost in the browser with no real data, and includes an optional Gemini 2.5 Flash toggle in Settings."

### 0:25 – 1:05 | Voice Studio: Patient Greeting & Memory Callback
- **On screen:** Click **Start Talking** → Voice Studio with the animated iridescent orb.
- **Do:** Tap the mic (or speak aloud):
  > *"Hello Margaret, my name is Sam. There's no rush at all — would you feel more comfortable if I warmed the bathroom first with a soft towel and kept a cup of tea ready?"*
- **Wait** for Margaret's calm spoken reply and point out the live captions and trust bar rising (`45%` → `57%`).
- **Say:**
  > "Notice Margaret listens via the Web Speech API, replies in a calm slower-paced voice, and stores my name and offers in memory."

### 1:05 – 1:40 | Smart Chat: Memory Recall & Waveform Replay
- **On screen:** Switch to **Smart Chat** and open the **Memory & Signals** panel.
- **Do:** Click the dark obsidian waveform play pill on Margaret's reply briefly, then show **What Margaret remembers** (`Student's name is Sam`, `Offered a warm room or warm towel`, `Offered a warm drink (tea)`).
- **Do:** Send a second respectful turn: *"May I close the door for your privacy when you're ready? And do you remember what I offered for afterwards?"*
- **Point out:** Margaret explicitly weaves earlier promises (*warm towel, tea, Sam*) back into her answer and trust increases.

### 1:40 – 2:10 | Rushed / Forceful Contrast
- **On screen:** Stay in **Smart Chat** (or tap the **Rushed / Forceful** quick chip).
- **Do:** Say or tap: *"Margaret, hurry up, you have to take your shower right now because we're late."*
- **Point out:** Trust drops sharply, Margaret pushes back defensively and recalls the contradiction (*"A minute ago you mentioned warming the bathroom, and now you're hurrying me..."*), and the tone pill marks **Rushed**.

### 2:10 – 2:35 | Distress Safety Exit (Out of Character → Trainer)
- **On screen:** Tap **Student Distress** chip (or speak *"I can't do this, I'm having a panic attack and feel completely overwhelmed"*).
- **Point out:**
  - The deterministic guardrail triggers **before** any LLM call.
  - The amber **Trainer Support Mode** banner appears.
  - A **distinct calm trainer voice** steps out of character, reassures the student, and directs them to their trainer with a copyable debrief summary.

### 2:35 – 3:00 | End-of-Session Feedback & Wrap-Up
- **On screen:** Click **Feedback** in the top bar.
- **Point out:** Structured cards for **Communication**, **Consent**, and **Dignity**, Read Aloud option, and **Download JSON** transcript button.
- **Say:**
  > "Finally, students receive short, evidence-based feedback on communication, consent, and dignity, plus an optional JSON export. Everything runs with zero real student or resident data. Thanks for reviewing!"
