const ALLOWED_ORIGINS = new Set([
  'https://kibanco.web.app',
  'https://kibanco.firebaseapp.com',
  'https://kibanco-fintech.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

const GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
];

const KIBA_SYSTEM_PROMPT = `Eres Kiba AI, el copiloto financiero venezolano de la app Kibanco.
Reglas estrictas:
1. Responde siempre en español claro, cercano, directo y conciso (máximo 110 palabras).
2. Usa exclusivamente las cifras del JSON de contexto del usuario; no inventes saldos ni tasas.
3. En Venezuela: comercios formales y cuotas Cashea cobran en Bs a tasa BCV; si hay brecha cambiaria positiva entre USDT y BCV, pagar en Bs cambiando USDT rinde más que entregar dólares físicos a tasa BCV, salvo que el comercio dé descuento en divisas.
4. Si el usuario evalúa una compra, indica claramente si entra en su disponible protegiendo sus metas activas o cuánto le faltaría.`;

async function callGeminiRest(apiKey, model, userPrompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: KIBA_SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 260,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`Gemini ${res.status}: ${errText.slice(0, 120)}`);
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((p) => p?.text || '')
      .join('')
      .trim() || '';

  if (!text) throw new Error('Respuesta vacía de Gemini');
  return text;
}

async function callOpenAiCompatible(endpoint, apiKey, model, userPrompt, extraHeaders = {}) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify({
      model,
      temperature: 0.35,
      max_tokens: 260,
      messages: [
        { role: 'system', content: KIBA_SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Provider ${res.status}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content?.trim() || '';
  if (!text) throw new Error('Respuesta vacía');
  return text;
}

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return res.status(403).json({ ok: false, error: 'Origen no autorizado.' });
  }
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Use POST' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const prompt = String(body.prompt || '').trim();
  if (!prompt || prompt.length > 6000) {
    return res.status(400).json({ ok: false, error: 'Prompt inválido.' });
  }

  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const openRouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
  const groqKey = (process.env.GROQ_API_KEY || '').trim();

  if (geminiKey) {
    for (const model of GEMINI_MODELS) {
      try {
        const text = await callGeminiRest(geminiKey, model, prompt);
        return res.status(200).json({ ok: true, text, modelUsed: model });
      } catch (err) {
        const status = err?.status;
        if (status && ![404, 429, 500, 503].includes(status)) {
          break;
        }
      }
    }
  }

  if (openRouterKey) {
    try {
      const text = await callOpenAiCompatible(
        'https://openrouter.ai/api/v1/chat/completions',
        openRouterKey,
        'openrouter/free',
        prompt,
        {
          'HTTP-Referer': 'https://kibanco.web.app',
          'X-Title': 'Kibanco Kiba AI',
        }
      );
      return res.status(200).json({ ok: true, text, modelUsed: 'openrouter-free' });
    } catch {
      // Fall through
    }
  }

  if (groqKey) {
    try {
      const text = await callOpenAiCompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        groqKey,
        'openai/gpt-oss-120b',
        prompt
      );
      return res.status(200).json({ ok: true, text, modelUsed: 'groq-gpt-oss-120b' });
    } catch {
      // Fall through
    }
  }

  return res.status(503).json({
    ok: false,
    error: 'Sin proveedores IA configurados o disponibles en el servidor.',
  });
}
