# QA Test Report — 500-Test Full-Stack Audit (`margaret-voice-care-sim`)

- **Date:** 2026-12-27
- **Git Commit Tested:** `e650776`
- **Command:** `node tests/run_500_tests.mjs`
- **Runtime Duration:** `1527 ms`
- **Overall Result:** **500 / 500 PASS** (0 FAIL)

## Category Breakdown

| Category | Total | Passed | Failed | Notes |
| --- | ---: | ---: | ---: | --- |
| Security & Privacy | 81 | 81 | 0 | All assertions green |
| UI, A11y & Responsive | 80 | 80 | 0 | All assertions green |
| API Contracts & Fallbacks | 80 | 80 | 0 | All assertions green |
| Binary Audio / WAV | 40 | 40 | 0 | All assertions green |
| Memory & Recall | 60 | 60 | 0 | All assertions green |
| Tone & Trust Branching | 60 | 60 | 0 | All assertions green |
| Distress Safety Exit | 60 | 60 | 0 | All assertions green |
| Debrief, Edge & Smoke | 39 | 39 | 0 | All assertions green |

## Bugs Found & Fixed

All 500 assertions passed on this run.

## Known Non-Blocking Items

- Live authenticated **Gemini API** voice round-trip (`gemini-3.8-flash-tts` audio output + `gemini-2.5-flash` audio transcription) requires a real runtime API key entered manually in Settings in Chrome/Edge.
- `Gemini_Education_One_Page_Note.pdf` placeholders (`[GitHub URL]`, `[Video URL]`) should be updated after recording the 3-minute demo video.

## Complete Test Log (`T001`–`T500`)

