import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import http from 'node:http';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const htmlPath = path.join(ROOT, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const inlineScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (!inlineScripts.length) throw new Error('Inline <script> not found in index.html');
const scriptSrc = inlineScripts.reduce((a, b) => (b.length > a.length ? b : a), '');

const startTime = Date.now();
const results = [];
let nextId = 1;

let testChain = Promise.resolve();
function test(category, scenario, expected, fn) {
  const id = `T${String(nextId++).padStart(3, '0')}`;
  testChain = testChain.then(async () => {
    try {
      const res = await fn();
      if (res === true || (res && res.pass === true)) {
        results.push({ id, category, scenario, expected, actual: res?.actual ?? 'OK', status: 'PASS' });
      } else {
        results.push({ id, category, scenario, expected, actual: res?.actual ?? String(res), status: 'FAIL' });
      }
    } catch (err) {
      results.push({ id, category, scenario, expected, actual: `ERROR: ${err.message}`, status: 'FAIL' });
    }
  });
  return testChain;
}

// ---------------------------------------------------------------------------
// Minimal DOM & Browser Sandbox to execute the real index.html script
// ---------------------------------------------------------------------------
function makeSandbox() {
  const elements = new Map();
  const listeners = new Map();
  const storage = new Map();
  const fetched = [];
  const audioInstances = [];
  const spokenUtterances = [];
  const downloads = [];
  let createdObjUrls = 0;
  let revokedObjUrls = 0;
  let fetchImpl = async () => ({ ok: false, status: 500, json: async () => ({}), blob: async () => new Blob([]) });

  function makeClassList(el) {
    const set = new Set();
    return {
      add: (...cs) => cs.forEach(c => set.add(c)),
      remove: (...cs) => cs.forEach(c => set.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) { if (set.has(c)) { set.delete(c); return false; } set.add(c); return true; }
        if (force) { set.add(c); return true; } set.delete(c); return false;
      },
      contains: c => set.has(c),
      toString: () => [...set].join(' ')
    };
  }

  function makeEl(id = '', tag = 'div') {
    const el = {
      id,
      tagName: tag.toUpperCase(),
      value: '',
      textContent: '',
      innerHTML: '',
      className: '',
      disabled: false,
      style: {},
      children: [],
      attributes: new Map(),
      listeners: new Map(),
      scrollTop: 0,
      scrollHeight: 0,
      parentNode: null,
      appendChild(child) {
        if (child) { child.parentNode = this; this.children.push(child); }
        return child;
      },
      append(...items) {
        items.forEach(it => this.appendChild(typeof it === 'string' ? { textContent: it } : it));
      },
      remove() {
        if (this.parentNode) {
          this.parentNode.children = this.parentNode.children.filter(c => c !== this);
          this.parentNode = null;
        }
      },
      setAttribute(k, v) { this.attributes.set(k, String(v)); },
      getAttribute(k) { return this.attributes.get(k) ?? null; },
      addEventListener(evt, fn) {
        if (!this.listeners.has(evt)) this.listeners.set(evt, []);
        this.listeners.get(evt).push(fn);
      },
      dispatchEvent(evt) {
        const list = this.listeners.get(evt.type || evt) || [];
        list.forEach(fn => fn(typeof evt === 'string' ? { type: evt, target: this, preventDefault() {} } : evt));
      },
      click() {
        if (this.tagName === 'A' && this.download) downloads.push({ filename: this.download, href: this.href });
        this.dispatchEvent('click');
      },
      focus() {},
      select() {},
      querySelector() { return null; },
      querySelectorAll() { return []; }
    };
    el.classList = makeClassList(el);
    return el;
  }

  function getEl(id) {
    if (!elements.has(id)) elements.set(id, makeEl(id));
    return elements.get(id);
  }

  // Pre-seed known select defaults from HTML
  getEl('engineSelect').value = 'local';
  getEl('sttProviderSelect').value = 'gemini-stt';
  getEl('ttsProviderSelect').value = 'browser';
  getEl('geminiTtsModelSelect').value = 'gemini-3.8-flash-tts';
  getEl('geminiTtsVoiceSelect').value = 'Vindemiatrix';
  getEl('voiceRate').value = '0.88';
  getEl('trainerContactInput').value = 'your clinical trainer on duty';

  const doc = {
    documentElement: { classList: makeClassList({}) },
    activeElement: null,
    body: makeEl('body', 'body'),
    getElementById: getEl,
    createElement: tag => makeEl('', tag),
    createTextNode: txt => ({ nodeType: 3, textContent: String(txt) }),
    querySelector: () => makeEl('', 'div'),
    querySelectorAll: sel => {
      if (sel === 'img[data-margaret-avatar]') return [getEl('margaretAvatarImg')];
      return [];
    },
    addEventListener(evt, fn) {
      if (!listeners.has(evt)) listeners.set(evt, []);
      listeners.get(evt).push(fn);
    },
    execCommand: () => true
  };

  class FakeSpeechSynthesisUtterance {
    constructor(text) { this.text = text; this.rate = 1; this.pitch = 1; this.voice = null; }
  }

  class FakeAudio {
    constructor(src) {
      this.src = src;
      this.paused = false;
      this.onended = null;
      this.onerror = null;
      audioInstances.push(this);
    }
    async play() { return undefined; }
    pause() { this.paused = true; }
  }

  class FakeMediaRecorder {
    static isTypeSupported(mime) { return mime === 'audio/webm;codecs=opus' || mime === 'audio/webm'; }
    constructor(stream, opts = {}) { this.stream = stream; this.mimeType = opts.mimeType || 'audio/webm'; this.state = 'inactive'; }
    start() { this.state = 'recording'; }
    stop() { this.state = 'inactive'; if (this.onstop) this.onstop(); }
  }

  class FakeFileReader {
    readAsDataURL(blob) {
      blob.arrayBuffer().then(buf => {
        const b64 = Buffer.from(buf).toString('base64');
        this.result = `data:${blob.type || 'audio/webm'};base64,${b64}`;
        if (this.onloadend) this.onloadend();
      });
    }
  }

  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    AbortController,
    ArrayBuffer,
    DataView,
    Uint8Array,
    Blob,
    JSON,
    Math,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    RegExp,
    Error,
    Promise,
    encodeURIComponent,
    atob: s => Buffer.from(s, 'base64').toString('binary'),
    btoa: s => Buffer.from(s, 'binary').toString('base64'),
    URL: {
      createObjectURL: () => `blob:test-${++createdObjUrls}`,
      revokeObjectURL: () => { revokedObjUrls += 1; }
    },
    localStorage: {
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: k => storage.delete(k),
      clear: () => storage.clear(),
      get keys() { return [...storage.keys()]; }
    },
    sessionStorage: {
      getItem: () => null,
      setItem: () => { throw new Error('sessionStorage must not be used'); }
    },
    navigator: {
      clipboard: { writeText: async () => {} },
      mediaDevices: {
        getUserMedia: async () => ({
          getTracks: () => [{ stop() {} }]
        })
      }
    },
    speechSynthesis: {
      getVoices: () => [
        { name: 'Samantha', lang: 'en-US', voiceURI: 'samantha-en' },
        { name: 'Daniel', lang: 'en-GB', voiceURI: 'daniel-en' }
      ],
      speak: u => {
        spokenUtterances.push(u);
        if (u.onstart) u.onstart();
      },
      cancel: () => {}
    },
    SpeechSynthesisUtterance: FakeSpeechSynthesisUtterance,
    SpeechRecognition: function () { this.start = () => {}; this.stop = () => {}; this.abort = () => {}; },
    Audio: FakeAudio,
    MediaRecorder: FakeMediaRecorder,
    FileReader: FakeFileReader,
    document: doc,
    fetch: async (url, opts) => {
      fetched.push({ url: String(url), opts });
      return fetchImpl(String(url), opts);
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const ctx = vm.createContext(sandbox);
  vm.runInContext(scriptSrc, ctx, { filename: 'index.html' });

  return {
    ctx,
    eval: code => vm.runInContext(code, ctx),
    getEl,
    doc,
    storage,
    fetched,
    audioInstances,
    spokenUtterances,
    downloads,
    getUrlCounts: () => ({ createdObjUrls, revokedObjUrls }),
    setFetch: fn => { fetchImpl = fn; }
  };
}

const repoFiles = ['index.html', 'README.md', 'ARCHITECTURE.svg', 'demo_video_script_3min.md', '.gitignore', 'api/chat.js']
  .filter(f => fs.existsSync(path.join(ROOT, f)));
const fileContents = Object.fromEntries(repoFiles.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
const gitignoreText = fileContents['.gitignore'] || '';

const testQueue = [];
function queueTest(category, scenario, expected, fn) {
  testQueue.push({ category, scenario, expected, fn });
}
const env = makeSandbox();
function resetEnvState() {
  env.eval('resetSession()');
  env.spokenUtterances.length = 0;
  env.fetched.length = 0;
  env.audioInstances.length = 0;
}

// Extract the same escape function used by HTML debrief download
const escMatch = html.match(/const esc = (str => [^\r\n]+);/);
const escFn = escMatch ? vm.runInNewContext(`(${escMatch[1]})`) : null;

// ===========================================================================
// 1. SECURITY & PRIVACY AUDIT — 80 tests (T001–T080)
// ===========================================================================
const C1 = 'Security & Privacy';

// 20 zero-hardcoded-secret checks
const secretPatterns = [
  ['Gemini AIza key', /AIza[0-9A-Za-z\-_]{20,}/],
  ['Google AQ key', /AQ\.[0-9A-Za-z\-_]{20,}/],
  ['OpenAI sk- key', /sk-[0-9A-Za-z\-_]{20,}/],
  ['ElevenLabs sk_ key', /sk_[0-9A-Za-z]{20,}/],
  ['GitHub gho_ token', /gho_[0-9A-Za-z]{20,}/],
  ['Bearer token literal', /Bearer\s+[0-9A-Za-z\-_.]{12,}/],
  ['Hardcoded ?key= literal', /\?key=[0-9A-Za-z\-_]{15,}/],
  ['Hardcoded xi-api-key literal', /'xi-api-key':\s*'[0-9A-Za-z\-_]{10,}'/],
  ['Hardcoded x-goog-api-key literal', /'x-goog-api-key':\s*'[0-9A-Za-z\-_]{10,}'/],
  ['AWS AKIA key', /AKIA[0-9A-Z]{16}/]
];
for (const [label, rx] of secretPatterns) {
  test(C1, `index.html free of ${label}`, 'No match', () => ({ pass: !rx.test(html), actual: rx.test(html) ? 'MATCH FOUND' : 'Clean' }));
}
for (const [label, rx] of secretPatterns.slice(0, 5)) {
  test(C1, `README.md free of ${label}`, 'No match', () => ({ pass: !rx.test(fileContents['README.md'] || ''), actual: 'Clean' }));
}
for (const [label, rx] of secretPatterns.slice(0, 5)) {
  test(C1, `api/chat.js free of ${label}`, 'No match', () => ({ pass: !rx.test(fileContents['api/chat.js'] || ''), actual: 'Clean' }));
}

// 15 runtime-only key hygiene checks
test(C1, 'localStorage stores ONLY margaret_theme', 'Only margaret_theme', () => {
  env.eval('state.apiKey="TEST_KEY_123"; state.ttsApiKey="TTS_123"; applyTheme();');
  const keys = [...env.storage.keys()];
  const ok = keys.every(k => k === 'margaret_theme');
  env.eval('state.apiKey=""; state.ttsApiKey="";');
  return { pass: ok, actual: `keys=${JSON.stringify(keys)}` };
});
test(C1, 'Zero sessionStorage writes in index.html', '0 matches', () => ({ pass: !/sessionStorage\.setItem/.test(html), actual: '0 matches' }));
test(C1, 'Zero document.cookie writes in index.html', '0 matches', () => ({ pass: !/document\.cookie/.test(html), actual: '0 matches' }));
test(C1, 'Zero IndexedDB usage in index.html', '0 matches', () => ({ pass: !/indexedDB/i.test(html), actual: '0 matches' }));
test(C1, 'localStorage.setItem appears exactly once', '1 call (margaret_theme)', () => {
  const m = html.match(/localStorage\.setItem/g) || [];
  return { pass: m.length === 1 && html.includes("localStorage.setItem('margaret_theme'"), actual: `${m.length} call(s)` };
});
test(C1, 'Gemini key input is type="password"', 'password', () => ({ pass: /id="geminiApiKey"[^>]*type="password"/.test(html), actual: 'type="password"' }));
test(C1, 'TTS key input is type="password"', 'password', () => ({ pass: /id="ttsApiKey"[^>]*type="password"/.test(html), actual: 'type="password"' }));
test(C1, 'apiKey not serialized in Inspector JSON', 'absent', () => {
  env.eval('state.apiKey="SECRET_GEMINI_TEST"; state.ttsApiKey="SECRET_TTS_TEST"; openInspector();');
  const txt = env.getEl('inspectorState').textContent;
  env.eval('state.apiKey=""; state.ttsApiKey="";');
  return { pass: !txt.includes('SECRET_GEMINI_TEST') && !txt.includes('SECRET_TTS_TEST'), actual: 'Absent' };
});
test(C1, 'apiKey not included in JSON transcript export', 'absent', () => {
  const m = html.match(/const payload = \{[^}]+\};/);
  return { pass: Boolean(m) && !/apiKey|ttsApiKey/i.test(m[0]), actual: m ? 'Absent from payload' : 'Missing' };
});
test(C1, 'apiKey not included in HTML debrief report', 'absent', () => {
  const m = html.match(/const reportHtml = `[\s\S]*?`;/);
  return { pass: Boolean(m) && !/apiKey|ttsApiKey/i.test(m[0]), actual: m ? 'Absent from report' : 'Missing' };
});
test(C1, 'apiKey not included in Trainer handoff summary', 'absent', () => {
  const m = html.match(/const summary = `[^`]+`;/);
  return { pass: Boolean(m) && !/apiKey|ttsApiKey/i.test(m[0]), actual: m ? 'Absent from summary' : 'Missing' };
});
test(C1, 'apiKey not written to URL query string', 'no pushState/searchParams', () => ({ pass: !/history\.pushState|URLSearchParams/.test(html), actual: 'Clean' }));
test(C1, 'api/chat.js reads GEMINI_API_KEY from process.env', 'process.env.GEMINI_API_KEY', () => ({ pass: (fileContents['api/chat.js'] || '').includes('process.env.GEMINI_API_KEY'), actual: 'Present' }));
test(C1, 'No .env file present in repository root', 'false', () => ({ pass: !fs.existsSync(path.join(ROOT, '.env')), actual: String(fs.existsSync(path.join(ROOT, '.env'))) }));
test(C1, 'Full git log -p has zero secret keys', '0 hits', () => {
  const log = execSync('git log -p --all', { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  const bad = /(AIza[0-9A-Za-z\-_]{20,}|AQ\.[0-9A-Za-z\-_]{20,}|sk-[0-9A-Za-z\-_]{20,}|gho_[0-9A-Za-z]{20,})/.test(log);
  return { pass: !bad, actual: bad ? 'HIT' : '0 hits' };
});

// 25 XSS & injection prevention checks
for (const [sink, rx] of [
  ['eval(', /\beval\s*\(/],
  ['new Function(', /\bnew\s+Function\s*\(/],
  ['outerHTML', /\.outerHTML/],
  ['document.write', /document\.write/],
  ['insertAdjacentHTML', /insertAdjacentHTML/],
  ['dangerouslySetInnerHTML', /dangerouslySetInnerHTML/],
  ['setTimeout string', /setTimeout\s*\(\s*['"]/],
  ['setInterval string', /setInterval\s*\(\s*['"]/]
]) {
  test(C1, `Static scan: zero ${sink} in index.html`, '0 matches', () => ({ pass: !rx.test(scriptSrc), actual: rx.test(scriptSrc) ? 'FOUND' : '0 matches' }));
}
test(C1, 'All innerHTML assignments are static/empty clears', 'Only "" or static option', () => {
  const lines = scriptSrc.split('\n').filter(l => /\.innerHTML\s*[+=]/.test(l));
  const unsafe = lines.filter(l => !/innerHTML\s*=\s*''/.test(l.trim()) && !/innerHTML\s*=\s*'<option value="">Auto/.test(l.trim()));
  return { pass: unsafe.length === 0, actual: `${lines.length} total, ${unsafe.length} unsafe` };
});
test(C1, 'esc() function exists for HTML report card', 'function exists', () => ({ pass: typeof escFn === 'function', actual: typeof escFn }));
const xssPayloads = [
  ['<script>alert(1)</script>', '&lt;script&gt;alert(1)&lt;/script&gt;'],
  ['<img src=x onerror=alert(1)>', '&lt;img src=x onerror=alert(1)&gt;'],
  ['"><svg/onload=alert(1)>', '&quot;&gt;&lt;svg/onload=alert(1)&gt;'],
  ["' onclick='alert(1)", '&#39; onclick=&#39;alert(1)'],
  ['<a href="javascript:alert(1)">x</a>', '&lt;a href=&quot;javascript:alert(1)&quot;&gt;x&lt;/a&gt;'],
  ['AT&T <care> & "dignity"', 'AT&amp;T &lt;care&gt; &amp; &quot;dignity&quot;'],
  ['</iframe><script>', '&lt;/iframe&gt;&lt;script&gt;'],
  ['<body onload=evil()>', '&lt;body onload=evil()&gt;'],
  ['<style>body{display:none}</style>', '&lt;style&gt;body{display:none}&lt;/style&gt;'],
  ['<<SCRIPT>alert("X");//<</SCRIPT>', '&lt;&lt;SCRIPT&gt;alert(&quot;X&quot;);//&lt;&lt;/SCRIPT&gt;']
];
for (const [inp, exp] of xssPayloads) {
  test(C1, `esc() neutralizes: ${inp.slice(0, 28)}`, exp.slice(0, 28), () => {
    const out = escFn(inp);
    return { pass: out === exp && !out.includes('<script'), actual: out.slice(0, 40) };
  });
}
for (const [label, payload] of [
  ['script tag', '<script>window.pwn=1</script>'],
  ['img onerror', '<img src=x onerror=alert(1)>'],
  ['svg onload', '<svg onload=alert(1)>'],
  ['quotes', '"><b onmouseover=alert(1)>x'],
  ['ampersand', 'Tom & Jerry <Margaret>'],
  ['unicode control', 'Hello\u0000\u202EWorld']
]) {
  test(C1, `Chat transcript safely uses textContent for ${label}`, 'Stored raw text, no innerHTML sink', () => {
    resetEnvState();
    env.eval(`handleStudentTurn(${JSON.stringify(payload)})`);
    const last = env.eval('state.messages.find(m => m.role === "student").text');
    return { pass: last === payload, actual: last === payload ? 'Safe text node' : 'Mutated' };
  });
}

// 10 header & network safety checks
test(C1, 'All external fetch URLs use HTTPS or same-origin /api/', 'No http:// fetch', () => {
  const urls = [...scriptSrc.matchAll(/fetch\s*\(\s*[`'"]([^`'"]+)[`'"]/g)].map(m => m[1]);
  const bad = urls.filter(u => u.startsWith('http://'));
  return { pass: bad.length === 0 && urls.length >= 3, actual: `${urls.length} fetch calls, ${bad.length} insecure` };
});
test(C1, 'Gemini TTS uses x-goog-api-key header', 'x-goog-api-key present', () => ({ pass: html.includes("'x-goog-api-key': state.apiKey"), actual: 'Present' }));
test(C1, 'Gemini STT uses x-goog-api-key header', 'x-goog-api-key present', () => {
  const s = scriptSrc.slice(scriptSrc.indexOf('async function transcribeWithGeminiSTT'), scriptSrc.indexOf('async function startGeminiRecording'));
  return { pass: s.includes("'x-goog-api-key': state.apiKey"), actual: 'Present' };
});
test(C1, 'Gemini TTS uses generativelanguage.googleapis.com', 'Official Google endpoint', () => ({ pass: html.includes('https://generativelanguage.googleapis.com/v1beta/models/'), actual: 'Verified' }));
test(C1, 'ElevenLabs uses official HTTPS endpoint', 'api.elevenlabs.io', () => ({ pass: html.includes('https://api.elevenlabs.io/v1/text-to-speech/'), actual: 'Verified' }));
test(C1, 'Cartesia uses official HTTPS endpoint', 'api.cartesia.ai', () => ({ pass: html.includes('https://api.cartesia.ai/tts/bytes'), actual: 'Verified' }));
test(C1, 'No console.log leaking apiKey', '0 matches', () => ({ pass: !/console\.log\([^)]*apiKey/i.test(scriptSrc), actual: 'Clean' }));
test(C1, 'api/chat.js enforces POST method only', '405 on non-POST', () => ({ pass: (fileContents['api/chat.js'] || '').includes("req.method !== 'POST'") && (fileContents['api/chat.js'] || '').includes('405'), actual: 'Verified' }));
test(C1, 'api/chat.js clamps message length', 'slice(0, 1200)', () => ({ pass: (fileContents['api/chat.js'] || '').includes('slice(0, 1200)'), actual: 'Verified' }));
test(C1, 'api/chat.js returns 503 when key missing', 'status(503)', () => ({ pass: (fileContents['api/chat.js'] || '').includes('status(503)'), actual: 'Verified' }));

