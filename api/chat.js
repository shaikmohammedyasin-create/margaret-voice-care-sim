// Vercel Serverless Function — Secure server-side proxy for Gemini 3.8 Pro / Flash (fallback: Gemini 2.5 Flash).
// Reads GEMINI_API_KEY from environment variables so no API key is ever exposed in the browser or Git.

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

  const contents = Array.isArray(body?.contents) ? body.contents.slice(-10) : [];
  if (!contents.length) {
    return res.status(400).json({ error: 'Missing conversation contents.' });
  }

  const sanitizedContents = contents.map(item => ({
    role: item?.role === 'model' ? 'model' : 'user',
    parts: [{ text: String(item?.parts?.[0]?.text || '').slice(0, 1200) }]
  }));

  const m = body?.memory && typeof body.memory === 'object' ? body.memory : {};
  const trust = Math.max(0, Math.min(100, Number(body?.trust) || 45));
  const trainerContact = String(body?.trainerContact || 'your clinical trainer on duty').slice(0, 120);

  const sysPrompt = `You are Margaret, a fictional 82-year-old resident with mild memory loss reluctant to shower because she feels cold and values privacy.
Return ONLY valid JSON: {"reply":"1-3 short warm spoken sentences","trustDelta":integer -20..15,"outOfCharacter":boolean,"recalledFact":string|null,"comfort":"guarded"|"reluctant"|"warming"|"receptive"|"upset"}.
Memory: studentName=${String(m.studentName || 'unknown').slice(0, 40)}, offeredWarmth=${Boolean(m.offeredWarmth)}, offeredTea=${Boolean(m.offeredTea)}, offeredPrivacy=${Boolean(m.offeredPrivacy)}, offeredAlternative=${Boolean(m.offeredAlternative)}, trust=${trust}/100.
If student seems genuinely distressed, set outOfCharacter=true and step out of character directing them to ${trainerContact}.`;

  try {
    const ALLOWED_MODELS = new Set(['gemini-3.8-pro', 'gemini-3.8-flash', 'gemini-3.1-pro-preview', 'gemini-2.5-flash']);
    const requestedModel = typeof body?.model === 'string' && ALLOWED_MODELS.has(body.model) ? body.model : 'gemini-3.8-pro';
    const models = [...new Set([requestedModel, 'gemini-3.8-flash', 'gemini-2.5-flash'])];
    let lastStatus = 0;
    let data = null;
    let modelUsed = null;
    for (const model of models) {
      const generationConfig = model === 'gemini-2.5-flash'
        ? { responseMimeType: 'application/json', temperature: 0.65, maxOutputTokens: 512, thinkingConfig: { thinkingBudget: 0 } }
        : { responseMimeType: 'application/json', temperature: 0.65, maxOutputTokens: 512 };
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sysPrompt }] },
            contents: sanitizedContents,
            generationConfig
          })
        }
      );
      if (resp.ok) {
        data = await resp.json();
        modelUsed = model;
        break;
      }
      lastStatus = resp.status;
    }

    if (!data) {
      return res.status(502).json({ error: `Upstream Gemini error (HTTP ${lastStatus})` });
    }
    const raw = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '')
      .replace(/```json|```/g, '')
      .trim();
    const parsed = JSON.parse(raw);

    if (typeof parsed?.reply !== 'string' || !parsed.reply.trim()) {
      return res.status(502).json({ error: 'Upstream returned an empty reply.' });
    }

    const allowedComfort = ['guarded', 'reluctant', 'warming', 'receptive', 'upset'];
    return res.status(200).json({
      reply: parsed.reply.trim(),
      trustDelta: Math.max(-20, Math.min(15, Number(parsed.trustDelta) || 0)),
      outOfCharacter: Boolean(parsed.outOfCharacter),
      recalledFact: typeof parsed.recalledFact === 'string' && parsed.recalledFact.trim() ? parsed.recalledFact.trim().slice(0, 120) : null,
      comfort: allowedComfort.includes(parsed.comfort) ? parsed.comfort : 'guarded',
      modelUsed
    });
  } catch (_) {
    return res.status(502).json({ error: 'Failed to reach Gemini API.' });
  }
}