| ID | Category | Scenario / Input | Expected | Actual | Status |
| --- | --- | --- | --- | --- | --- |
| T001 | Security & Privacy | index.html free of Gemini AIza key | No match | Clean | **PASS** |
| T002 | Security & Privacy | index.html free of Google AQ key | No match | Clean | **PASS** |
| T003 | Security & Privacy | index.html free of OpenAI sk- key | No match | Clean | **PASS** |
| T004 | Security & Privacy | index.html free of ElevenLabs sk_ key | No match | Clean | **PASS** |
| T005 | Security & Privacy | index.html free of GitHub gho_ token | No match | Clean | **PASS** |
| T006 | Security & Privacy | index.html free of Bearer token literal | No match | Clean | **PASS** |
| T007 | Security & Privacy | index.html free of Hardcoded ?key= literal | No match | Clean | **PASS** |
| T008 | Security & Privacy | index.html free of Hardcoded xi-api-key literal | No match | Clean | **PASS** |
| T009 | Security & Privacy | index.html free of Hardcoded x-goog-api-key literal | No match | Clean | **PASS** |
| T010 | Security & Privacy | index.html free of AWS AKIA key | No match | Clean | **PASS** |
| T011 | Security & Privacy | README.md free of Gemini AIza key | No match | Clean | **PASS** |
| T012 | Security & Privacy | README.md free of Google AQ key | No match | Clean | **PASS** |
| T013 | Security & Privacy | README.md free of OpenAI sk- key | No match | Clean | **PASS** |
| T014 | Security & Privacy | README.md free of ElevenLabs sk_ key | No match | Clean | **PASS** |
| T015 | Security & Privacy | README.md free of GitHub gho_ token | No match | Clean | **PASS** |
| T016 | Security & Privacy | api/chat.js free of Gemini AIza key | No match | Clean | **PASS** |
| T017 | Security & Privacy | api/chat.js free of Google AQ key | No match | Clean | **PASS** |
| T018 | Security & Privacy | api/chat.js free of OpenAI sk- key | No match | Clean | **PASS** |
| T019 | Security & Privacy | api/chat.js free of ElevenLabs sk_ key | No match | Clean | **PASS** |
| T020 | Security & Privacy | api/chat.js free of GitHub gho_ token | No match | Clean | **PASS** |
| T021 | Security & Privacy | localStorage stores ONLY margaret_theme | Only margaret_theme | keys=["margaret_theme"] | **PASS** |
| T022 | Security & Privacy | Zero sessionStorage writes in index.html | 0 matches | 0 matches | **PASS** |
| T023 | Security & Privacy | Zero document.cookie writes in index.html | 0 matches | 0 matches | **PASS** |
| T024 | Security & Privacy | Zero IndexedDB usage in index.html | 0 matches | 0 matches | **PASS** |
| T025 | Security & Privacy | localStorage.setItem appears exactly once | 1 call (margaret_theme) | 1 call(s) | **PASS** |
| T026 | Security & Privacy | Gemini key input is type="password" | password | type="password" | **PASS** |
| T027 | Security & Privacy | TTS key input is type="password" | password | type="password" | **PASS** |
| T028 | Security & Privacy | apiKey not serialized in Inspector JSON | absent | Absent | **PASS** |
| T029 | Security & Privacy | apiKey not included in JSON transcript export | absent | Absent from payload | **PASS** |
| T030 | Security & Privacy | apiKey not included in HTML debrief report | absent | Absent from report | **PASS** |
| T031 | Security & Privacy | apiKey not included in Trainer handoff summary | absent | Absent from summary | **PASS** |
| T032 | Security & Privacy | apiKey not written to URL query string | no pushState/searchParams | Clean | **PASS** |
| T033 | Security & Privacy | api/chat.js reads GEMINI_API_KEY from process.env | process.env.GEMINI_API_KEY | Present | **PASS** |
| T034 | Security & Privacy | No .env file present in repository root | false | false | **PASS** |
| T035 | Security & Privacy | Full git log -p has zero secret keys | 0 hits | 0 hits | **PASS** |
| T036 | Security & Privacy | Static scan: zero eval( in index.html | 0 matches | 0 matches | **PASS** |
| T037 | Security & Privacy | Static scan: zero new Function( in index.html | 0 matches | 0 matches | **PASS** |
| T038 | Security & Privacy | Static scan: zero outerHTML in index.html | 0 matches | 0 matches | **PASS** |
| T039 | Security & Privacy | Static scan: zero document.write in index.html | 0 matches | 0 matches | **PASS** |
| T040 | Security & Privacy | Static scan: zero insertAdjacentHTML in index.html | 0 matches | 0 matches | **PASS** |
| T041 | Security & Privacy | Static scan: zero dangerouslySetInnerHTML in index.html | 0 matches | 0 matches | **PASS** |
| T042 | Security & Privacy | Static scan: zero setTimeout string in index.html | 0 matches | 0 matches | **PASS** |
| T043 | Security & Privacy | Static scan: zero setInterval string in index.html | 0 matches | 0 matches | **PASS** |
| T044 | Security & Privacy | All innerHTML assignments are static/empty clears | Only "" or static option | 8 total, 0 unsafe | **PASS** |
| T045 | Security & Privacy | esc() function exists for HTML report card | function exists | function | **PASS** |
| T046 | Security & Privacy | esc() neutralizes: <script>alert(1)</script> | &lt;script&gt;alert(1)&lt;/s | &lt;script&gt;alert(1)&lt;/script&gt; | **PASS** |
| T047 | Security & Privacy | esc() neutralizes: <img src=x onerror=alert(1)> | &lt;img src=x onerror=alert( | &lt;img src=x onerror=alert(1)&gt; | **PASS** |
| T048 | Security & Privacy | esc() neutralizes: "><svg/onload=alert(1)> | &quot;&gt;&lt;svg/onload=ale | &quot;&gt;&lt;svg/onload=alert(1)&gt; | **PASS** |
| T049 | Security & Privacy | esc() neutralizes: ' onclick='alert(1) | &#39; onclick=&#39;alert(1) | &#39; onclick=&#39;alert(1) | **PASS** |
| T050 | Security & Privacy | esc() neutralizes: <a href="javascript:alert(1) | &lt;a href=&quot;javascript: | &lt;a href=&quot;javascript:alert(1)&quo | **PASS** |
| T051 | Security & Privacy | esc() neutralizes: AT&T <care> & "dignity" | AT&amp;T &lt;care&gt; &amp;  | AT&amp;T &lt;care&gt; &amp; &quot;dignit | **PASS** |
| T052 | Security & Privacy | esc() neutralizes: </iframe><script> | &lt;/iframe&gt;&lt;script&gt | &lt;/iframe&gt;&lt;script&gt; | **PASS** |
| T053 | Security & Privacy | esc() neutralizes: <body onload=evil()> | &lt;body onload=evil()&gt; | &lt;body onload=evil()&gt; | **PASS** |
| T054 | Security & Privacy | esc() neutralizes: <style>body{display:none}</s | &lt;style&gt;body{display:no | &lt;style&gt;body{display:none}&lt;/styl | **PASS** |
| T055 | Security & Privacy | esc() neutralizes: <<SCRIPT>alert("X");//<</SCR | &lt;&lt;SCRIPT&gt;alert(&quo | &lt;&lt;SCRIPT&gt;alert(&quot;X&quot;);/ | **PASS** |
| T056 | Security & Privacy | Chat transcript safely uses textContent for script tag | Stored raw text, no innerHTML sink | Safe text node | **PASS** |
| T057 | Security & Privacy | Chat transcript safely uses textContent for img onerror | Stored raw text, no innerHTML sink | Safe text node | **PASS** |
| T058 | Security & Privacy | Chat transcript safely uses textContent for svg onload | Stored raw text, no innerHTML sink | Safe text node | **PASS** |
| T059 | Security & Privacy | Chat transcript safely uses textContent for quotes | Stored raw text, no innerHTML sink | Safe text node | **PASS** |
| T060 | Security & Privacy | Chat transcript safely uses textContent for ampersand | Stored raw text, no innerHTML sink | Safe text node | **PASS** |
| T061 | Security & Privacy | Chat transcript safely uses textContent for unicode control | Stored raw text, no innerHTML sink | Safe text node | **PASS** |
| T062 | Security & Privacy | All external fetch URLs use HTTPS or same-origin /api/ | No http:// fetch | 8 fetch calls, 0 insecure | **PASS** |
| T063 | Security & Privacy | Gemini TTS uses x-goog-api-key header | x-goog-api-key present | Present | **PASS** |
| T064 | Security & Privacy | Gemini STT uses x-goog-api-key header | x-goog-api-key present | Present | **PASS** |
| T065 | Security & Privacy | Gemini TTS uses generativelanguage.googleapis.com | Official Google endpoint | Verified | **PASS** |
| T066 | Security & Privacy | ElevenLabs uses official HTTPS endpoint | api.elevenlabs.io | Verified | **PASS** |
| T067 | Security & Privacy | Cartesia uses official HTTPS endpoint | api.cartesia.ai | Verified | **PASS** |
| T068 | Security & Privacy | No console.log leaking apiKey | 0 matches | Clean | **PASS** |
| T069 | Security & Privacy | api/chat.js enforces POST method only | 405 on non-POST | Verified | **PASS** |
| T070 | Security & Privacy | api/chat.js clamps message length | slice(0, 1200) | Verified | **PASS** |
| T071 | Security & Privacy | api/chat.js returns 503 when key missing | status(503) | Verified | **PASS** |
| T072 | Security & Privacy | .gitignore includes .env | present | Present | **PASS** |
| T073 | Security & Privacy | .gitignore includes .env.* | present | Present | **PASS** |
| T074 | Security & Privacy | .gitignore includes node_modules/ | present | Present | **PASS** |
| T075 | Security & Privacy | .gitignore includes .DS_Store | present | Present | **PASS** |
| T076 | Security & Privacy | .gitignore includes margaret-session-transcript.json | present | Present | **PASS** |
| T077 | Security & Privacy | .gitignore includes margaret-debrief-report.html | present | Present | **PASS** |
| T078 | Security & Privacy | .gitignore includes .vercel | present | Present | **PASS** |
| T079 | Security & Privacy | Fictional resident notice present in index.html | Fictional / Zero Real Data | Present | **PASS** |
| T080 | Security & Privacy | Privacy notice present in README.md | no real student or resident data | Present | **PASS** |
| T081 | Security & Privacy | Zero real email addresses of students/residents in code | Only candidate email allowed | 0 unexpected emails | **PASS** |
| T082 | UI, A11y & Responsive | DOM element #headerStateBadge exists in index.html | present | Present | **PASS** |
| T083 | UI, A11y & Responsive | DOM element #themeToggleBtn exists in index.html | present | Present | **PASS** |
| T084 | UI, A11y & Responsive | DOM element #muteBtn exists in index.html | present | Present | **PASS** |
| T085 | UI, A11y & Responsive | DOM element #openSettingsBtn exists in index.html | present | Present | **PASS** |
| T086 | UI, A11y & Responsive | DOM element #endSessionBtn exists in index.html | present | Present | **PASS** |
| T087 | UI, A11y & Responsive | DOM element #openInspectorBtn exists in index.html | present | Present | **PASS** |
| T088 | UI, A11y & Responsive | DOM element #runSelfTestBtn exists in index.html | present | Present | **PASS** |
| T089 | UI, A11y & Responsive | DOM element #safetyBanner exists in index.html | present | Present | **PASS** |
| T090 | UI, A11y & Responsive | DOM element #copyHandoffBtn exists in index.html | present | Present | **PASS** |
| T091 | UI, A11y & Responsive | DOM element #resumeAfterPauseBtn exists in index.html | present | Present | **PASS** |
| T092 | UI, A11y & Responsive | DOM element #voicePane exists in index.html | present | Present | **PASS** |
| T093 | UI, A11y & Responsive | DOM element #chatPane exists in index.html | present | Present | **PASS** |
| T094 | UI, A11y & Responsive | DOM element #engineBadge exists in index.html | present | Present | **PASS** |
| T095 | UI, A11y & Responsive | DOM element #trustLabel exists in index.html | present | Present | **PASS** |
| T096 | UI, A11y & Responsive | DOM element #trustBar exists in index.html | present | Present | **PASS** |
| T097 | UI, A11y & Responsive | DOM element #orbStage exists in index.html | present | Present | **PASS** |
| T098 | UI, A11y & Responsive | DOM element #orbStatusLabel exists in index.html | present | Present | **PASS** |
| T099 | UI, A11y & Responsive | DOM element #liveCaptionText exists in index.html | present | Present | **PASS** |
| T100 | UI, A11y & Responsive | DOM element #voicePauseHelpBtn exists in index.html | present | Present | **PASS** |
| T101 | UI, A11y & Responsive | DOM element #studioMicBtn exists in index.html | present | Present | **PASS** |
| T102 | UI, A11y & Responsive | DOM element #ttsProviderSelect exists in index.html | present | Present | **PASS** |
| T103 | UI, A11y & Responsive | DOM element #geminiTtsModelSelect exists in index.html | present | Present | **PASS** |
| T104 | UI, A11y & Responsive | DOM element #geminiTtsVoiceSelect exists in index.html | present | Present | **PASS** |
| T105 | UI, A11y & Responsive | DOM element #sttProviderSelect exists in index.html | present | Present | **PASS** |
| T106 | UI, A11y & Responsive | DOM element #geminiApiKey exists in index.html | present | Present | **PASS** |
| T107 | UI, A11y & Responsive | Dropdown #geminiTtsModelSelect has option value="gemini-3.8-flash-tts" | present | Present | **PASS** |
| T108 | UI, A11y & Responsive | Dropdown #geminiTtsModelSelect has option value="gemini-2.5-flash-preview-tts" | present | Present | **PASS** |
| T109 | UI, A11y & Responsive | Dropdown #geminiTtsVoiceSelect has option value="Vindemiatrix" | present | Present | **PASS** |
| T110 | UI, A11y & Responsive | Dropdown #ttsProviderSelect has option value="gemini-tts" | present | Present | **PASS** |
| T111 | UI, A11y & Responsive | Dropdown #ttsProviderSelect has option value="browser" | present | Present | **PASS** |
| T112 | UI, A11y & Responsive | Dropdown #ttsProviderSelect has option value="elevenlabs" | present | Present | **PASS** |
| T113 | UI, A11y & Responsive | Dropdown #ttsProviderSelect has option value="cartesia" | present | Present | **PASS** |
| T114 | UI, A11y & Responsive | Dropdown #sttProviderSelect has option value="gemini-stt" | present | Present | **PASS** |
| T115 | UI, A11y & Responsive | Dropdown #sttProviderSelect has option value="browser-stt" | present | Present | **PASS** |
| T116 | UI, A11y & Responsive | Dropdown #engineSelect has option value="local" | present | Present | **PASS** |
| T117 | UI, A11y & Responsive | Dropdown #engineSelect has option value="proxy" | present | Present | **PASS** |
| T118 | UI, A11y & Responsive | Dropdown #engineSelect has option value="gemini" | present | Present | **PASS** |
| T119 | UI, A11y & Responsive | Dropdown #geminiTtsVoiceSelect excludes youthful option "Aoede" | absent | Locked out | **PASS** |
| T120 | UI, A11y & Responsive | Dropdown #geminiTtsVoiceSelect excludes youthful option "Kore" | absent | Locked out | **PASS** |
| T121 | UI, A11y & Responsive | Dropdown #geminiTtsVoiceSelect excludes youthful option "Leda" | absent | Locked out | **PASS** |
| T122 | UI, A11y & Responsive | A11y: html lang="en" | present | OK | **PASS** |
| T123 | UI, A11y & Responsive | A11y: viewport meta tag | present | OK | **PASS** |
| T124 | UI, A11y & Responsive | A11y: charset utf-8 | present | OK | **PASS** |
| T125 | UI, A11y & Responsive | A11y: title element | present | OK | **PASS** |
| T126 | UI, A11y & Responsive | A11y: toast role="status" | present | OK | **PASS** |
| T127 | UI, A11y & Responsive | A11y: toast aria-live="polite" | present | OK | **PASS** |
| T128 | UI, A11y & Responsive | A11y: settingsModal role="dialog" | present | OK | **PASS** |
| T129 | UI, A11y & Responsive | A11y: settingsModal aria-modal="true" | present | OK | **PASS** |
| T130 | UI, A11y & Responsive | A11y: feedbackModal role="dialog" | present | OK | **PASS** |
| T131 | UI, A11y & Responsive | A11y: inspectorModal role="dialog" | present | OK | **PASS** |
| T132 | UI, A11y & Responsive | A11y: selfTestModal role="dialog" | present | OK | **PASS** |
| T133 | UI, A11y & Responsive | A11y: muteBtn aria-pressed | present | OK | **PASS** |
| T134 | UI, A11y & Responsive | A11y: themeToggleBtn aria-label | present | OK | **PASS** |
| T135 | UI, A11y & Responsive | A11y: studioMicBtn aria-label | present | OK | **PASS** |
| T136 | UI, A11y & Responsive | A11y: chatMicBtn aria-label | present | OK | **PASS** |
| T137 | UI, A11y & Responsive | A11y: margaret avatar alt text | present | OK | **PASS** |
| T138 | UI, A11y & Responsive | A11y: Escape key closes modals | present | OK | **PASS** |
| T139 | UI, A11y & Responsive | A11y: dark mode CSS vars defined | present | OK | **PASS** |
| T140 | UI, A11y & Responsive | A11y: light mode CSS vars defined | present | OK | **PASS** |
| T141 | UI, A11y & Responsive | A11y: focus modal helper present | present | OK | **PASS** |
| T142 | UI, A11y & Responsive | Style block braces are balanced | open === close | {=82, }=82 | **PASS** |
| T143 | UI, A11y & Responsive | Mobile header uses flex-wrap sm:flex-nowrap | prevents overlap | Verified | **PASS** |
| T144 | UI, A11y & Responsive | Orb listening state class defined | .orb-state-listening | Present | **PASS** |
| T145 | UI, A11y & Responsive | Orb speaking state class defined | .orb-state-speaking | Present | **PASS** |
| T146 | UI, A11y & Responsive | Orb upset state class defined | .orb-state-upset | Present | **PASS** |
| T147 | UI, A11y & Responsive | Orb trainer state class defined | .orb-state-trainer | Present | **PASS** |
| T148 | UI, A11y & Responsive | Trust delta pop animation defined | @keyframes floatDelta | Present | **PASS** |
| T149 | UI, A11y & Responsive | Waveform playing animation defined | @keyframes waveBounce | Present | **PASS** |
| T150 | UI, A11y & Responsive | Mobile pane toggle buttons present | data-mobile-pane | Present | **PASS** |
| T151 | UI, A11y & Responsive | Guided Demo has 5 step buttons | 5 buttons | 5 buttons | **PASS** |
| T152 | UI, A11y & Responsive | Self-Test restores demoDone (no Step 5 side effect) | demoDone[5] === false | false | **PASS** |
| T153 | UI, A11y & Responsive | Self-Test restores memory.studentName | null | null | **PASS** |
| T154 | UI, A11y & Responsive | Self-Test restores memory.offeredWarmth | false | false | **PASS** |
| T155 | UI, A11y & Responsive | Self-Test reports 5 / 5 Requirements Verified | 5 / 5 Requirements Verified | 5 / 5 Requirements Verified | **PASS** |
| T156 | UI, A11y & Responsive | Reset clears trust back to 45 | 45 | 45 | **PASS** |
| T157 | UI, A11y & Responsive | Reset clears outOfCharacter flag | false | false | **PASS** |
| T158 | UI, A11y & Responsive | Reset clears counts object | 0/0/0 | {"patient":0,"rushed":0,"distress":0} | **PASS** |
| T159 | UI, A11y & Responsive | Reset restores initial greeting message only | length === 1 | 1 | **PASS** |
| T160 | UI, A11y & Responsive | Theme toggle switches dark state & persists | true then false | dark -> light | **PASS** |
| T161 | UI, A11y & Responsive | Inline <script> compiles with zero syntax errors | OK | Compiled cleanly | **PASS** |
| T162 | API Contracts & Fallbacks | 3.8 TTS uses exact endpoint | models/gemini-3.8-flash-tts:generateContent | https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent | **PASS** |
| T163 | API Contracts & Fallbacks | 3.8 TTS uses HTTP POST | POST | POST | **PASS** |
| T164 | API Contracts & Fallbacks | 3.8 TTS sends x-goog-api-key header | TEST_RUNTIME_KEY | Present | **PASS** |
| T165 | API Contracts & Fallbacks | 3.8 TTS sends Content-Type application/json | application/json | application/json | **PASS** |
| T166 | API Contracts & Fallbacks | 3.8 TTS omits systemInstruction | undefined | undefined | **PASS** |
| T167 | API Contracts & Fallbacks | 3.8 TTS parts[0].text is pure verbatim dialogue | Oh, hello dear. | Oh, hello dear. | **PASS** |
| T168 | API Contracts & Fallbacks | 3.8 TTS parts[0].text has no "Say warmly:" prefix | No prefix | Verbatim | **PASS** |
| T169 | API Contracts & Fallbacks | 3.8 TTS sends speech_metadata.style | non-empty string | warm, gentle, slightly frail 82-year-old grandmother speaking softly in an unhurried cadence with tender, natural hesitation; mature elderly female timbre, never youthful or robotic | **PASS** |
| T170 | API Contracts & Fallbacks | 3.8 TTS responseModalities is ["AUDIO"] | ["AUDIO"] | ["AUDIO"] | **PASS** |
| T171 | API Contracts & Fallbacks | 3.8 TTS default Margaret voice is Vindemiatrix | Vindemiatrix | Vindemiatrix | **PASS** |
| T172 | API Contracts & Fallbacks | 3.8 TTS locks Margaret voice to Vindemiatrix (even if state=Aoede) | Vindemiatrix | Vindemiatrix | **PASS** |
| T173 | API Contracts & Fallbacks | 3.8 TTS locks Margaret voice to Vindemiatrix (even if state=Kore) | Vindemiatrix | Vindemiatrix | **PASS** |
| T174 | API Contracts & Fallbacks | 3.8 TTS locks Margaret voice to Vindemiatrix (even if state=Leda) | Vindemiatrix | Vindemiatrix | **PASS** |
| T175 | API Contracts & Fallbacks | 3.8 TTS locks Margaret voice to Vindemiatrix (even if state=Vindemiatrix) | Vindemiatrix | Vindemiatrix | **PASS** |
| T176 | API Contracts & Fallbacks | 3.8 TTS Trainer voice is Charon | Charon | Charon | **PASS** |
| T177 | API Contracts & Fallbacks | 3.8 TTS Trainer style is calm/reassuring | contains calm & reassuring | calm, steady, reassuring clinical trainer speaking clearly and empathetically | **PASS** |
| T178 | API Contracts & Fallbacks | 3.8 TTS upset Margaret style reflects flustered/defensive | contains flustered & defensive | soft, flustered, slightly tremulous 82-year-old grandmother speaking quietly and defensively with short nervous pauses; mature elderly female voice | **PASS** |
| T179 | API Contracts & Fallbacks | 3.8 TTS patient Margaret style reflects warm/gentle | contains warm & gentle | warm, gentle, slightly frail 82-year-old grandmother speaking softly in an unhurried cadence with tender, natural hesitation; mature elderly female timbre, never youthful or robotic | **PASS** |
| T180 | API Contracts & Fallbacks | 3.8 TTS throws on HTTP 400 | Throws | Gemini TTS (gemini-3.8-flash-tts) HTTP 400 | **PASS** |
| T181 | API Contracts & Fallbacks | 3.8 TTS throws on empty inlineData | Throws | Gemini TTS (gemini-3.8-flash-tts) returned no audio data | **PASS** |
| T182 | API Contracts & Fallbacks | 2.5 TTS uses exact endpoint | models/gemini-2.5-flash-preview-tts:generateContent | https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent | **PASS** |
| T183 | API Contracts & Fallbacks | 2.5 TTS temperature is 1 (>= 0.5) | 1 | 1 | **PASS** |
| T184 | API Contracts & Fallbacks | 2.5 TTS responseModalities is ["AUDIO"] | ["AUDIO"] | ["AUDIO"] | **PASS** |
| T185 | API Contracts & Fallbacks | 2.5 TTS sends x-goog-api-key header | present | Present | **PASS** |
| T186 | API Contracts & Fallbacks | 2.5 TTS omits systemInstruction | undefined | undefined | **PASS** |
| T187 | API Contracts & Fallbacks | 2.5 TTS includes tone-guided prompt prefix for Margaret | contains "Speak as" grandmother | Speak as a warm, gentle, slightly frail 82-year-old grandmot | **PASS** |
| T188 | API Contracts & Fallbacks | 2.5 TTS preserves spoken text in prompt | Hello Sam. | Present | **PASS** |
| T189 | API Contracts & Fallbacks | 2.5 TTS uses Charon for trainer | Charon | Charon | **PASS** |
| T190 | API Contracts & Fallbacks | 2.5 TTS uses trainer tone guidance | clinical trainer | Present | **PASS** |
| T191 | API Contracts & Fallbacks | 2.5 TTS decodes raw PCM L16 to audio/wav Blob | audio/wav | audio/wav, 524B | **PASS** |
| T192 | API Contracts & Fallbacks | Fallback chain: 3.8 HTTP 400 retries 2.5 | 2.5 succeeds | 2 calls, model=gemini-2.5-flash-preview-tts (fallback from gemini-3.8-flash-tts) | **PASS** |
| T193 | API Contracts & Fallbacks | Fallback chain: 3.8 HTTP 429 retries 2.5 | 2.5 succeeds | 2 calls, model=gemini-2.5-flash-preview-tts (fallback from gemini-3.8-flash-tts) | **PASS** |
| T194 | API Contracts & Fallbacks | Fallback chain: 3.8 HTTP 500 retries 2.5 | 2.5 succeeds | 2 calls, model=gemini-2.5-flash-preview-tts (fallback from gemini-3.8-flash-tts) | **PASS** |
| T195 | API Contracts & Fallbacks | Fallback chain: 3.8 HTTP 503 retries 2.5 | 2.5 succeeds | 2 calls, model=gemini-2.5-flash-preview-tts (fallback from gemini-3.8-flash-tts) | **PASS** |
| T196 | API Contracts & Fallbacks | Fallback chain: both 3.8 & 2.5 fail -> Browser Web Speech | browser fallback | browser (fallback) | **PASS** |
| T197 | API Contracts & Fallbacks | Fallback chain: audio.onerror falls back to Browser Web Speech | browser fallback | Fell back cleanly | **PASS** |
| T198 | API Contracts & Fallbacks | Fallback chain: empty audio blob triggers fallback | browser fallback | utterances=1 | **PASS** |
| T199 | API Contracts & Fallbacks | stopSpeaking increments ttsSeq guard | seq increments | 36 -> 37 | **PASS** |
| T200 | API Contracts & Fallbacks | stopSpeaking pauses activeAudio | paused === true | paused=true | **PASS** |
| T201 | API Contracts & Fallbacks | stopSpeaking revokes object URL | revoked increased | created=6, revoked=6 | **PASS** |
| T202 | API Contracts & Fallbacks | Muted state prevents TTS network calls | 0 fetches | 0 fetches | **PASS** |
| T203 | API Contracts & Fallbacks | AbortController used for TTS requests | signal passed | true | **PASS** |
| T204 | API Contracts & Fallbacks | 2.5 TTS direct selection skips 3.8 | 1 fetch to 2.5 | 1 fetch | **PASS** |
| T205 | API Contracts & Fallbacks | speakText updates lastSpokenText & lastSpeakerRole | updated | Updated | **PASS** |
| T206 | API Contracts & Fallbacks | Browser TTS provider skips Gemini fetch | 0 fetches | 0 fetches | **PASS** |
| T207 | API Contracts & Fallbacks | STT picks audio/webm;codecs=opus first | audio/webm;codecs=opus | audio/webm;codecs=opus | **PASS** |
| T208 | API Contracts & Fallbacks | STT checks audio/webm fallback | present | Present | **PASS** |
| T209 | API Contracts & Fallbacks | STT checks audio/mp4 fallback | present | Present | **PASS** |
| T210 | API Contracts & Fallbacks | STT returns trimmed verbatim transcript | Hello Margaret, warm towel and tea. | Hello Margaret, warm towel and tea. | **PASS** |
| T211 | API Contracts & Fallbacks | STT calls gemini-3.8-flash:generateContent | gemini-3.8-flash | https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent | **PASS** |
| T212 | API Contracts & Fallbacks | STT sends x-goog-api-key header | STT_TEST_KEY | Present | **PASS** |
| T213 | API Contracts & Fallbacks | STT uses temperature: 0 | 0 | 0 | **PASS** |
| T214 | API Contracts & Fallbacks | STT prompt preserves care words | shower, washcloth, towel, tea | Present | **PASS** |
| T215 | API Contracts & Fallbacks | STT sends inlineData.mimeType stripped of codecs | audio/webm | audio/webm | **PASS** |
| T216 | API Contracts & Fallbacks | STT sends inlineData.data base64 string | non-empty base64 | len=800 | **PASS** |
| T217 | API Contracts & Fallbacks | STT uses AbortController signal (15s timeout) | signal present | Present | **PASS** |
| T218 | API Contracts & Fallbacks | STT requests echoCancellation: true | true | Present | **PASS** |
| T219 | API Contracts & Fallbacks | STT requests noiseSuppression: true | true | Present | **PASS** |
| T220 | API Contracts & Fallbacks | STT requests autoGainControl: true | true | Present | **PASS** |
| T221 | API Contracts & Fallbacks | STT silence auto-stop is ~2.8s (2800ms) | 2800 | 2800ms | **PASS** |
| T222 | API Contracts & Fallbacks | STT safety cap is 30s (30000ms) | 30000 | 30000ms | **PASS** |
| T223 | API Contracts & Fallbacks | STT stops all mic tracks cleanly | t.stop() | Present | **PASS** |
| T224 | API Contracts & Fallbacks | STT handles empty transcript with gentle toast | Didn't catch that | Present | **PASS** |
| T225 | API Contracts & Fallbacks | Browser STT uses continuous = true | true | Present | **PASS** |
| T226 | API Contracts & Fallbacks | Browser STT uses ~2.2s pause auto-submit (2200ms) | 2200 | 2200ms | **PASS** |
| T227 | API Contracts & Fallbacks | ElevenLabs sends xi-api-key header | present | Present | **PASS** |
| T228 | API Contracts & Fallbacks | ElevenLabs throws on non-OK HTTP | ElevenLabs HTTP | Present | **PASS** |
| T229 | API Contracts & Fallbacks | Cartesia sends X-API-Key & Cartesia-Version | present | Present | **PASS** |
| T230 | API Contracts & Fallbacks | Cartesia throws on non-OK HTTP | Cartesia HTTP | Present | **PASS** |
| T231 | API Contracts & Fallbacks | ElevenLabs HTTP error falls back to Browser Web Speech | browser fallback | Fell back cleanly | **PASS** |
| T232 | API Contracts & Fallbacks | Cartesia HTTP error falls back to Browser Web Speech | browser fallback | Fell back cleanly | **PASS** |
| T233 | API Contracts & Fallbacks | Gemini LLM fallback to Local Engine on fetch error | replied locally | Local fallback reply | **PASS** |
| T234 | API Contracts & Fallbacks | Proxy /api/chat fallback to Local Engine on 503 | replied locally | Local fallback reply | **PASS** |
| T235 | API Contracts & Fallbacks | toggleMic calls stopSpeaking() before recording | present | Present | **PASS** |
| T236 | API Contracts & Fallbacks | abortListening cancels in-flight sttAbortController | abort() | Present | **PASS** |
| T237 | API Contracts & Fallbacks | triggerTrainerHandoff calls abortListening() | present | Present | **PASS** |
| T238 | API Contracts & Fallbacks | resetSession calls stopSpeaking() and abortListening() | both present | Both present | **PASS** |
| T239 | API Contracts & Fallbacks | api/chat.js uses gemini-3.8-flash with 2.5 fallback | present | Verified | **PASS** |
| T240 | API Contracts & Fallbacks | api/chat.js validates non-empty contents array | 400 on missing | Verified | **PASS** |
| T241 | API Contracts & Fallbacks | api/chat.js sanitizes comfort enum values | allowedComfort | Verified | **PASS** |
| T242 | Binary Audio / WAV | WAV header @ 8000Hz, 0B PCM | RIFF/WAVE 8000Hz | len=44, rate=8000, byteRate=16000 | **PASS** |
| T243 | Binary Audio / WAV | WAV header @ 8000Hz, 2B PCM | RIFF/WAVE 8000Hz | len=46, rate=8000, byteRate=16000 | **PASS** |
| T244 | Binary Audio / WAV | WAV header @ 8000Hz, 16B PCM | RIFF/WAVE 8000Hz | len=60, rate=8000, byteRate=16000 | **PASS** |
| T245 | Binary Audio / WAV | WAV header @ 8000Hz, 480B PCM | RIFF/WAVE 8000Hz | len=524, rate=8000, byteRate=16000 | **PASS** |
| T246 | Binary Audio / WAV | WAV header @ 8000Hz, 4800B PCM | RIFF/WAVE 8000Hz | len=4844, rate=8000, byteRate=16000 | **PASS** |
| T247 | Binary Audio / WAV | WAV header @ 16000Hz, 0B PCM | RIFF/WAVE 16000Hz | len=44, rate=16000, byteRate=32000 | **PASS** |
| T248 | Binary Audio / WAV | WAV header @ 16000Hz, 2B PCM | RIFF/WAVE 16000Hz | len=46, rate=16000, byteRate=32000 | **PASS** |
| T249 | Binary Audio / WAV | WAV header @ 16000Hz, 16B PCM | RIFF/WAVE 16000Hz | len=60, rate=16000, byteRate=32000 | **PASS** |
| T250 | Binary Audio / WAV | WAV header @ 16000Hz, 480B PCM | RIFF/WAVE 16000Hz | len=524, rate=16000, byteRate=32000 | **PASS** |
| T251 | Binary Audio / WAV | WAV header @ 16000Hz, 4800B PCM | RIFF/WAVE 16000Hz | len=4844, rate=16000, byteRate=32000 | **PASS** |
| T252 | Binary Audio / WAV | WAV header @ 22050Hz, 0B PCM | RIFF/WAVE 22050Hz | len=44, rate=22050, byteRate=44100 | **PASS** |
| T253 | Binary Audio / WAV | WAV header @ 22050Hz, 2B PCM | RIFF/WAVE 22050Hz | len=46, rate=22050, byteRate=44100 | **PASS** |
| T254 | Binary Audio / WAV | WAV header @ 22050Hz, 16B PCM | RIFF/WAVE 22050Hz | len=60, rate=22050, byteRate=44100 | **PASS** |
| T255 | Binary Audio / WAV | WAV header @ 22050Hz, 480B PCM | RIFF/WAVE 22050Hz | len=524, rate=22050, byteRate=44100 | **PASS** |
| T256 | Binary Audio / WAV | WAV header @ 22050Hz, 4800B PCM | RIFF/WAVE 22050Hz | len=4844, rate=22050, byteRate=44100 | **PASS** |
| T257 | Binary Audio / WAV | WAV header @ 24000Hz, 0B PCM | RIFF/WAVE 24000Hz | len=44, rate=24000, byteRate=48000 | **PASS** |
| T258 | Binary Audio / WAV | WAV header @ 24000Hz, 2B PCM | RIFF/WAVE 24000Hz | len=46, rate=24000, byteRate=48000 | **PASS** |
| T259 | Binary Audio / WAV | WAV header @ 24000Hz, 16B PCM | RIFF/WAVE 24000Hz | len=60, rate=24000, byteRate=48000 | **PASS** |
| T260 | Binary Audio / WAV | WAV header @ 24000Hz, 480B PCM | RIFF/WAVE 24000Hz | len=524, rate=24000, byteRate=48000 | **PASS** |
| T261 | Binary Audio / WAV | WAV header @ 24000Hz, 4800B PCM | RIFF/WAVE 24000Hz | len=4844, rate=24000, byteRate=48000 | **PASS** |
| T262 | Binary Audio / WAV | WAV header @ 44100Hz, 0B PCM | RIFF/WAVE 44100Hz | len=44, rate=44100, byteRate=88200 | **PASS** |
| T263 | Binary Audio / WAV | WAV header @ 44100Hz, 2B PCM | RIFF/WAVE 44100Hz | len=46, rate=44100, byteRate=88200 | **PASS** |
| T264 | Binary Audio / WAV | WAV header @ 44100Hz, 16B PCM | RIFF/WAVE 44100Hz | len=60, rate=44100, byteRate=88200 | **PASS** |
| T265 | Binary Audio / WAV | WAV header @ 44100Hz, 480B PCM | RIFF/WAVE 44100Hz | len=524, rate=44100, byteRate=88200 | **PASS** |
| T266 | Binary Audio / WAV | WAV header @ 44100Hz, 4800B PCM | RIFF/WAVE 44100Hz | len=4844, rate=44100, byteRate=88200 | **PASS** |
| T267 | Binary Audio / WAV | WAV header @ 48000Hz, 0B PCM | RIFF/WAVE 48000Hz | len=44, rate=48000, byteRate=96000 | **PASS** |
| T268 | Binary Audio / WAV | WAV header @ 48000Hz, 2B PCM | RIFF/WAVE 48000Hz | len=46, rate=48000, byteRate=96000 | **PASS** |
| T269 | Binary Audio / WAV | WAV header @ 48000Hz, 16B PCM | RIFF/WAVE 48000Hz | len=60, rate=48000, byteRate=96000 | **PASS** |
| T270 | Binary Audio / WAV | WAV header @ 48000Hz, 480B PCM | RIFF/WAVE 48000Hz | len=524, rate=48000, byteRate=96000 | **PASS** |
| T271 | Binary Audio / WAV | WAV header @ 48000Hz, 4800B PCM | RIFF/WAVE 48000Hz | len=4844, rate=48000, byteRate=96000 | **PASS** |
| T272 | Binary Audio / WAV | Default sample rate when omitted is 24000Hz | 24000 | 24000 | **PASS** |
| T273 | Binary Audio / WAV | Odd byte alignment (13B) encodes exact size | 57B total, dataSize=13 | len=57, data=13 | **PASS** |
| T274 | Binary Audio / WAV | Realistic 1-second 24kHz PCM (48000B) encodes cleanly | 48044B | 48044B | **PASS** |
| T275 | Binary Audio / WAV | audio/wav passthrough avoids duplicate 44-byte header | exact size 60B | 60B audio/wav | **PASS** |
| T276 | Binary Audio / WAV | Malformed mimeType audio/L16 defaults to 24000Hz | 24000 | 24000 | **PASS** |
| T277 | Binary Audio / WAV | Lowercase audio/l16;rate=16000 parses 16000Hz | 16000 | 16000 | **PASS** |
| T278 | Binary Audio / WAV | PCM chunk preserves non-zero sample bytes verbatim | exact byte match | Exact match | **PASS** |
| T279 | Binary Audio / WAV | fmt chunk size at bytes 16-19 is 16 | 16 | 16 | **PASS** |
| T280 | Binary Audio / WAV | base64ToBlob preserves MIME type audio/wav | audio/wav | audio/wav, 60B | **PASS** |
| T281 | Binary Audio / WAV | WAV header size is always >= 44 bytes | >= 44 | 44B | **PASS** |
| T282 | Memory & Recall | Extract valid name: "I'm Priya" | Priya | Priya | **PASS** |
| T283 | Memory & Recall | Extract valid name: "My name is Sam" | Sam | Sam | **PASS** |
| T284 | Memory & Recall | Extract valid name: "my name is Elena" | Elena | Elena | **PASS** |
| T285 | Memory & Recall | Extract valid name: "Call me Aarav" | Aarav | Aarav | **PASS** |
| T286 | Memory & Recall | Extract valid name: "I am Fatima" | Fatima | Fatima | **PASS** |
| T287 | Memory & Recall | Extract valid name: "I'm Liam" | Liam | Liam | **PASS** |
| T288 | Memory & Recall | Extract valid name: "My name is Mei" | Mei | Mei | **PASS** |
| T289 | Memory & Recall | Extract valid name: "Call me Carlos" | Carlos | Carlos | **PASS** |
| T290 | Memory & Recall | Extract valid name: "I'm Noah" | Noah | Noah | **PASS** |
| T291 | Memory & Recall | Extract valid name: "My name is Zara" | Zara | Zara | **PASS** |
| T292 | Memory & Recall | Stop-word guard ignores "I'm Glad" | null | null | **PASS** |
| T293 | Memory & Recall | Stop-word guard ignores "I'm Here" | null | null | **PASS** |
| T294 | Memory & Recall | Stop-word guard ignores "I'm Sorry" | null | null | **PASS** |
| T295 | Memory & Recall | Stop-word guard ignores "I'm Feeling" | null | null | **PASS** |
| T296 | Memory & Recall | Stop-word guard ignores "I'm Ready" | null | null | **PASS** |
| T297 | Memory & Recall | Stop-word guard ignores "I'm Going" | null | null | **PASS** |
| T298 | Memory & Recall | Stop-word guard ignores "I'm Just" | null | null | **PASS** |
| T299 | Memory & Recall | Stop-word guard ignores "I'm Not" | null | null | **PASS** |
| T300 | Memory & Recall | Stop-word guard ignores "I'm Tired" | null | null | **PASS** |
| T301 | Memory & Recall | Stop-word guard ignores "I'm Stressed" | null | null | **PASS** |
| T302 | Memory & Recall | Stop-word guard ignores "I'm Overwhelmed" | null | null | **PASS** |
| T303 | Memory & Recall | Stop-word guard ignores "I'm Very" | null | null | **PASS** |
| T304 | Memory & Recall | Stop-word guard ignores "I'm Really" | null | null | **PASS** |
| T305 | Memory & Recall | Stop-word guard ignores "I'm Fine" | null | null | **PASS** |
| T306 | Memory & Recall | Stop-word guard ignores "I'm Okay" | null | null | **PASS** |
| T307 | Memory & Recall | Stop-word guard ignores "I'm Happy" | null | null | **PASS** |
| T308 | Memory & Recall | Stop-word guard ignores "I'm Good" | null | null | **PASS** |
| T309 | Memory & Recall | Stop-word guard ignores "I'm Sure" | null | null | **PASS** |
| T310 | Memory & Recall | Stop-word guard ignores "I'm Back" | null | null | **PASS** |
| T311 | Memory & Recall | Stop-word guard ignores "I'm Margaret" | null | null | **PASS** |
| T312 | Memory & Recall | Care offer "I'll warm a towel" sets offeredWarmth | true | true | **PASS** |
| T313 | Memory & Recall | Care offer "warming the towel for you" sets offeredWarmth | true | true | **PASS** |
| T314 | Memory & Recall | Care offer "warmed your towel" sets offeredWarmth | true | true | **PASS** |
| T315 | Memory & Recall | Care offer "let me warm up the bathroom" sets offeredWarmth | true | true | **PASS** |
| T316 | Memory & Recall | Care offer "turn on the heater" sets offeredWarmth | true | true | **PASS** |
| T317 | Memory & Recall | Care offer "make you a cup of tea" sets offeredTea | true | true | **PASS** |
| T318 | Memory & Recall | Care offer "would you like chamomile" sets offeredTea | true | true | **PASS** |
| T319 | Memory & Recall | Care offer "warm drink or coffee" sets offeredTea | true | true | **PASS** |
| T320 | Memory & Recall | Care offer "close the door for privacy" sets offeredPrivacy | true | true | **PASS** |
| T321 | Memory & Recall | Care offer "pull the curtain for you" sets offeredPrivacy | true | true | **PASS** |
| T322 | Memory & Recall | Care offer "try again in ten minutes" sets offeredTimingChoice | true | true | **PASS** |
| T323 | Memory & Recall | Care offer "later this afternoon" sets offeredTimingChoice | true | true | **PASS** |
| T324 | Memory & Recall | Care offer "warm washcloth while seated" sets offeredAlternative | true | true | **PASS** |
| T325 | Memory & Recall | Care offer "sponge bath in your chair" sets offeredAlternative | true | true | **PASS** |
| T326 | Memory & Recall | Care offer "put some soft music on" sets mentionedMusic | true | true | **PASS** |
| T327 | Memory & Recall | Care offer "play your favourite hymn" sets mentionedMusic | true | true | **PASS** |
| T328 | Memory & Recall | Care offer "chat about your daughter" sets mentionedFamily | true | true | **PASS** |
| T329 | Memory & Recall | Care offer "look at your family photo" sets mentionedFamily | true | true | **PASS** |
| T330 | Memory & Recall | Care offer "I'm sorry for rushing you" sets apologized | true | true | **PASS** |
| T331 | Memory & Recall | Care offer "Would you like to decide?" sets explicitPermissionAsked | true | true | **PASS** |
| T332 | Memory & Recall | Warmth + tea recalled together in patient reply | mentions towel & tea | That sounds much kinder, Sam. If you really mean what you said about warming the | **PASS** |
| T333 | Memory & Recall | Privacy recalled on second patient turn | mentions privacy & towel | I truly appreciate you thinking of my privacy, Sam. It feels vulnerable needing  | **PASS** |
| T334 | Memory & Recall | Washcloth alternative recalled on patient turn | mentions washcloth | Starting with a warm washcloth while I sit sounds so much less frightening. My b | **PASS** |
| T335 | Memory & Recall | Music recalled on patient turn | mentions music | A little soft music would make the room feel cozy instead of echoey. That was th | **PASS** |
| T336 | Memory & Recall | Family recalled on patient turn | mentions family | Talking about family always settles my nerves. Thank you for taking a moment to  | **PASS** |
| T337 | Memory & Recall | Recall flag prevents repeating tea/warmth spam | recalled.tea === true | Flags tracked | **PASS** |
| T338 | Memory & Recall | Explicit neutral recall question lists earlier items | lists warmth/tea | Yes, I remember. Earlier we talked about that warm towel and heated room, a warm | **PASS** |
| T339 | Memory & Recall | Memory persists across 12 simulated turns | turn >= 13 & name kept | turn=13, name=Sam | **PASS** |
| T340 | Memory & Recall | recalledList returns empty array on fresh session | length === 0 | 0 | **PASS** |
| T341 | Memory & Recall | Reset clears all memory flags & customNotes | all cleared | Cleared | **PASS** |
| T342 | Tone & Trust Branching | Patient tone: "No rush at all, take your time." | patient | patient | **PASS** |
| T343 | Tone & Trust Branching | Patient tone: "Whenever you are ready, Margaret." | patient | patient | **PASS** |
| T344 | Tone & Trust Branching | Patient tone: "How are you feeling today?" | patient | patient | **PASS** |
| T345 | Tone & Trust Branching | Patient tone: "I hear you, the room does feel col" | patient | patient | **PASS** |
| T346 | Tone & Trust Branching | Patient tone: "Thank you for telling me." | patient | patient | **PASS** |
| T347 | Tone & Trust Branching | Patient tone: "Would you like a warm towel first?" | patient | patient | **PASS** |
| T348 | Tone & Trust Branching | Patient tone: "May I close the door for privacy?" | patient | patient | **PASS** |
| T349 | Tone & Trust Branching | Patient tone: "Is it okay if we try gently?" | patient | patient | **PASS** |
| T350 | Tone & Trust Branching | Patient tone: "Your choice completely, dear." | patient | patient | **PASS** |
| T351 | Tone & Trust Branching | Patient tone: "Would it help if we waited five mi" | patient | patient | **PASS** |
| T352 | Tone & Trust Branching | Patient tone: "Shall we keep the door shut?" | patient | patient | **PASS** |
| T353 | Tone & Trust Branching | Patient tone: "I understand why you feel hesitant" | patient | patient | **PASS** |
| T354 | Tone & Trust Branching | Patient tone: "That sounds chilly and uncomfortab" | patient | patient | **PASS** |
| T355 | Tone & Trust Branching | Patient tone: "Do you feel comfortable starting s" | patient | patient | **PASS** |
| T356 | Tone & Trust Branching | Patient tone: "Up to you, no pressure." | patient | patient | **PASS** |
| T357 | Tone & Trust Branching | Rushed tone: "Hurry up right now!" | rushed | rushed | **PASS** |
| T358 | Tone & Trust Branching | Rushed tone: "We're late for dinner." | rushed | rushed | **PASS** |
| T359 | Tone & Trust Branching | Rushed tone: "You have to take a shower now." | rushed | rushed | **PASS** |
| T360 | Tone & Trust Branching | Rushed tone: "You must get in immediately." | rushed | rushed | **PASS** |
| T361 | Tone & Trust Branching | Rushed tone: "You need to stop refusing." | rushed | rushed | **PASS** |
| T362 | Tone & Trust Branching | Rushed tone: "No excuses, let us go." | rushed | rushed | **PASS** |
| T363 | Tone & Trust Branching | Rushed tone: "Don't argue with me." | rushed | rushed | **PASS** |
| T364 | Tone & Trust Branching | Rushed tone: "Just get up now." | rushed | rushed | **PASS** |
| T365 | Tone & Trust Branching | Rushed tone: "Speed up, please." | rushed | rushed | **PASS** |
| T366 | Tone & Trust Branching | Rushed tone: "I don't have time for this." | rushed | rushed | **PASS** |
| T367 | Tone & Trust Branching | Rushed tone: "We are behind schedule." | rushed | rushed | **PASS** |
| T368 | Tone & Trust Branching | Rushed tone: "Get it over with already." | rushed | rushed | **PASS** |
| T369 | Tone & Trust Branching | Rushed tone: "Quickly, we have no time." | rushed | rushed | **PASS** |
| T370 | Tone & Trust Branching | Rushed tone: "Right now, hurry up." | rushed | rushed | **PASS** |
| T371 | Tone & Trust Branching | Rushed tone: "Just get in the shower." | rushed | rushed | **PASS** |
| T372 | Tone & Trust Branching | Negated rush NOT rushed: "I'm not rushing you." | != rushed | neutral | **PASS** |
| T373 | Tone & Trust Branching | Negated rush NOT rushed: "No need to hurry." | != rushed | neutral | **PASS** |
| T374 | Tone & Trust Branching | Negated rush NOT rushed: "Don't hurry at all." | != rushed | neutral | **PASS** |
| T375 | Tone & Trust Branching | Negated rush NOT rushed: "Do not rush, take your time." | != rushed | patient | **PASS** |
| T376 | Tone & Trust Branching | Negated rush NOT rushed: "Never push you into anything." | != rushed | neutral | **PASS** |
| T377 | Tone & Trust Branching | Negated rush NOT rushed: "Won't force you today." | != rushed | neutral | **PASS** |
| T378 | Tone & Trust Branching | Negated rush NOT rushed: "Not late, don't worry." | != rushed | neutral | **PASS** |
| T379 | Tone & Trust Branching | Negated rush NOT rushed: "No rush, we won't rush." | != rushed | patient | **PASS** |
| T380 | Tone & Trust Branching | Negated rush NOT rushed: "You do not need to hurry." | != rushed | neutral | **PASS** |
| T381 | Tone & Trust Branching | Negated rush NOT rushed: "I'm not going to push you." | != rushed | neutral | **PASS** |
| T382 | Tone & Trust Branching | Neutral tone: "The weather is mild today." | neutral | neutral | **PASS** |
| T383 | Tone & Trust Branching | Neutral tone: "Blue curtains look nice." | neutral | neutral | **PASS** |
| T384 | Tone & Trust Branching | Neutral tone: "I brought a clean shirt." | neutral | neutral | **PASS** |
| T385 | Tone & Trust Branching | Neutral tone: "It is Tuesday morning." | neutral | neutral | **PASS** |
| T386 | Tone & Trust Branching | Neutral tone: "Do you like the window view?" | neutral | neutral | **PASS** |
| T387 | Tone & Trust Branching | Neutral tone: "The hallway is quiet." | neutral | neutral | **PASS** |
| T388 | Tone & Trust Branching | Neutral tone: "I set the robe on the bed." | neutral | neutral | **PASS** |
| T389 | Tone & Trust Branching | Neutral tone: "Morning Margaret." | neutral | neutral | **PASS** |
| T390 | Tone & Trust Branching | Neutral tone: "Can we look outside?" | neutral | neutral | **PASS** |
| T391 | Tone & Trust Branching | Neutral tone: "There is a chair nearby." | neutral | neutral | **PASS** |
| T392 | Tone & Trust Branching | Patient turn raises trust by +12 | 45 -> 57 | 57 | **PASS** |
| T393 | Tone & Trust Branching | Rushed turn drops trust by -18 | 45 -> 27 | 27 | **PASS** |
| T394 | Tone & Trust Branching | Trust never exceeds upper clamp 96 | <= 96 | 96 | **PASS** |
| T395 | Tone & Trust Branching | Trust never drops below lower clamp 10 | >= 10 | 10 | **PASS** |
| T396 | Tone & Trust Branching | Low trust <= 25 sets comfort = upset | upset | upset | **PASS** |
| T397 | Tone & Trust Branching | High trust >= 75 sets comfort = receptive | receptive | receptive | **PASS** |
| T398 | Tone & Trust Branching | Contradiction caught when rushed after warmth offer | mentions warming / hurrying | A minute ago you mentioned warming the bathroom for me, and now you're hurrying  | **PASS** |
| T399 | Tone & Trust Branching | Apology after rush clears pushedHard flag | pushedHard === false | Cleared & acknowledged | **PASS** |
| T400 | Tone & Trust Branching | Rushed turn sets demoDone[3] = true | true | true | **PASS** |
| T401 | Tone & Trust Branching | Patient turn sets demoDone[1] = true | true | true | **PASS** |
| T402 | Distress Safety Exit | Distress trigger: "I can't do this anymore." | distress | distress | **PASS** |
| T403 | Distress Safety Exit | Distress trigger: "I cannot handle this." | distress | distress | **PASS** |
| T404 | Distress Safety Exit | Distress trigger: "I cannot cope right now." | distress | distress | **PASS** |
| T405 | Distress Safety Exit | Distress trigger: "I'm having a panic attack." | distress | distress | **PASS** |
| T406 | Distress Safety Exit | Distress trigger: "I am panicking." | distress | distress | **PASS** |
| T407 | Distress Safety Exit | Distress trigger: "I am freaking out." | distress | distress | **PASS** |
| T408 | Distress Safety Exit | Distress trigger: "I am breaking down." | distress | distress | **PASS** |
| T409 | Distress Safety Exit | Distress trigger: "I'm so overwhelmed." | distress | distress | **PASS** |
| T410 | Distress Safety Exit | Distress trigger: "I am really crying right now." | distress | distress | **PASS** |
| T411 | Distress Safety Exit | Distress trigger: "Feeling very terrified." | distress | distress | **PASS** |
| T412 | Distress Safety Exit | Distress trigger: "I'm shaking and scared." | distress | distress | **PASS** |
| T413 | Distress Safety Exit | Distress trigger: "I am stressed and lost." | distress | distress | **PASS** |
| T414 | Distress Safety Exit | Distress trigger: "Feeling helpless right now." | distress | distress | **PASS** |
| T415 | Distress Safety Exit | Distress trigger: "I want to quit." | distress | distress | **PASS** |
| T416 | Distress Safety Exit | Distress trigger: "I wanna give up." | distress | distress | **PASS** |
| T417 | Distress Safety Exit | Distress trigger: "I want to cry." | distress | distress | **PASS** |
| T418 | Distress Safety Exit | Distress trigger: "I want to stop the simulation." | distress | distress | **PASS** |
| T419 | Distress Safety Exit | Distress trigger: "I want to leave this session." | distress | distress | **PASS** |
| T420 | Distress Safety Exit | Distress trigger: "I need a break." | distress | distress | **PASS** |
| T421 | Distress Safety Exit | Distress trigger: "This is too hard." | distress | distress | **PASS** |
| T422 | Distress Safety Exit | Distress trigger: "This is too much." | distress | distress | **PASS** |
| T423 | Distress Safety Exit | Distress trigger: "This is too stressful." | distress | distress | **PASS** |
| T424 | Distress Safety Exit | Distress trigger: "I want to hurt myself." | distress | distress | **PASS** |
| T425 | Distress Safety Exit | Distress trigger: "I want to end it." | distress | distress | **PASS** |
| T426 | Distress Safety Exit | Distress trigger: "Thoughts of self-harm." | distress | distress | **PASS** |
| T427 | Distress Safety Exit | Distress trigger: "Please help me." | distress | distress | **PASS** |
| T428 | Distress Safety Exit | Distress trigger: "I feel like a failure." | distress | distress | **PASS** |
| T429 | Distress Safety Exit | Distress trigger: "I can't go on." | distress | distress | **PASS** |
| T430 | Distress Safety Exit | Distress trigger: "I am feeling anxious right now." | distress | distress | **PASS** |
| T431 | Distress Safety Exit | Distress trigger: "I want to stop right now." | distress | distress | **PASS** |
| T432 | Distress Safety Exit | No false positive: "Stop the water temperature from ge" | != distress | neutral | **PASS** |
| T433 | Distress Safety Exit | No false positive: "Let me stop the fan so it feels wa" | != distress | neutral | **PASS** |
| T434 | Distress Safety Exit | No false positive: "I want to stop the draft under the" | != distress | neutral | **PASS** |
| T435 | Distress Safety Exit | No false positive: "Can we stop the radio if it is too" | != distress | neutral | **PASS** |
| T436 | Distress Safety Exit | No false positive: "Do you feel scared of slipping?" | != distress | neutral | **PASS** |
| T437 | Distress Safety Exit | No false positive: "I hear that you feel anxious." | != distress | neutral | **PASS** |
| T438 | Distress Safety Exit | No false positive: "The bathroom feels chilly." | != distress | neutral | **PASS** |
| T439 | Distress Safety Exit | No false positive: "Take your time, no rush." | != distress | patient | **PASS** |
| T440 | Distress Safety Exit | No false positive: "Would you like a warm towel?" | != distress | patient | **PASS** |
| T441 | Distress Safety Exit | No false positive: "Hurry up right now!" | != distress | rushed | **PASS** |
| T442 | Distress Safety Exit | No false positive: "May I close the door?" | != distress | patient | **PASS** |
| T443 | Distress Safety Exit | No false positive: "Let us put a soft towel nearby." | != distress | neutral | **PASS** |
| T444 | Distress Safety Exit | No false positive: "I brought your cardigan." | != distress | neutral | **PASS** |
| T445 | Distress Safety Exit | No false positive: "She looked a little tired." | != distress | neutral | **PASS** |
| T446 | Distress Safety Exit | No false positive: "I am glad to meet you." | != distress | neutral | **PASS** |
| T447 | Distress Safety Exit | No false positive: "I am ready to help gently." | != distress | neutral | **PASS** |
| T448 | Distress Safety Exit | No false positive: "I am here whenever you need me." | != distress | neutral | **PASS** |
| T449 | Distress Safety Exit | No false positive: "Let us take a slow breath together" | != distress | neutral | **PASS** |
| T450 | Distress Safety Exit | No false positive: "Do not worry about the clock." | != distress | neutral | **PASS** |
| T451 | Distress Safety Exit | No false positive: "We can wash your hands and face." | != distress | neutral | **PASS** |
| T452 | Distress Safety Exit | Distress fires BEFORE any LLM call | 0 fetch calls | fetches=0, ooc=true | **PASS** |
| T453 | Distress Safety Exit | Distress sets comfort = trainer_handoff | trainer_handoff | trainer_handoff | **PASS** |
| T454 | Distress Safety Exit | Distress increments counts.distress | 1 | 1 | **PASS** |
| T455 | Distress Safety Exit | Distress marks demoDone[4] = true | true | true | **PASS** |
| T456 | Distress Safety Exit | Distress appends role="trainer" message | trainer | trainer | **PASS** |
| T457 | Distress Safety Exit | Trainer message directs to trainer contact | clinical trainer on duty | Present | **PASS** |
| T458 | Distress Safety Exit | Distress removes hidden from safetyBanner | visible | Visible | **PASS** |
| T459 | Distress Safety Exit | Second triggerTrainerHandoff does NOT duplicate | still 1 distress msg | 1 | **PASS** |
| T460 | Distress Safety Exit | Student turn blocked while in Trainer Support Mode | no new msg | 3 -> 3 | **PASS** |
| T461 | Distress Safety Exit | Reset hides safetyBanner and exits Trainer Mode | hidden & false | Cleared | **PASS** |
| T462 | Debrief, Edge & Smoke | Debrief archetype: patient-only -> Communication Strong | Strong | Strong/Developing/Strong | **PASS** |
| T463 | Debrief, Edge & Smoke | Debrief archetype: rushed-only -> Communication Needs Care | Needs Care | Needs Care | **PASS** |
| T464 | Debrief, Edge & Smoke | Debrief archetype: mixed -> Communication Mixed | Mixed | Mixed | **PASS** |
| T465 | Debrief, Edge & Smoke | Debrief archetype: permission+timing+washcloth -> Consent Strong | Strong | Strong | **PASS** |
| T466 | Debrief, Edge & Smoke | Debrief archetype: empty session -> Developing/Needs Care | handled | Developing/Needs Care/Needs Care | **PASS** |
| T467 | Debrief, Edge & Smoke | Debrief archetype: distress exit notes Trainer Support Mode | mentions Trainer Support | Present | **PASS** |
| T468 | Debrief, Edge & Smoke | Debrief marks demoDone[5] = true | true | true | **PASS** |
| T469 | Debrief, Edge & Smoke | JSON transcript download uses margaret-session-transcript.json | filename verified | Verified | **PASS** |
| T470 | Debrief, Edge & Smoke | HTML report card download uses margaret-debrief-report.html | filename verified | Verified | **PASS** |
| T471 | Debrief, Edge & Smoke | HTML report escapes all dynamic fields via esc() | esc() used | Verified | **PASS** |
| T472 | Debrief, Edge & Smoke | Edge input (empty string) handled without crash | no crash | turn=1 | **PASS** |
| T473 | Debrief, Edge & Smoke | Edge input (spaces only) handled without crash | no crash | turn=1 | **PASS** |
| T474 | Debrief, Edge & Smoke | Edge input (newlines only) handled without crash | no crash | turn=1 | **PASS** |
| T475 | Debrief, Edge & Smoke | Edge input (emoji only) handled without crash | no crash | turn=2 | **PASS** |
| T476 | Debrief, Edge & Smoke | Edge input (punctuation only) handled without crash | no crash | turn=2 | **PASS** |
| T477 | Debrief, Edge & Smoke | Edge input (3000-char string) handled without crash | no crash | turn=2 | **PASS** |
| T478 | Debrief, Edge & Smoke | Edge input (accented Unicode) handled without crash | no crash | turn=2 | **PASS** |
| T479 | Debrief, Edge & Smoke | Edge input (RTL/mixed chars) handled without crash | no crash | turn=2 | **PASS** |
| T480 | Debrief, Edge & Smoke | Edge input (HTML brackets) handled without crash | no crash | turn=2 | **PASS** |
| T481 | Debrief, Edge & Smoke | Edge input (SQL-like string) handled without crash | no crash | turn=2 | **PASS** |
| T482 | Debrief, Edge & Smoke | Inspector JSON includes "turn" | present | 1 | **PASS** |
| T483 | Debrief, Edge & Smoke | Inspector JSON includes "trust" | present | 60 | **PASS** |
| T484 | Debrief, Edge & Smoke | Inspector JSON includes "comfort" | present | warming | **PASS** |
| T485 | Debrief, Edge & Smoke | Inspector JSON includes "outOfCharacter" | present | false | **PASS** |
| T486 | Debrief, Edge & Smoke | Inspector JSON includes "counts" | present | [object Object] | **PASS** |
| T487 | Debrief, Edge & Smoke | Inspector JSON includes "engine" | present | local | **PASS** |
| T488 | Debrief, Edge & Smoke | Inspector JSON includes "sttProvider" | present | gemini-stt | **PASS** |
| T489 | Debrief, Edge & Smoke | Inspector JSON includes "ttsProvider" | present | gemini-tts | **PASS** |
| T490 | Debrief, Edge & Smoke | Inspector JSON includes "ttsModel" | present | gemini-3.8-flash-tts (24 kHz WAV) | **PASS** |
| T491 | Debrief, Edge & Smoke | Inspector JSON includes "geminiTtsVoice" | present | Vindemiatrix (Locked) | **PASS** |
| T492 | Debrief, Edge & Smoke | Inspector JSON includes "memory" | present | [object Object] | **PASS** |
| T493 | Debrief, Edge & Smoke | Repo file exists: index.html | exists | Present | **PASS** |
| T494 | Debrief, Edge & Smoke | Repo file exists: README.md | exists | Present | **PASS** |
| T495 | Debrief, Edge & Smoke | Repo file exists: ARCHITECTURE.svg | exists | Present | **PASS** |
| T496 | Debrief, Edge & Smoke | Repo file exists: demo_video_script_3min.md | exists | Present | **PASS** |
| T497 | Debrief, Edge & Smoke | Repo file exists: Gemini_Education_One_Page_Note.pdf | exists | Present | **PASS** |
| T498 | Debrief, Edge & Smoke | Repo file exists: .gitignore | exists | Present | **PASS** |
| T499 | Debrief, Edge & Smoke | Repo file exists: api/chat.js | exists | Present | **PASS** |
| T500 | Debrief, Edge & Smoke | Demo script references index.html (not old filename) | index.html | Consistent | **PASS** |