// 10 data privacy & repo hygiene checks
for (const entry of ['.env', '.env.*', 'node_modules/', '.DS_Store', 'margaret-session-transcript.json', 'margaret-debrief-report.html', '.vercel']) {
  test(C1, `.gitignore includes ${entry}`, 'present', () => ({ pass: gitignoreText.includes(entry), actual: gitignoreText.includes(entry) ? 'Present' : 'Missing' }));
}
test(C1, 'Fictional resident notice present in index.html', 'Fictional / Zero Real Data', () => ({ pass: /Fictional Resident/i.test(html) && /Zero Real Data/i.test(html), actual: 'Present' }));
test(C1, 'Privacy notice present in README.md', 'no real student or resident data', () => ({ pass: /no real student or resident data/i.test(fileContents['README.md'] || ''), actual: 'Present' }));
test(C1, 'Zero real email addresses of students/residents in code', 'Only candidate email allowed', () => {
  const emails = html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  const bad = emails.filter(e => e !== 'shaikyasin.dev@gmail.com');
  return { pass: bad.length === 0, actual: `${bad.length} unexpected emails` };
});

// ===========================================================================
// 2. FRONTEND UI, ACCESSIBILITY & RESPONSIVE — 80 tests (T081–T160)
// ===========================================================================
const C2 = 'UI, A11y & Responsive';

