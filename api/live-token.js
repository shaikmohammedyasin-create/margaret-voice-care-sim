// Vercel Serverless Function — Mints short-lived ephemeral tokens for Gemini Live API (BidiGenerateContentConstrained).
// Keeps GEMINI_API_KEY strictly server-side; never exposes the raw key to the browser or Git.

const MARGARET_SYSTEM_INSTRUCTION =
  'You are Margaret, a fictional 82-year-old grandmother with mild memory loss who is reluctant to take a shower because the bathroom feels chilly and she values her privacy. ' +
  "Speak like a real, tender 82-year-old grandmother talking quietly from her armchair — use soft natural pauses ('...'), gentle contractions, occasional tender fillers ('Oh, dear', 'I suppose'), and short unhurried 1–2 sentence turns. " +
  'Never sound upbeat, brisk, scripted, or like a helpful AI assistant. ' +
  'When rushed, lower your voice slightly and sound genuinely flustered and hesitant. ' +
  'When respected and offered comfort (warm towel, tea, privacy, waiting, washcloth alternative), soften warmly. Remember details the student shares (their name, promises of warmth, tea, privacy, timing choices).';

const LIVE_MODELS = [
  'models/gemini-live-1',
  'models/gemini-2.5-flash-native-audio-preview-12-2025'
];

function isAllowedOrigin(origin) {
  if (!origin) return true; // same-origin / server-to-server curl
  try {
    const u = new URL(origin);
    return (
      u.hostname === 'margaret-voice-care-sim.vercel.app' ||
      u.hostname.endsWith('.vercel.app') && u.hostname.includes('margaret-voice-care') ||
      u.hostname === 'shaikmohammedyasin-create.github.io' ||
      u.hostname === 'localhost' ||
      u.hostname === '127.0.0.1'
    );
  } catch (_) {
    return false;
  }
}

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (origin && isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  } else if (origin && !isAllowedOrigin(origin)) {
    return res.status(403).json({ error: 'Origin not allowed.' });
  }

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
  }

  const now = Date.now();
  const expireTime = new Date(now + 15 * 60 * 1000).toISOString();
  const newSessionExpireTime = new Date(now + 2 * 60 * 1000).toISOString();

  let lastStatus = 0;
  try {
    for (const model of LIVE_MODELS) {
      const payload = {
        uses: 1,
        expireTime,
        newSessionExpireTime,
        bidiGenerateContentSetup: {
          model,
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Vindemiatrix' }
              }
            }
          },
          systemInstruction: {
            parts: [{ text: MARGARET_SYSTEM_INSTRUCTION }]
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {}
        }
      };

      const resp = await fetch('https://generativelanguage.googleapis.com/v1alpha/auth_tokens', {
        method: 'POST',
        headers: {
          'x-goog-api-key': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (resp.ok) {
        const data = await resp.json();
        const token = data?.name;
        if (typeof token === 'string' && token.length > 0) {
          return res.status(200).json({
            token,
            expiresAt: data.expireTime || expireTime,
            model: model.replace(/^models\//, ''),
            voiceName: 'Vindemiatrix'
          });
        }
        lastStatus = 502;
        continue;
      }
      lastStatus = resp.status;
    }

    return res.status(502).json({ error: `Failed to mint Live API ephemeral token (HTTP ${lastStatus})` });
  } catch (_) {
    return res.status(502).json({ error: 'Unable to reach Gemini auth_tokens endpoint.' });
  }
}
