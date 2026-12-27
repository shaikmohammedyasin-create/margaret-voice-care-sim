// Vercel Serverless Function — Secure server-side proxy for Gemini Native TTS.
// Uses GEMINI_API_KEY from server environment variables so no API key is ever exposed in the browser or Git.
// Margaret is locked to the mature 82yo grandmother voice (Vindemiatrix); Trainer safety exit uses Charon.

const ALLOWED_TTS_MODELS = new Set(['gemini-3.8-flash-tts', 'gemini-2.5-flash-preview-tts']);

function buildStyle(role, comfort, trust) {
  if (role === 'trainer') {
    return 'calm, steady, reassuring clinical trainer speaking clearly and empathetically';
  }
  if (comfort === 'upset' || trust <= 30) {
    return 'soft, flustered, slightly tremulous 82-year-old grandmother speaking quietly and defensively with short nervous pauses; mature elderly female voice';
  }
  return 'warm, gentle, slightly frail 82-year-old grandmother speaking softly in an unhurried cadence with tender, natural hesitation; mature elderly female timbre, never youthful or robotic';
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (_) {
      return res.status(400).json({ error: 'Invalid JSON body.' });
    }
  }

  const text = String(body?.text || '').trim().slice(0, 1200);
  if (!text) {
    return res.status(400).json({ error: 'Missing spoken text.' });
  }

  const role = body?.role === 'trainer' ? 'trainer' : 'margaret';
  const voiceName = role === 'trainer' ? 'Charon' : 'Vindemiatrix';
  const comfort = typeof body?.comfort === 'string' ? body.comfort : 'guarded';
  const trust = Math.max(0, Math.min(100, Number(body?.trust) || 45));
  const style = buildStyle(role, comfort, trust);

  const requested = typeof body?.model === 'string' && ALLOWED_TTS_MODELS.has(body.model)
    ? body.model
    : 'gemini-3.8-flash-tts';
  const models = [...new Set([requested, 'gemini-2.5-flash-preview-tts'])];

  let lastStatus = 0;
  try {
    for (const model of models) {
      const is38 = model === 'gemini-3.8-flash-tts';
      const payload = is38
        ? {
            contents: [{ parts: [{ text, speech_metadata: { style } }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
            }
          }
        : {
            contents: [{ parts: [{ text: `Speak as a ${style}: ${text}` }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              temperature: 1,
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
            }
          };

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined,
          body: JSON.stringify(payload)
        }
      );

      if (resp.ok) {
        const data = await resp.json();
        const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (inline?.data) {
          return res.status(200).json({
            audioData: inline.data,
            mimeType: inline.mimeType || 'audio/L16;codec=pcm;rate=24000',
            modelUsed: model,
            voiceName
          });
        }
        lastStatus = 502;
        continue;
      }
      lastStatus = resp.status;
    }

    return res.status(502).json({ error: `Upstream Gemini TTS error (HTTP ${lastStatus})` });
  } catch (_) {
    return res.status(502).json({ error: 'Failed to reach Gemini TTS API.' });
  }
}