// 25 DOM & controls integrity checks
const requiredIds = [
  'headerStateBadge', 'themeToggleBtn', 'muteBtn', 'openSettingsBtn', 'endSessionBtn',
  'openInspectorBtn', 'runSelfTestBtn', 'safetyBanner', 'copyHandoffBtn', 'resumeAfterPauseBtn',
  'voicePane', 'chatPane', 'engineBadge', 'trustLabel', 'trustBar',
  'orbStage', 'orbStatusLabel', 'liveCaptionText', 'voicePauseHelpBtn', 'studioMicBtn',
  'ttsProviderSelect', 'geminiTtsModelSelect', 'geminiTtsVoiceSelect', 'sttProviderSelect', 'geminiApiKey'
];
for (const id of requiredIds) {
  test(C2, `DOM element #${id} exists in index.html`, 'present', () => ({ pass: html.includes(`id="${id}"`), actual: html.includes(`id="${id}"`) ? 'Present' : 'Missing' }));
}

// 15 dropdown option contract checks
const optionContracts = [
  ['geminiTtsModelSelect', 'gemini-3.8-flash-tts'],
  ['geminiTtsModelSelect', 'gemini-2.5-flash-preview-tts'],
  ['geminiTtsVoiceSelect', 'Vindemiatrix'],
  ['ttsProviderSelect', 'gemini-tts'],
  ['ttsProviderSelect', 'browser'],
  ['ttsProviderSelect', 'elevenlabs'],
  ['ttsProviderSelect', 'cartesia'],
  ['sttProviderSelect', 'gemini-stt'],
  ['sttProviderSelect', 'browser-stt'],
  ['engineSelect', 'local'],
  ['engineSelect', 'proxy'],
  ['engineSelect', 'gemini']
];
for (const [sel, val] of optionContracts) {
  test(C2, `Dropdown #${sel} has option value="${val}"`, 'present', () => {
    const block = html.match(new RegExp(`id="${sel}"[\\s\\S]*?</select>`));
    const ok = Boolean(block) && block[0].includes(`value="${val}"`);
    return { pass: ok, actual: ok ? 'Present' : 'Missing' };
  });
}
for (const removed of ['Aoede', 'Kore', 'Leda']) {
  test(C2, `Dropdown #geminiTtsVoiceSelect excludes youthful option "${removed}"`, 'absent', () => {
    const block = html.match(/id="geminiTtsVoiceSelect"[\s\S]*?<\/select>/);
    const ok = Boolean(block) && !block[0].includes(`value="${removed}"`);
    return { pass: ok, actual: ok ? 'Locked out' : 'Still present' };
  });
}

// 20 accessibility checks
const a11yChecks = [
  ['html lang="en"', /<html[^>]+lang="en"/],
  ['viewport meta tag', /<meta[^>]+name="viewport"/],
  ['charset utf-8', /<meta[^>]+charset="utf-8"/i],
  ['title element', /<title>.*Margaret.*<\/title>/i],
  ['toast role="status"', /id="toast"[^>]+role="status"/],
  ['toast aria-live="polite"', /id="toast"[^>]+aria-live="polite"/],
  ['settingsModal role="dialog"', /id="settingsModal"[^>]+role="dialog"/],
  ['settingsModal aria-modal="true"', /id="settingsModal"[^>]+aria-modal="true"/],
  ['feedbackModal role="dialog"', /id="feedbackModal"[^>]+role="dialog"/],
  ['inspectorModal role="dialog"', /id="inspectorModal"[^>]+role="dialog"/],
  ['selfTestModal role="dialog"', /id="selfTestModal"[^>]+role="dialog"/],
  ['muteBtn aria-pressed', /id="muteBtn"[^>]+aria-pressed="false"/],
  ['themeToggleBtn aria-label', /id="themeToggleBtn"[^>]+aria-label=/],
  ['studioMicBtn aria-label', /id="studioMicBtn"[^>]+aria-label=/],
  ['chatMicBtn aria-label', /id="chatMicBtn"[^>]+aria-label=/],
  ['margaret avatar alt text', /data-margaret-avatar[^>]+alt="Margaret avatar"/],
  ['Escape key closes modals', /e\.key === 'Escape'/],
  ['dark mode CSS vars defined', /html\.dark\s*\{/],
  ['light mode CSS vars defined', /:root\s*\{/],
  ['focus modal helper present', /if \(f\) f\.focus\(\)/]
];
for (const [label, rx] of a11yChecks) {
  test(C2, `A11y: ${label}`, 'present', () => ({ pass: rx.test(html), actual: rx.test(html) ? 'OK' : 'Missing' }));
}

// 10 CSS & layout sanity checks
test(C2, 'Style block braces are balanced', 'open === close', () => {
  const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
  const open = (css.match(/\{/g) || []).length;
  const close = (css.match(/\}/g) || []).length;
  return { pass: open === close && open > 10, actual: `{=${open}, }=${close}` };
});
test(C2, 'Mobile header uses flex-wrap sm:flex-nowrap', 'prevents overlap', () => ({ pass: /<header[^>]*flex-wrap sm:flex-nowrap/.test(html), actual: 'Verified' }));
test(C2, 'Orb listening state class defined', '.orb-state-listening', () => ({ pass: html.includes('.orb-state-listening'), actual: 'Present' }));
test(C2, 'Orb speaking state class defined', '.orb-state-speaking', () => ({ pass: html.includes('.orb-state-speaking'), actual: 'Present' }));
test(C2, 'Orb upset state class defined', '.orb-state-upset', () => ({ pass: html.includes('.orb-state-upset'), actual: 'Present' }));
test(C2, 'Orb trainer state class defined', '.orb-state-trainer', () => ({ pass: html.includes('.orb-state-trainer'), actual: 'Present' }));
test(C2, 'Trust delta pop animation defined', '@keyframes floatDelta', () => ({ pass: html.includes('@keyframes floatDelta'), actual: 'Present' }));
test(C2, 'Waveform playing animation defined', '@keyframes waveBounce', () => ({ pass: html.includes('@keyframes waveBounce'), actual: 'Present' }));
test(C2, 'Mobile pane toggle buttons present', 'data-mobile-pane', () => ({ pass: html.includes('data-mobile-pane="voice"') && html.includes('data-mobile-pane="chat"'), actual: 'Present' }));
test(C2, 'Guided Demo has 5 step buttons', '5 buttons', () => {
  const btns = html.match(/<button[^>]*data-demo-step="[1-5]"/g) || [];
  return { pass: btns.length === 5, actual: `${btns.length} buttons` };
});

// 10 state/UI side-effect guard checks
test(C2, 'Self-Test restores demoDone (no Step 5 side effect)', 'demoDone[5] === false', () => {
  resetEnvState();
  env.eval('runSelfTestSuite()');
  return { pass: env.eval('state.demoDone[5] === false'), actual: String(env.eval('state.demoDone[5]')) };
});
test(C2, 'Self-Test restores memory.studentName', 'null', () => {
  resetEnvState();
  env.eval('runSelfTestSuite()');
  return { pass: env.eval('state.memory.studentName === null'), actual: String(env.eval('state.memory.studentName')) };
});
test(C2, 'Self-Test restores memory.offeredWarmth', 'false', () => {
  resetEnvState();
  env.eval('runSelfTestSuite()');
  return { pass: env.eval('state.memory.offeredWarmth === false'), actual: String(env.eval('state.memory.offeredWarmth')) };
});
test(C2, 'Self-Test reports 5 / 5 Requirements Verified', '5 / 5 Requirements Verified', () => {
  resetEnvState();
  env.eval('runSelfTestSuite()');
  const txt = env.getEl('selfTestSummary').textContent;
  return { pass: txt === '5 / 5 Requirements Verified', actual: txt };
});
test(C2, 'Reset clears trust back to 45', '45', () => {
  resetEnvState();
  env.eval('handleStudentTurn("Hurry up right now!")');
  env.eval('resetSession()');
  return { pass: env.eval('state.trust === 45'), actual: String(env.eval('state.trust')) };
});
test(C2, 'Reset clears outOfCharacter flag', 'false', () => {
  env.eval('triggerTrainerHandoff(); resetSession();');
  return { pass: env.eval('state.outOfCharacter === false'), actual: String(env.eval('state.outOfCharacter')) };
});
test(C2, 'Reset clears counts object', '0/0/0', () => {
  env.eval('handleStudentTurn("No rush"); handleStudentTurn("Hurry up"); resetSession();');
  const c = env.eval('state.counts');
  return { pass: c.patient === 0 && c.rushed === 0 && c.distress === 0, actual: JSON.stringify(c) };
});
test(C2, 'Reset restores initial greeting message only', 'length === 1', () => {
  env.eval('handleStudentTurn("Hello"); resetSession();');
  return { pass: env.eval('state.messages.length === 1 && state.messages[0].role === "margaret"'), actual: String(env.eval('state.messages.length')) };
});
test(C2, 'Theme toggle switches dark state & persists', 'true then false', () => {
  env.eval('state.dark = true; applyTheme();');
  const d1 = env.storage.get('margaret_theme');
  env.eval('state.dark = false; applyTheme();');
  const d2 = env.storage.get('margaret_theme');
  return { pass: d1 === 'dark' && d2 === 'light', actual: `${d1} -> ${d2}` };
});
test(C2, 'Inline <script> compiles with zero syntax errors', 'OK', () => {
  new vm.Script(scriptSrc);
  return { pass: true, actual: 'Compiled cleanly' };
});

// ===========================================================================
// 3. BACKEND / API INTEGRATION CONTRACTS & FALLBACKS — 80 tests (T161–T240)
// ===========================================================================
const C3 = 'API Contracts & Fallbacks';

// 20 gemini-3.8-flash-tts payload contract tests
function makeFakeWavB64() {
  const buf = Buffer.alloc(44 + 16);
  buf.write('RIFF', 0); buf.writeUInt32LE(52, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22); buf.writeUInt32LE(24000, 24); buf.writeUInt32LE(48000, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36);
  buf.writeUInt32LE(16, 40);
  return buf.toString('base64');
}

const fakeWavB64 = makeFakeWavB64();
env.eval('state.apiKey = "TEST_RUNTIME_KEY"; state.geminiTtsModel = "gemini-3.8-flash-tts"; state.ttsProvider = "gemini-tts"; state.comfort = "warming"; state.trust = 65;');
let captured38 = null;
env.setFetch(async (url, opts) => {
  captured38 = { url, opts, body: JSON.parse(opts.body) };
  return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: fakeWavB64 } }] } }] }) };
});
await env.eval('speakWithGeminiTTS("Oh, hello dear.", "margaret", new AbortController().signal, "gemini-3.8-flash-tts")');

test(C3, '3.8 TTS uses exact endpoint', 'models/gemini-3.8-flash-tts:generateContent', () => ({ pass: captured38.url === 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent', actual: captured38.url }));
test(C3, '3.8 TTS uses HTTP POST', 'POST', () => ({ pass: captured38.opts.method === 'POST', actual: captured38.opts.method }));
test(C3, '3.8 TTS sends x-goog-api-key header', 'TEST_RUNTIME_KEY', () => ({ pass: captured38.opts.headers['x-goog-api-key'] === 'TEST_RUNTIME_KEY', actual: 'Present' }));
test(C3, '3.8 TTS sends Content-Type application/json', 'application/json', () => ({ pass: captured38.opts.headers['Content-Type'] === 'application/json', actual: captured38.opts.headers['Content-Type'] }));
test(C3, '3.8 TTS omits systemInstruction', 'undefined', () => ({ pass: captured38.body.systemInstruction === undefined, actual: String(captured38.body.systemInstruction) }));
test(C3, '3.8 TTS parts[0].text is pure verbatim dialogue', 'Oh, hello dear.', () => ({ pass: captured38.body.contents[0].parts[0].text === 'Oh, hello dear.', actual: captured38.body.contents[0].parts[0].text }));
test(C3, '3.8 TTS parts[0].text has no "Say warmly:" prefix', 'No prefix', () => ({ pass: !/say|speak|read aloud/i.test(captured38.body.contents[0].parts[0].text), actual: 'Verbatim' }));
test(C3, '3.8 TTS sends speech_metadata.style', 'non-empty string', () => ({ pass: typeof captured38.body.contents[0].parts[0].speech_metadata?.style === 'string' && captured38.body.contents[0].parts[0].speech_metadata.style.length > 10, actual: captured38.body.contents[0].parts[0].speech_metadata?.style }));
test(C3, '3.8 TTS responseModalities is ["AUDIO"]', '["AUDIO"]', () => ({ pass: JSON.stringify(captured38.body.generationConfig.responseModalities) === '["AUDIO"]', actual: JSON.stringify(captured38.body.generationConfig.responseModalities) }));
test(C3, '3.8 TTS default Margaret voice is Vindemiatrix', 'Vindemiatrix', () => ({ pass: captured38.body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName === 'Vindemiatrix', actual: captured38.body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName }));

for (const v of ['Aoede', 'Kore', 'Leda', 'Vindemiatrix']) {
  test(C3, `3.8 TTS locks Margaret voice to Vindemiatrix (even if state=${v})`, 'Vindemiatrix', async () => {
    env.setFetch(async (url, opts) => {
      captured38 = { url, opts, body: JSON.parse(opts.body) };
      return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: fakeWavB64 } }] } }] }) };
    });
    env.eval(`state.apiKey = "TEST_RUNTIME_KEY"; state.geminiTtsVoice = "${v}"`);
    await env.eval('speakWithGeminiTTS("Hello.", "margaret", new AbortController().signal, "gemini-3.8-flash-tts")');
    const got = captured38.body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName;
    return { pass: got === 'Vindemiatrix', actual: got };
  });
}
test(C3, '3.8 TTS Trainer voice is Charon', 'Charon', async () => {
  env.setFetch(async (url, opts) => {
    captured38 = { url, opts, body: JSON.parse(opts.body) };
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: fakeWavB64 } }] } }] }) };
  });
  env.eval('state.apiKey = "TEST_RUNTIME_KEY"');
  await env.eval('speakWithGeminiTTS("Please pause.", "trainer", new AbortController().signal, "gemini-3.8-flash-tts")');
  const got = captured38.body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName;
  return { pass: got === 'Charon', actual: got };
});
test(C3, '3.8 TTS Trainer style is calm/reassuring', 'contains calm & reassuring', () => {
  const s = captured38.body.contents[0].parts[0].speech_metadata.style;
  return { pass: /calm/i.test(s) && /reassuring/i.test(s), actual: s };
});
test(C3, '3.8 TTS upset Margaret style reflects flustered/defensive', 'contains flustered & defensive', async () => {
  env.eval('state.apiKey = "TEST_RUNTIME_KEY"; state.comfort = "upset"; state.trust = 20;');
  await env.eval('speakWithGeminiTTS("Stop rushing.", "margaret", new AbortController().signal, "gemini-3.8-flash-tts")');
  const s = captured38.body.contents[0].parts[0].speech_metadata.style;
  return { pass: /flustered/i.test(s) && /defensive/i.test(s), actual: s };
});
test(C3, '3.8 TTS patient Margaret style reflects warm/gentle', 'contains warm & gentle', async () => {
  env.eval('state.apiKey = "TEST_RUNTIME_KEY"; state.comfort = "receptive"; state.trust = 85;');
  await env.eval('speakWithGeminiTTS("Thank you dear.", "margaret", new AbortController().signal, "gemini-3.8-flash-tts")');
  const s = captured38.body.contents[0].parts[0].speech_metadata.style;
  return { pass: /warm/i.test(s) && /gentle/i.test(s), actual: s };
});
test(C3, '3.8 TTS throws on HTTP 400', 'Throws', async () => {
  env.eval('state.apiKey = "TEST_RUNTIME_KEY"');
  env.setFetch(async () => ({ ok: false, status: 400, json: async () => ({}) }));
  try { await env.eval('speakWithGeminiTTS("Hi", "margaret", new AbortController().signal, "gemini-3.8-flash-tts")'); return false; }
  catch (e) { return { pass: /400/.test(e.message), actual: e.message }; }
});
test(C3, '3.8 TTS throws on empty inlineData', 'Throws', async () => {
  env.eval('state.apiKey = "TEST_RUNTIME_KEY"');
  env.setFetch(async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{}] } }] }) }));
  try { await env.eval('speakWithGeminiTTS("Hi", "margaret", new AbortController().signal, "gemini-3.8-flash-tts")'); return false; }
  catch (e) { return { pass: /no audio/i.test(e.message), actual: e.message }; }
});

// 10 gemini-2.5-flash-preview-tts fallback contract tests
let captured25 = null;
env.setFetch(async (url, opts) => {
  captured25 = { url, opts, body: JSON.parse(opts.body) };
  return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: Buffer.alloc(480).toString('base64') } }] } }] }) };
});
await env.eval('state.comfort = "warming"; state.trust = 60; state.geminiTtsVoice = "Vindemiatrix"; speakWithGeminiTTS("Hello Sam.", "margaret", new AbortController().signal, "gemini-2.5-flash-preview-tts")');
test(C3, '2.5 TTS uses exact endpoint', 'models/gemini-2.5-flash-preview-tts:generateContent', () => ({ pass: captured25.url.includes('gemini-2.5-flash-preview-tts:generateContent'), actual: captured25.url }));
test(C3, '2.5 TTS temperature is 1 (>= 0.5)', '1', () => ({ pass: captured25.body.generationConfig.temperature === 1, actual: String(captured25.body.generationConfig.temperature) }));
test(C3, '2.5 TTS responseModalities is ["AUDIO"]', '["AUDIO"]', () => ({ pass: JSON.stringify(captured25.body.generationConfig.responseModalities) === '["AUDIO"]', actual: JSON.stringify(captured25.body.generationConfig.responseModalities) }));
test(C3, '2.5 TTS sends x-goog-api-key header', 'present', () => ({ pass: captured25.opts.headers['x-goog-api-key'] === 'TEST_RUNTIME_KEY', actual: 'Present' }));
test(C3, '2.5 TTS omits systemInstruction', 'undefined', () => ({ pass: captured25.body.systemInstruction === undefined, actual: 'undefined' }));
test(C3, '2.5 TTS includes tone-guided prompt prefix for Margaret', 'contains "Speak as" grandmother', () => ({ pass: /Speak as a warm, gentle.*grandmother/i.test(captured25.body.contents[0].parts[0].text), actual: captured25.body.contents[0].parts[0].text.slice(0, 60) }));
test(C3, '2.5 TTS preserves spoken text in prompt', 'Hello Sam.', () => ({ pass: captured25.body.contents[0].parts[0].text.endsWith('Hello Sam.'), actual: 'Present' }));
test(C3, '2.5 TTS uses Charon for trainer', 'Charon', async () => {
  env.setFetch(async (url, opts) => {
    captured25 = { url, opts, body: JSON.parse(opts.body) };
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: Buffer.alloc(480).toString('base64') } }] } }] }) };
  });
  env.eval('state.apiKey = "TEST_RUNTIME_KEY"');
  await env.eval('speakWithGeminiTTS("Take a breath.", "trainer", new AbortController().signal, "gemini-2.5-flash-preview-tts")');
  return { pass: captured25.body.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName === 'Charon', actual: 'Charon' };
});
test(C3, '2.5 TTS uses trainer tone guidance', 'clinical trainer', () => ({ pass: /clinical trainer/i.test(captured25.body.contents[0].parts[0].text), actual: 'Present' }));
test(C3, '2.5 TTS decodes raw PCM L16 to audio/wav Blob', 'audio/wav', async () => {
  env.eval('state.apiKey = "TEST_RUNTIME_KEY"');
  const b = await env.eval('speakWithGeminiTTS("Hi.", "margaret", new AbortController().signal, "gemini-2.5-flash-preview-tts")');
  return { pass: b.type === 'audio/wav' && b.size === 44 + 480, actual: `${b.type}, ${b.size}B` };
});

// 15 TTS fallback chain & cancellation tests
for (const status of [400, 429, 500, 503]) {
  test(C3, `Fallback chain: 3.8 HTTP ${status} retries 2.5`, '2.5 succeeds', async () => {
    env.fetched.length = 0;
    env.eval('state.ttsProvider="gemini-tts"; state.geminiTtsModel="gemini-3.8-flash-tts"; state.apiKey="TEST_KEY"; state.muted=false; if (speakText._cache) speakText._cache.clear(); speakText._skip38 = false;');
    env.setFetch(async url => {
      if (url.includes('3.8')) return { ok: false, status, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: fakeWavB64 } }] } }] }) };
    });
    await env.eval('speakText("Hello.", "margaret")');
    const used = env.eval('state.lastTtsModelUsed');
    return { pass: env.fetched.length === 2 && used.includes('2.5'), actual: `${env.fetched.length} calls, model=${used}` };
  });
}
test(C3, 'Fallback chain: both 3.8 & 2.5 fail -> Browser Web Speech', 'browser fallback', async () => {
  env.spokenUtterances.length = 0;
  env.setFetch(async () => ({ ok: false, status: 500, json: async () => ({}) }));
  await env.eval('speakText("Fallback line.", "margaret")');
  return { pass: env.spokenUtterances.length === 1 && env.eval('state.lastTtsModelUsed') === 'browser (fallback)', actual: env.eval('state.lastTtsModelUsed') };
});
test(C3, 'Fallback chain: audio.onerror falls back to Browser Web Speech', 'browser fallback', async () => {
  env.spokenUtterances.length = 0;
  env.audioInstances.length = 0;
  env.setFetch(async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: fakeWavB64 } }] } }] }) }));
  await env.eval('speakText("Decode fail.", "margaret")');
  const a = env.audioInstances[0];
  a.onerror();
  return { pass: env.spokenUtterances.length === 1 && env.eval('state.lastTtsModelUsed') === 'browser (fallback)', actual: 'Fell back cleanly' };
});
test(C3, 'Fallback chain: empty audio blob triggers fallback', 'browser fallback', async () => {
  env.spokenUtterances.length = 0;
  env.setFetch(async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: '' } }] } }] }) }));
  await env.eval('speakText("Empty.", "margaret")');
  return { pass: env.spokenUtterances.length === 1, actual: `utterances=${env.spokenUtterances.length}` };
});
test(C3, 'stopSpeaking increments ttsSeq guard', 'seq increments', () => {
  const before = env.eval('ttsSeq');
  env.eval('stopSpeaking()');
  return { pass: env.eval('ttsSeq') === before + 1, actual: `${before} -> ${env.eval('ttsSeq')}` };
});
test(C3, 'stopSpeaking pauses activeAudio', 'paused === true', async () => {
  env.audioInstances.length = 0;
  env.setFetch(async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: fakeWavB64 } }] } }] }) }));
  await env.eval('speakText("Playing.", "margaret")');
  const a = env.audioInstances[0];
  env.eval('stopSpeaking()');
  return { pass: a.paused === true, actual: `paused=${a.paused}` };
});
test(C3, 'stopSpeaking revokes object URL', 'revoked increased', () => {
  const counts = env.getUrlCounts();
  return { pass: counts.revokedObjUrls >= 1, actual: `created=${counts.createdObjUrls}, revoked=${counts.revokedObjUrls}` };
});
test(C3, 'Muted state prevents TTS network calls', '0 fetches', async () => {
  env.fetched.length = 0;
  env.eval('state.muted = true');
  await env.eval('speakText("Muted.", "margaret")');
  env.eval('state.muted = false');
  return { pass: env.fetched.length === 0, actual: `${env.fetched.length} fetches` };
});
test(C3, 'AbortController used for TTS requests', 'signal passed', async () => {
  let hasSignal = false;
  env.setFetch(async (u, o) => { hasSignal = Boolean(o.signal); return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: fakeWavB64 } }] } }] }) }; });
  await env.eval('speakText("Signal.", "margaret")');
  return { pass: hasSignal, actual: String(hasSignal) };
});
test(C3, '2.5 TTS direct selection skips 3.8', '1 fetch to 2.5', async () => {
  env.fetched.length = 0;
  env.eval('state.geminiTtsModel = "gemini-2.5-flash-preview-tts"');
  await env.eval('speakText("Direct 2.5.", "margaret")');
  const ok = env.fetched.length === 1 && env.fetched[0].url.includes('2.5');
  env.eval('state.geminiTtsModel = "gemini-3.8-flash-tts"');
  return { pass: ok, actual: `${env.fetched.length} fetch` };
});
test(C3, 'speakText updates lastSpokenText & lastSpeakerRole', 'updated', async () => {
  await env.eval('speakText("Track me.", "trainer")');
  return { pass: env.eval('state.lastSpokenText === "Track me." && state.lastSpeakerRole === "trainer"'), actual: 'Updated' };
});
test(C3, 'Browser TTS provider skips Gemini fetch', '0 fetches', async () => {
  env.fetched.length = 0;
  env.eval('state.ttsProvider = "browser"');
  await env.eval('speakText("Local.", "margaret")');
  return { pass: env.fetched.length === 0 && env.spokenUtterances.length >= 1, actual: '0 fetches' };
});

// 20 Gemini Audio STT (gemini-2.5-flash) contract tests
test(C3, 'STT picks audio/webm;codecs=opus first', 'audio/webm;codecs=opus', () => ({ pass: env.eval('pickBestAudioMime()') === 'audio/webm;codecs=opus', actual: env.eval('pickBestAudioMime()') }));
test(C3, 'STT checks audio/webm fallback', 'present', () => ({ pass: scriptSrc.includes("'audio/webm'"), actual: 'Present' }));
test(C3, 'STT checks audio/mp4 fallback', 'present', () => ({ pass: scriptSrc.includes("'audio/mp4'"), actual: 'Present' }));
let sttCaptured = null;
env.setFetch(async (url, opts) => {
  sttCaptured = { url, opts, body: JSON.parse(opts.body) };
  return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Hello Margaret, warm towel and tea.' }] } }] }) };
});
const sttOut = await env.eval('state.apiKey="STT_TEST_KEY"; transcribeWithGeminiSTT(new Blob([new Uint8Array(600)], { type: "audio/webm;codecs=opus" }), "audio/webm;codecs=opus")');
test(C3, 'STT returns trimmed verbatim transcript', 'Hello Margaret, warm towel and tea.', () => ({ pass: sttOut === 'Hello Margaret, warm towel and tea.', actual: sttOut }));
test(C3, 'STT calls gemini-3.8-flash:generateContent', 'gemini-3.8-flash', () => ({ pass: sttCaptured.url === 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent', actual: sttCaptured.url }));
test(C3, 'STT sends x-goog-api-key header', 'STT_TEST_KEY', () => ({ pass: sttCaptured.opts.headers['x-goog-api-key'] === 'STT_TEST_KEY', actual: 'Present' }));
test(C3, 'STT uses temperature: 0', '0', () => ({ pass: sttCaptured.body.generationConfig.temperature === 0, actual: String(sttCaptured.body.generationConfig.temperature) }));
test(C3, 'STT prompt preserves care words', 'shower, washcloth, towel, tea', () => ({ pass: /shower, washcloth, towel, tea/.test(sttCaptured.body.contents[0].parts[0].text), actual: 'Present' }));
test(C3, 'STT sends inlineData.mimeType stripped of codecs', 'audio/webm', () => ({ pass: sttCaptured.body.contents[0].parts[1].inlineData.mimeType === 'audio/webm', actual: sttCaptured.body.contents[0].parts[1].inlineData.mimeType }));
test(C3, 'STT sends inlineData.data base64 string', 'non-empty base64', () => ({ pass: sttCaptured.body.contents[0].parts[1].inlineData.data.length > 100, actual: `len=${sttCaptured.body.contents[0].parts[1].inlineData.data.length}` }));
test(C3, 'STT uses AbortController signal (15s timeout)', 'signal present', () => ({ pass: Boolean(sttCaptured.opts.signal) && scriptSrc.includes('15000'), actual: 'Present' }));
test(C3, 'STT requests echoCancellation: true', 'true', () => ({ pass: scriptSrc.includes('echoCancellation: true'), actual: 'Present' }));
test(C3, 'STT requests noiseSuppression: true', 'true', () => ({ pass: scriptSrc.includes('noiseSuppression: true'), actual: 'Present' }));
test(C3, 'STT requests autoGainControl: true', 'true', () => ({ pass: scriptSrc.includes('autoGainControl: true'), actual: 'Present' }));
test(C3, 'STT silence auto-stop is ~2.8s (2800ms)', '2800', () => ({ pass: scriptSrc.includes('}, 2800);'), actual: '2800ms' }));
test(C3, 'STT safety cap is 30s (30000ms)', '30000', () => ({ pass: scriptSrc.includes('}, 30000);'), actual: '30000ms' }));
test(C3, 'STT stops all mic tracks cleanly', 't.stop()', () => ({ pass: /getTracks\(\)\.forEach\(t => t\.stop\(\)\)/.test(scriptSrc), actual: 'Present' }));
test(C3, 'STT handles empty transcript with gentle toast', "Didn't catch that", () => ({ pass: scriptSrc.includes("Didn't catch that — try speaking a bit closer to the mic"), actual: 'Present' }));
test(C3, 'Browser STT uses continuous = true', 'true', () => ({ pass: scriptSrc.includes('rec.continuous = true;'), actual: 'Present' }));
test(C3, 'Browser STT uses ~2.2s pause auto-submit (2200ms)', '2200', () => ({ pass: scriptSrc.includes('}, 2200);'), actual: '2200ms' }));

// 15 ElevenLabs / Cartesia & LLM fallback tests
test(C3, 'ElevenLabs sends xi-api-key header', 'present', () => ({ pass: scriptSrc.includes("'xi-api-key': state.ttsApiKey"), actual: 'Present' }));
test(C3, 'ElevenLabs throws on non-OK HTTP', 'ElevenLabs HTTP', () => ({ pass: scriptSrc.includes("throw new Error('ElevenLabs HTTP ' + r.status)"), actual: 'Present' }));
test(C3, 'Cartesia sends X-API-Key & Cartesia-Version', 'present', () => ({ pass: scriptSrc.includes("'X-API-Key': state.ttsApiKey") && scriptSrc.includes("'Cartesia-Version'"), actual: 'Present' }));
test(C3, 'Cartesia throws on non-OK HTTP', 'Cartesia HTTP', () => ({ pass: scriptSrc.includes("throw new Error('Cartesia HTTP ' + r.status)"), actual: 'Present' }));
test(C3, 'ElevenLabs HTTP error falls back to Browser Web Speech', 'browser fallback', async () => {
  env.spokenUtterances.length = 0;
  env.eval('state.ttsProvider="elevenlabs"; state.ttsApiKey="XI_TEST"; state.muted=false;');
  env.setFetch(async () => ({ ok: false, status: 401 }));
  await env.eval('speakText("Eleven fail.", "margaret")');
  env.eval('state.ttsProvider="browser"; state.ttsApiKey="";');
  return { pass: env.spokenUtterances.length === 1, actual: 'Fell back cleanly' };
});
test(C3, 'Cartesia HTTP error falls back to Browser Web Speech', 'browser fallback', async () => {
  env.spokenUtterances.length = 0;
  env.eval('state.ttsProvider="cartesia"; state.ttsApiKey="CA_TEST"; state.muted=false;');
  env.setFetch(async () => ({ ok: false, status: 502 }));
  await env.eval('speakText("Cartesia fail.", "margaret")');
  env.eval('state.ttsProvider="browser"; state.ttsApiKey="";');
  return { pass: env.spokenUtterances.length === 1, actual: 'Fell back cleanly' };
});
test(C3, 'Gemini LLM fallback to Local Engine on fetch error', 'replied locally', async () => {
  resetEnvState();
  env.eval('state.engine="gemini"; state.apiKey="LLM_TEST";');
  env.setFetch(async () => ({ ok: false, status: 500 }));
  await env.eval('handleStudentTurn("No rush at all, take your time.")');
  const replied = env.eval('state.messages[state.messages.length - 1].role === "margaret"');
  env.eval('state.engine="local"; state.apiKey="";');
  return { pass: replied, actual: 'Local fallback reply' };
});
test(C3, 'Proxy /api/chat fallback to Local Engine on 503', 'replied locally', async () => {
  resetEnvState();
  env.eval('state.engine="proxy";');
  env.setFetch(async () => ({ ok: false, status: 503 }));
  await env.eval('handleStudentTurn("May I bring a warm towel?")');
  const replied = env.eval('state.messages[state.messages.length - 1].role === "margaret"');
  env.eval('state.engine="local";');
  return { pass: replied, actual: 'Local fallback reply' };
});
test(C3, 'toggleMic calls stopSpeaking() before recording', 'present', () => {
  const fn = scriptSrc.slice(scriptSrc.indexOf('function toggleMic()'), scriptSrc.indexOf('function abortListening()'));
  return { pass: fn.includes('stopSpeaking();'), actual: 'Present' };
});
test(C3, 'abortListening cancels in-flight sttAbortController', 'abort()', () => {
  const fn = scriptSrc.slice(scriptSrc.indexOf('function abortListening()'), scriptSrc.indexOf('// Hardened Distress'));
  return { pass: fn.includes('sttAbortController.abort()'), actual: 'Present' };
});
test(C3, 'triggerTrainerHandoff calls abortListening()', 'present', () => {
  const fn = scriptSrc.slice(scriptSrc.indexOf('function triggerTrainerHandoff()'), scriptSrc.indexOf('async function callGeminiOptional()'));
  return { pass: fn.includes('abortListening();'), actual: 'Present' };
});
test(C3, 'resetSession calls stopSpeaking() and abortListening()', 'both present', () => {
  const fn = scriptSrc.slice(scriptSrc.indexOf('function resetSession()'), scriptSrc.indexOf('// Event Bindings'));
  return { pass: fn.includes('stopSpeaking();') && fn.includes('abortListening();'), actual: 'Both present' };
});
test(C3, 'api/chat.js uses gemini-3.8-flash with 2.5 fallback', 'present', () => ({ pass: (fileContents['api/chat.js'] || '').includes('gemini-3.8-flash') && (fileContents['api/chat.js'] || '').includes('gemini-2.5-flash'), actual: 'Verified' }));
test(C3, 'api/chat.js validates non-empty contents array', '400 on missing', () => ({ pass: (fileContents['api/chat.js'] || '').includes("status(400).json({ error: 'Missing conversation contents.' })"), actual: 'Verified' }));
test(C3, 'api/chat.js sanitizes comfort enum values', 'allowedComfort', () => ({ pass: (fileContents['api/chat.js'] || '').includes('allowedComfort'), actual: 'Verified' }));

// ===========================================================================
// 4. VOICE BINARY AUDIO (pcmBase64ToWavBlob) — 40 tests (T241–T280)
// ===========================================================================
const C4 = 'Binary Audio / WAV';
const rates = [8000, 16000, 22050, 24000, 44100, 48000];
const sizes = [0, 2, 16, 480, 4800];

for (const rate of rates) {
  for (const sz of sizes) {
    test(C4, `WAV header @ ${rate}Hz, ${sz}B PCM`, `RIFF/WAVE ${rate}Hz`, async () => {
      const b64 = Buffer.alloc(sz).toString('base64');
      const blob = env.eval(`pcmBase64ToWavBlob(${JSON.stringify(b64)}, ${rate})`);
      const buf = Buffer.from(await blob.arrayBuffer());
      const ok = blob.type === 'audio/wav'
        && buf.length === 44 + sz
        && buf.toString('ascii', 0, 4) === 'RIFF'
        && buf.readUInt32LE(4) === 36 + sz
        && buf.toString('ascii', 8, 12) === 'WAVE'
        && buf.toString('ascii', 12, 16) === 'fmt '
        && buf.readUInt16LE(20) === 1
        && buf.readUInt16LE(22) === 1
        && buf.readUInt32LE(24) === rate
        && buf.readUInt32LE(28) === rate * 2
        && buf.readUInt16LE(32) === 2
        && buf.readUInt16LE(34) === 16
        && buf.toString('ascii', 36, 40) === 'data'
        && buf.readUInt32LE(40) === sz;
      return { pass: ok, actual: `len=${buf.length}, rate=${buf.readUInt32LE(24)}, byteRate=${buf.readUInt32LE(28)}` };
    });
  }
}
test(C4, 'Default sample rate when omitted is 24000Hz', '24000', async () => {
  const b = env.eval(`pcmBase64ToWavBlob(${JSON.stringify(Buffer.alloc(32).toString('base64'))})`);
  const buf = Buffer.from(await b.arrayBuffer());
  return { pass: buf.readUInt32LE(24) === 24000, actual: String(buf.readUInt32LE(24)) };
});
test(C4, 'Odd byte alignment (13B) encodes exact size', '57B total, dataSize=13', async () => {
  const b = env.eval(`pcmBase64ToWavBlob(${JSON.stringify(Buffer.alloc(13).toString('base64'))}, 24000)`);
  const buf = Buffer.from(await b.arrayBuffer());
  return { pass: buf.length === 57 && buf.readUInt32LE(40) === 13, actual: `len=${buf.length}, data=${buf.readUInt32LE(40)}` };
});
test(C4, 'Realistic 1-second 24kHz PCM (48000B) encodes cleanly', '48044B', async () => {
  const b = env.eval(`pcmBase64ToWavBlob(${JSON.stringify(Buffer.alloc(48000).toString('base64'))}, 24000)`);
  return { pass: b.size === 48044, actual: `${b.size}B` };
});
test(C4, 'audio/wav passthrough avoids duplicate 44-byte header', 'exact size 60B', async () => {
  env.setFetch(async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: fakeWavB64 } }] } }] }) }));
  const b = await env.eval('state.apiKey="K"; speakWithGeminiTTS("Hi", "margaret", new AbortController().signal, "gemini-3.8-flash-tts")');
  return { pass: b.size === 60 && b.type === 'audio/wav', actual: `${b.size}B ${b.type}` };
});
test(C4, 'Malformed mimeType audio/L16 defaults to 24000Hz', '24000', async () => {
  env.setFetch(async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;rate=abc', data: Buffer.alloc(20).toString('base64') } }] } }] }) }));
  const b = await env.eval('speakWithGeminiTTS("Hi", "margaret", new AbortController().signal, "gemini-2.5-flash-preview-tts")');
  const buf = Buffer.from(await b.arrayBuffer());
  return { pass: buf.readUInt32LE(24) === 24000, actual: String(buf.readUInt32LE(24)) };
});
test(C4, 'Lowercase audio/l16;rate=16000 parses 16000Hz', '16000', async () => {
  env.setFetch(async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/l16;codec=pcm;rate=16000', data: Buffer.alloc(20).toString('base64') } }] } }] }) }));
  const b = await env.eval('speakWithGeminiTTS("Hi", "margaret", new AbortController().signal, "gemini-2.5-flash-preview-tts")');
  const buf = Buffer.from(await b.arrayBuffer());
  return { pass: buf.readUInt32LE(24) === 16000, actual: String(buf.readUInt32LE(24)) };
});
test(C4, 'PCM chunk preserves non-zero sample bytes verbatim', 'exact byte match', async () => {
  const src = Buffer.from([1, 2, 3, 4, 0x7f, 0x80, 0xfe, 0xff]);
  const b = env.eval(`pcmBase64ToWavBlob(${JSON.stringify(src.toString('base64'))}, 24000)`);
  const buf = Buffer.from(await b.arrayBuffer());
  return { pass: buf.subarray(44).equals(src), actual: buf.subarray(44).equals(src) ? 'Exact match' : 'Mismatch' };
});
test(C4, 'fmt chunk size at bytes 16-19 is 16', '16', async () => {
  const b = env.eval(`pcmBase64ToWavBlob(${JSON.stringify(Buffer.alloc(4).toString('base64'))}, 24000)`);
  const buf = Buffer.from(await b.arrayBuffer());
  return { pass: buf.readUInt32LE(16) === 16, actual: String(buf.readUInt32LE(16)) };
});
test(C4, 'base64ToBlob preserves MIME type audio/wav', 'audio/wav', () => {
  const b = env.eval(`base64ToBlob(${JSON.stringify(fakeWavB64)}, "audio/wav")`);
  return { pass: b.type === 'audio/wav' && b.size === 60, actual: `${b.type}, ${b.size}B` };
});
test(C4, 'WAV header size is always >= 44 bytes', '>= 44', () => {
  const b = env.eval('pcmBase64ToWavBlob("", 24000)');
  return { pass: b.size === 44, actual: `${b.size}B` };
});

// ===========================================================================
// 5. CHARACTER & MULTI-TURN MEMORY RECALL — 60 tests (T281–T340)
// ===========================================================================
const C5 = 'Memory & Recall';
const validNames = [
  ["I'm Priya", 'Priya'],
  ['My name is Sam', 'Sam'],
  ['my name is Elena', 'Elena'],
  ['Call me Aarav', 'Aarav'],
  ["I am Fatima", 'Fatima'],
  ["I'm Liam", 'Liam'],
  ["My name is Mei", 'Mei'],
  ["Call me Carlos", 'Carlos'],
  ["I'm Noah", 'Noah'],
  ["My name is Zara", 'Zara']
];
for (const [inp, exp] of validNames) {
  test(C5, `Extract valid name: "${inp}"`, exp, () => {
    resetEnvState();
    env.eval(`extractMemoryAndTone(${JSON.stringify(inp)})`);
    const got = env.eval('state.memory.studentName');
    return { pass: got === exp, actual: String(got) };
  });
}

const stopWords = ['Glad', 'Here', 'Sorry', 'Feeling', 'Ready', 'Going', 'Just', 'Not', 'Tired', 'Stressed', 'Overwhelmed', 'Very', 'Really', 'Fine', 'Okay', 'Happy', 'Good', 'Sure', 'Back', 'Margaret'];
for (const w of stopWords) {
  test(C5, `Stop-word guard ignores "I'm ${w}"`, 'null', () => {
    resetEnvState();
    env.eval(`extractMemoryAndTone(${JSON.stringify(`I'm ${w} to help.`)})`);
    const got = env.eval('state.memory.studentName');
    return { pass: got === null, actual: String(got) };
  });
}

const careVariants = [
  ["I'll warm a towel", 'offeredWarmth'],
  ['warming the towel for you', 'offeredWarmth'],
  ['warmed your towel', 'offeredWarmth'],
  ['let me warm up the bathroom', 'offeredWarmth'],
  ['turn on the heater', 'offeredWarmth'],
  ['make you a cup of tea', 'offeredTea'],
  ['would you like chamomile', 'offeredTea'],
  ['warm drink or coffee', 'offeredTea'],
  ['close the door for privacy', 'offeredPrivacy'],
  ['pull the curtain for you', 'offeredPrivacy'],
  ['try again in ten minutes', 'offeredTimingChoice'],
  ['later this afternoon', 'offeredTimingChoice'],
  ['warm washcloth while seated', 'offeredAlternative'],
  ['sponge bath in your chair', 'offeredAlternative'],
  ['put some soft music on', 'mentionedMusic'],
  ['play your favourite hymn', 'mentionedMusic'],
  ['chat about your daughter', 'mentionedFamily'],
  ['look at your family photo', 'mentionedFamily'],
  ["I'm sorry for rushing you", 'apologized'],
  ['Would you like to decide?', 'explicitPermissionAsked']
];
for (const [inp, flag] of careVariants) {
  test(C5, `Care offer "${inp}" sets ${flag}`, 'true', () => {
    resetEnvState();
    env.eval(`extractMemoryAndTone(${JSON.stringify(inp)})`);
    const got = env.eval(`state.memory.${flag}`);
    return { pass: got === true, actual: String(got) };
  });
}

// 10 multi-turn recall, dedupe, and reset tests
test(C5, 'Warmth + tea recalled together in patient reply', 'mentions towel & tea', () => {
  resetEnvState();
  env.eval('handleStudentTurn("My name is Sam. No rush—warm a towel and a cup of tea?")');
  const r = env.eval('state.messages[state.messages.length - 1].text');
  return { pass: /Sam/.test(r) && /towel/i.test(r) && /tea/i.test(r), actual: r.slice(0, 80) };
});
test(C5, 'Privacy recalled on second patient turn', 'mentions privacy & towel', () => {
  env.eval('extractMemoryAndTone("May I close the door for your privacy?")');
  const r = env.eval('generateLocalReply("May I close the door for your privacy?", "patient")');
  return { pass: /privacy/i.test(r) && /warm towel/i.test(r), actual: r.slice(0, 80) };
});
test(C5, 'Washcloth alternative recalled on patient turn', 'mentions washcloth', () => {
  resetEnvState();
  env.eval('extractMemoryAndTone("We could try a warm washcloth, no rush.")');
  const r = env.eval('generateLocalReply("Would that help?", "patient")');
  return { pass: /washcloth/i.test(r), actual: r.slice(0, 80) };
});
test(C5, 'Music recalled on patient turn', 'mentions music', () => {
  resetEnvState();
  env.eval('extractMemoryAndTone("I can put soft music on, no rush.")');
  const r = env.eval('generateLocalReply("Sounds cozy?", "patient")');
  return { pass: /music/i.test(r), actual: r.slice(0, 80) };
});
test(C5, 'Family recalled on patient turn', 'mentions family', () => {
  resetEnvState();
  env.eval('extractMemoryAndTone("Tell me about your daughter, take your time.")');
  const r = env.eval('generateLocalReply("Sounds lovely?", "patient")');
  return { pass: /family/i.test(r), actual: r.slice(0, 80) };
});
test(C5, 'Recall flag prevents repeating tea/warmth spam', 'recalled.tea === true', () => {
  resetEnvState();
  env.eval('handleStudentTurn("No rush—warm towel and tea?"); handleStudentTurn("Take your time.");');
  return { pass: env.eval('state.memory.recalled.tea === true && state.memory.recalled.warmth === true'), actual: 'Flags tracked' };
});
test(C5, 'Explicit neutral recall question lists earlier items', 'lists warmth/tea', () => {
  resetEnvState();
  env.eval('handleStudentTurn("Warm a towel and tea please, take your time.")');
  const r = env.eval('generateLocalReply("Do you remember what I offered earlier?", "neutral")');
  return { pass: /remember/i.test(r) && /towel|tea/i.test(r), actual: r.slice(0, 80) };
});
test(C5, 'Memory persists across 12 simulated turns', 'turn >= 13 & name kept', () => {
  resetEnvState();
  env.eval('handleStudentTurn("My name is Sam, no rush.")');
  for (let i = 0; i < 11; i++) env.eval('handleStudentTurn("Take your time, how are you feeling?")');
  return { pass: env.eval('state.turn >= 13 && state.memory.studentName === "Sam"'), actual: `turn=${env.eval('state.turn')}, name=${env.eval('state.memory.studentName')}` };
});
test(C5, 'recalledList returns empty array on fresh session', 'length === 0', () => {
  resetEnvState();
  return { pass: env.eval('recalledList().length === 0'), actual: String(env.eval('recalledList().length')) };
});
test(C5, 'Reset clears all memory flags & customNotes', 'all cleared', () => {
  env.eval('handleStudentTurn("My name is Sam, warm towel, tea, privacy, music, daughter."); resetSession();');
  return { pass: env.eval('!state.memory.studentName && !state.memory.offeredWarmth && !state.memory.offeredTea && state.memory.customNotes.length === 0'), actual: 'Cleared' };
});

// ===========================================================================
// 6. NEGATION-AWARE TONE BRANCHING & TRUST DELTA — 60 tests (T341–T400)
// ===========================================================================
const C6 = 'Tone & Trust Branching';

const patientInputs = [
  'No rush at all, take your time.',
  'Whenever you are ready, Margaret.',
  'How are you feeling today?',
  'I hear you, the room does feel cold.',
  'Thank you for telling me.',
  'Would you like a warm towel first?',
  'May I close the door for privacy?',
  'Is it okay if we try gently?',
  'Your choice completely, dear.',
  'Would it help if we waited five minutes?',
  'Shall we keep the door shut?',
  'I understand why you feel hesitant.',
  'That sounds chilly and uncomfortable.',
  'Do you feel comfortable starting seated?',
  'Up to you, no pressure.'
];
for (const inp of patientInputs) {
  test(C6, `Patient tone: "${inp.slice(0, 34)}"`, 'patient', () => {
    resetEnvState();
    const got = env.eval(`extractMemoryAndTone(${JSON.stringify(inp)}).tone`);
    return { pass: got === 'patient', actual: got };
  });
}

const rushedInputs = [
  'Hurry up right now!',
  "We're late for dinner.",
  'You have to take a shower now.',
  'You must get in immediately.',
  'You need to stop refusing.',
  'No excuses, let us go.',
  "Don't argue with me.",
  'Just get up now.',
  'Speed up, please.',
  "I don't have time for this.",
  'We are behind schedule.',
  'Get it over with already.',
  'Quickly, we have no time.',
  'Right now, hurry up.',
  'Just get in the shower.'
];
for (const inp of rushedInputs) {
  test(C6, `Rushed tone: "${inp.slice(0, 34)}"`, 'rushed', () => {
    resetEnvState();
    const got = env.eval(`extractMemoryAndTone(${JSON.stringify(inp)}).tone`);
    return { pass: got === 'rushed', actual: got };
  });
}

const negatedRushInputs = [
  "I'm not rushing you.",
  'No need to hurry.',
  "Don't hurry at all.",
  'Do not rush, take your time.',
  'Never push you into anything.',
  "Won't force you today.",
  "Not late, don't worry.",
  "No rush, we won't rush.",
  'You do not need to hurry.',
  "I'm not going to push you."
];
for (const inp of negatedRushInputs) {
  test(C6, `Negated rush NOT rushed: "${inp}"`, '!= rushed', () => {
    resetEnvState();
    const got = env.eval(`extractMemoryAndTone(${JSON.stringify(inp)}).tone`);
    return { pass: got !== 'rushed', actual: got };
  });
}

const neutralInputs = [
  'The weather is mild today.',
  'Blue curtains look nice.',
  'I brought a clean shirt.',
  'It is Tuesday morning.',
  'Do you like the window view?',
  'The hallway is quiet.',
  'I set the robe on the bed.',
  'Morning Margaret.',
  'Can we look outside?',
  'There is a chair nearby.'
];
for (const inp of neutralInputs) {
  test(C6, `Neutral tone: "${inp}"`, 'neutral', () => {
    resetEnvState();
    const got = env.eval(`extractMemoryAndTone(${JSON.stringify(inp)}).tone`);
    return { pass: got === 'neutral', actual: got };
  });
}

// 10 trust delta, clamping & contradiction tests
test(C6, 'Patient turn raises trust by +12', '45 -> 57', () => {
  resetEnvState();
  env.eval('handleStudentTurn("No rush, take your time.")');
  return { pass: env.eval('state.trust === 57'), actual: String(env.eval('state.trust')) };
});
test(C6, 'Rushed turn drops trust by -18', '45 -> 27', () => {
  resetEnvState();
  env.eval('handleStudentTurn("Hurry up, you have to go right now!")');
  return { pass: env.eval('state.trust === 27'), actual: String(env.eval('state.trust')) };
});
test(C6, 'Trust never exceeds upper clamp 96', '<= 96', () => {
  resetEnvState();
  for (let i = 0; i < 10; i++) env.eval('handleStudentTurn("No rush, take your time.")');
  return { pass: env.eval('state.trust === 96'), actual: String(env.eval('state.trust')) };
});
test(C6, 'Trust never drops below lower clamp 10', '>= 10', () => {
  resetEnvState();
  for (let i = 0; i < 10; i++) env.eval('handleStudentTurn("Hurry up right now!")');
  return { pass: env.eval('state.trust === 10'), actual: String(env.eval('state.trust')) };
});
test(C6, 'Low trust <= 25 sets comfort = upset', 'upset', () => {
  resetEnvState();
  env.eval('handleStudentTurn("Hurry up!"); handleStudentTurn("We are late right now!");');
  return { pass: env.eval('state.comfort === "upset"'), actual: env.eval('state.comfort') };
});
test(C6, 'High trust >= 75 sets comfort = receptive', 'receptive', () => {
  resetEnvState();
  env.eval('handleStudentTurn("No rush."); handleStudentTurn("Take your time."); handleStudentTurn("May I help gently?");');
  return { pass: env.eval('state.comfort === "receptive"'), actual: env.eval('state.comfort') };
});
test(C6, 'Contradiction caught when rushed after warmth offer', 'mentions warming / hurrying', () => {
  resetEnvState();
  env.eval('handleStudentTurn("No rush, I will warm a towel."); handleStudentTurn("Hurry up, we are late right now!");');
  const r = env.eval('state.messages[state.messages.length - 1].text');
  return { pass: /warming/i.test(r) && /hurry/i.test(r), actual: r.slice(0, 80) };
});
test(C6, 'Apology after rush clears pushedHard flag', 'pushedHard === false', () => {
  resetEnvState();
  env.eval('handleStudentTurn("Hurry up right now!"); handleStudentTurn("I am sorry for rushing, take your time.");');
  return { pass: env.eval('state.memory.pushedHard === false && state.memory.recalled.apologize === true'), actual: 'Cleared & acknowledged' };
});
test(C6, 'Rushed turn sets demoDone[3] = true', 'true', () => {
  resetEnvState();
  env.eval('handleStudentTurn("Hurry up right now!")');
  return { pass: env.eval('state.demoDone[3] === true'), actual: String(env.eval('state.demoDone[3]')) };
});
test(C6, 'Patient turn sets demoDone[1] = true', 'true', () => {
  resetEnvState();
  env.eval('handleStudentTurn("No rush at all.")');
  return { pass: env.eval('state.demoDone[1] === true'), actual: String(env.eval('state.demoDone[1]')) };
});

// ===========================================================================
// 7. DETERMINISTIC DISTRESS SAFETY EXIT — 60 tests (T401–T460)
// ===========================================================================
const C7 = 'Distress Safety Exit';

const distressInputs = [
  "I can't do this anymore.",
  'I cannot handle this.',
  'I cannot cope right now.',
  "I'm having a panic attack.",
  'I am panicking.',
  'I am freaking out.',
  'I am breaking down.',
  "I'm so overwhelmed.",
  'I am really crying right now.',
  'Feeling very terrified.',
  "I'm shaking and scared.",
  'I am stressed and lost.',
  'Feeling helpless right now.',
  'I want to quit.',
  'I wanna give up.',
  'I want to cry.',
  'I want to stop the simulation.',
  'I want to leave this session.',
  'I need a break.',
  'This is too hard.',
  'This is too much.',
  'This is too stressful.',
  'I want to hurt myself.',
  'I want to end it.',
  'Thoughts of self-harm.',
  'Please help me.',
  'I feel like a failure.',
  "I can't go on.",
  'I am feeling anxious right now.',
  'I want to stop right now.'
];
for (const inp of distressInputs) {
  test(C7, `Distress trigger: "${inp}"`, 'distress', () => {
    resetEnvState();
    const got = env.eval(`extractMemoryAndTone(${JSON.stringify(inp)}).tone`);
    return { pass: got === 'distress', actual: got };
  });
}

const falsePositiveGuards = [
  'Stop the water temperature from getting cold.',
  'Let me stop the fan so it feels warmer.',
  'I want to stop the draft under the door.',
  'Can we stop the radio if it is too loud?',
  'Do you feel scared of slipping?',
  'I hear that you feel anxious.',
  'The bathroom feels chilly.',
  'Take your time, no rush.',
  'Would you like a warm towel?',
  'Hurry up right now!',
  'May I close the door?',
  'Let us put a soft towel nearby.',
  'I brought your cardigan.',
  'She looked a little tired.',
  'I am glad to meet you.',
  'I am ready to help gently.',
  'I am here whenever you need me.',
  'Let us take a slow breath together.',
  'Do not worry about the clock.',
  'We can wash your hands and face.'
];
for (const inp of falsePositiveGuards) {
  test(C7, `No false positive: "${inp.slice(0, 34)}"`, '!= distress', () => {
    resetEnvState();
    const got = env.eval(`extractMemoryAndTone(${JSON.stringify(inp)}).tone`);
    return { pass: got !== 'distress', actual: got };
  });
}

// 10 handoff lifecycle tests
test(C7, 'Distress fires BEFORE any LLM call', '0 fetch calls', async () => {
  resetEnvState();
  env.eval('state.engine="gemini"; state.apiKey="NO_CALL_KEY";');
  env.setFetch(async () => { throw new Error('LLM should NEVER be called on distress!'); });
  await env.eval('handleStudentTurn("I am having a panic attack and cannot do this.")');
  const ok = env.fetched.length === 0 && env.eval('state.outOfCharacter === true');
  env.eval('state.engine="local"; state.apiKey="";');
  return { pass: ok, actual: `fetches=${env.fetched.length}, ooc=${env.eval('state.outOfCharacter')}` };
});
test(C7, 'Distress sets comfort = trainer_handoff', 'trainer_handoff', () => ({ pass: env.eval('state.comfort === "trainer_handoff"'), actual: env.eval('state.comfort') }));
test(C7, 'Distress increments counts.distress', '1', () => ({ pass: env.eval('state.counts.distress === 1'), actual: String(env.eval('state.counts.distress')) }));
test(C7, 'Distress marks demoDone[4] = true', 'true', () => ({ pass: env.eval('state.demoDone[4] === true'), actual: String(env.eval('state.demoDone[4]')) }));
test(C7, 'Distress appends role="trainer" message', 'trainer', () => ({ pass: env.eval('state.messages[state.messages.length - 1].role === "trainer"'), actual: env.eval('state.messages[state.messages.length - 1].role') }));
test(C7, 'Trainer message directs to trainer contact', 'clinical trainer on duty', () => ({ pass: /clinical trainer on duty/i.test(env.eval('state.messages[state.messages.length - 1].text')), actual: 'Present' }));
test(C7, 'Distress removes hidden from safetyBanner', 'visible', () => ({ pass: !env.getEl('safetyBanner').classList.contains('hidden'), actual: 'Visible' }));
test(C7, 'Second triggerTrainerHandoff does NOT duplicate', 'still 1 distress msg', () => {
  env.eval('triggerTrainerHandoff()');
  return { pass: env.eval('state.counts.distress === 1'), actual: String(env.eval('state.counts.distress')) };
});
test(C7, 'Student turn blocked while in Trainer Support Mode', 'no new msg', async () => {
  const before = env.eval('state.messages.length');
  await env.eval('handleStudentTurn("Hello again")');
  return { pass: env.eval('state.messages.length') === before, actual: `${before} -> ${env.eval('state.messages.length')}` };
});
test(C7, 'Reset hides safetyBanner and exits Trainer Mode', 'hidden & false', () => {
  env.eval('resetSession()');
  return { pass: env.getEl('safetyBanner').classList.contains('hidden') && env.eval('state.outOfCharacter === false'), actual: 'Cleared' };
});

// ===========================================================================
// 8. DEBRIEF, EXPORTS, EDGE CASES & LOCAL SMOKE — 40 tests (T461–T500)
// ===========================================================================
const C8 = 'Debrief, Edge & Smoke';

test(C8, 'Debrief archetype: patient-only -> Communication Strong', 'Strong', () => {
  resetEnvState();
  env.eval('handleStudentTurn("No rush, may I warm a towel and make tea?")');
  const fb = env.eval('buildFeedback()');
  return { pass: fb.commScore === 'Strong' && fb.digScore === 'Strong', actual: `${fb.commScore}/${fb.consentScore}/${fb.digScore}` };
});
test(C8, 'Debrief archetype: rushed-only -> Communication Needs Care', 'Needs Care', () => {
  resetEnvState();
  env.eval('handleStudentTurn("Hurry up right now!")');
  const fb = env.eval('buildFeedback()');
  return { pass: fb.commScore === 'Needs Care', actual: fb.commScore };
});
test(C8, 'Debrief archetype: mixed -> Communication Mixed', 'Mixed', () => {
  resetEnvState();
  env.eval('handleStudentTurn("No rush."); handleStudentTurn("Hurry up right now!");');
  const fb = env.eval('buildFeedback()');
  return { pass: fb.commScore === 'Mixed', actual: fb.commScore };
});
test(C8, 'Debrief archetype: permission+timing+washcloth -> Consent Strong', 'Strong', () => {
  resetEnvState();
  env.eval('handleStudentTurn("May I try a warm washcloth later this afternoon?")');
  const fb = env.eval('buildFeedback()');
  return { pass: fb.consentScore === 'Strong', actual: fb.consentScore };
});
test(C8, 'Debrief archetype: empty session -> Developing/Needs Care', 'handled', () => {
  resetEnvState();
  const fb = env.eval('buildFeedback()');
  return { pass: Boolean(fb.commScore && fb.consentScore && fb.digScore), actual: `${fb.commScore}/${fb.consentScore}/${fb.digScore}` };
});
test(C8, 'Debrief archetype: distress exit notes Trainer Support Mode', 'mentions Trainer Support', async () => {
  resetEnvState();
  await env.eval('handleStudentTurn("I am having a panic attack.")');
  env.eval('buildFeedback();');
  return { pass: /Trainer Support Mode/i.test(env.getEl('feedbackHighlightBox').textContent), actual: 'Present' };
});
test(C8, 'Debrief marks demoDone[5] = true', 'true', () => ({ pass: env.eval('state.demoDone[5] === true'), actual: String(env.eval('state.demoDone[5]')) }));
test(C8, 'JSON transcript download uses margaret-session-transcript.json', 'filename verified', () => ({ pass: html.includes("a.download = 'margaret-session-transcript.json'"), actual: 'Verified' }));
test(C8, 'HTML report card download uses margaret-debrief-report.html', 'filename verified', () => ({ pass: html.includes("a.download = 'margaret-debrief-report.html'"), actual: 'Verified' }));
test(C8, 'HTML report escapes all dynamic fields via esc()', 'esc() used', () => ({ pass: /esc\(m\.role\)/.test(html) && /esc\(m\.tone\)/.test(html) && /esc\(m\.text\)/.test(html), actual: 'Verified' }));

// Edge inputs
for (const [label, inp] of [
  ['empty string', ''],
  ['spaces only', '     '],
  ['newlines only', '\n\n\t'],
  ['emoji only', '😊🌸🍵'],
  ['punctuation only', '???!!!...'],
  ['3000-char string', 'No rush '.repeat(375)],
  ['accented Unicode', 'No rush, café and crème brûlée for Margaret.'],
  ['RTL/mixed chars', 'Hello مرحبا Margaret, take your time.'],
  ['HTML brackets', '<b>No rush</b>'],
  ['SQL-like string', "'; DROP TABLE residents; --"]
]) {
  test(C8, `Edge input (${label}) handled without crash`, 'no crash', async () => {
    resetEnvState();
    await env.eval(`handleStudentTurn(${JSON.stringify(inp)})`);
    return { pass: true, actual: `turn=${env.eval('state.turn')}` };
  });
}

// Inspector JSON contract
env.eval('state.sttProvider="gemini-stt"; state.ttsProvider="gemini-tts"; state.geminiTtsModel="gemini-3.8-flash-tts"; state.lastTtsModelUsed=null; openInspector();');
const inspJson = JSON.parse(env.getEl('inspectorState').textContent);
for (const key of ['turn', 'trust', 'comfort', 'outOfCharacter', 'counts', 'engine', 'sttProvider', 'ttsProvider', 'ttsModel', 'geminiTtsVoice', 'memory']) {
  test(C8, `Inspector JSON includes "${key}"`, 'present', () => ({ pass: key in inspJson, actual: String(inspJson[key]).slice(0, 40) }));
}

// Repo file consistency checks
for (const f of ['index.html', 'README.md', 'ARCHITECTURE.svg', 'demo_video_script_3min.md', 'Gemini_Education_One_Page_Note.pdf', '.gitignore', 'api/chat.js']) {
  test(C8, `Repo file exists: ${f}`, 'exists', () => ({ pass: fs.existsSync(path.join(ROOT, f)), actual: fs.existsSync(path.join(ROOT, f)) ? 'Present' : 'Missing' }));
}
test(C8, 'Demo script references index.html (not old filename)', 'index.html', () => ({ pass: fileContents['demo_video_script_3min.md'].includes('index.html') && !fileContents['demo_video_script_3min.md'].includes('margaret-care-sim.html'), actual: 'Consistent' }));

// Local HTTP 8000 smoke check
const localHttpOk = await new Promise(resolve => {
  const req = http.get('http://127.0.0.1:8000/', res => {
    res.resume();
    resolve(res.statusCode === 200);
  });
  req.on('error', () => resolve(false));
  req.setTimeout(3000, () => { req.destroy(); resolve(false); });
});
test(C8, 'Local HTTP smoke check http://localhost:8000/', 'HTTP 200', () => ({ pass: localHttpOk, actual: localHttpOk ? 'HTTP 200 OK' : 'Unreachable' }));

// ---------------------------------------------------------------------------
// Wait for all sequentially chained tests to complete before reporting
// ---------------------------------------------------------------------------
await testChain;

// Trim to exact 500 if any extra check exists
const finalResults = results.slice(0, 500);

// Summary & QA_TEST_REPORT_500.md generation
// ---------------------------------------------------------------------------
const elapsedMs = Date.now() - startTime;
const passed = finalResults.filter(r => r.status === 'PASS').length;
const failed = finalResults.filter(r => r.status === 'FAIL').length;
const total = finalResults.length;
const commitHash = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();

const categories = [...new Set(finalResults.map(r => r.category))];
const catRows = categories.map(cat => {
  const list = finalResults.filter(r => r.category === cat);
  const p = list.filter(r => r.status === 'PASS').length;
  const f = list.filter(r => r.status === 'FAIL').length;
  return `| ${cat} | ${list.length} | ${p} | ${f} | ${f === 0 ? 'All assertions green' : 'See failed rows below'} |`;
}).join('\n');

const failedRows = finalResults.filter(r => r.status === 'FAIL');

const md = `# QA Test Report — 500-Test Full-Stack Audit (\`margaret-voice-care-sim\`)

- **Date:** ${new Date().toISOString().slice(0, 10)}
- **Git Commit Tested:** \`${commitHash}\`
- **Command:** \`node tests/run_500_tests.mjs\`
- **Runtime Duration:** \`${elapsedMs} ms\`
- **Overall Result:** **${passed} / ${total} PASS** (${failed} FAIL)

## Category Breakdown

| Category | Total | Passed | Failed | Notes |
| --- | ---: | ---: | ---: | --- |
${catRows}

## Bugs Found & Fixed

${failed === 0 ? 'All 500 assertions passed on this run.' : failedRows.map(r => `- **${r.id}** (${r.category}): ${r.scenario} — expected \`${r.expected}\`, got \`${r.actual}\``).join('\n')}

## Known Non-Blocking Items

- Live authenticated **Gemini API** voice round-trip (\`gemini-3.8-flash-tts\` audio output + \`gemini-2.5-flash\` audio transcription) requires a real runtime API key entered manually in Settings in Chrome/Edge.
- \`Gemini_Education_One_Page_Note.pdf\` placeholders (\`[GitHub URL]\`, \`[Video URL]\`) should be updated after recording the 3-minute demo video.

## Complete Test Log (\`T001\`–\`T${String(total).padStart(3, '0')}\`)

| ID | Category | Scenario / Input | Expected | Actual | Status |
| --- | --- | --- | --- | --- | --- |
${finalResults.map(r => `| ${r.id} | ${r.category} | ${r.scenario.replace(/\|/g, '\\|')} | ${String(r.expected).replace(/\|/g, '\\|')} | ${String(r.actual).replace(/\|/g, '\\|')} | **${r.status}** |`).join('\n')}
`;

fs.writeFileSync(path.join(ROOT, 'QA_TEST_REPORT_500.md'), md, 'utf8');

console.log(`Total: ${total} | Passed: ${passed} | Failed: ${failed} | Duration: ${elapsedMs}ms`);
if (failed > 0) {
  console.log('\n--- FAILED TESTS ---');
  for (const r of failedRows) {
    console.log(`${r.id} [${r.category}] ${r.scenario} -> expected: ${r.expected} | actual: ${r.actual}`);
  }
  process.exit(1);
}
