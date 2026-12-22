// LBC Ultra AI chat proxy for lbchub.site (lumina-ultra).
// The browser calls POST /api/chat on this same origin; this serverless
// function forwards to the unified LBC AI API with the server-side
// LBC_API_KEY. The key never reaches the browser and is never logged.

const LBC_AI_API_URL = 'https://lbc-ai-api.vercel.app/v1/chat';
const MAX_INPUT_CHARS = 4000;
const ALLOWED_TIERS = new Set(['fast', 'balanced']);
const INSTRUCTIONS =
  'You are LBC Ultra AI, the builder-intelligence assistant for lbchub.site. ' +
  'Help builders research, validate, and ship ideas in the LBC ecosystem. ' +
  'Be concise, practical, and honest about what you cannot verify. ' +
  'Do not invent citations, links, prices, or live data.';

// Best-effort per-IP rate limit (per warm instance).
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const windowMs = 60_000;
  const limit = 20;
  const recent = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > limit;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed. Use POST.' });
  }

  const apiKey = process.env.LBC_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      ok: false,
      error:
        'LBC Ultra AI is not set up yet: LBC_API_KEY is missing in this ' +
        "deployment's environment variables. Add it in Vercel (Production) and redeploy.",
    });
  }

  const ip =
    (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  if (rateLimited(ip)) {
    return res.status(429).json({ ok: false, error: 'Too many requests. Please wait a minute and try again.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = null;
    }
  }
  const input = typeof body?.input === 'string' ? body.input.trim() : '';
  if (!input) {
    return res.status(400).json({ ok: false, error: 'Please enter a message.' });
  }
  const tier = ALLOWED_TIERS.has(body?.tier) ? body.tier : 'fast';

  try {
    const upstream = await fetch(LBC_AI_API_URL, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        input: input.slice(0, MAX_INPUT_CHARS),
        tier,
        instructions: INSTRUCTIONS,
      }),
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const message =
        upstream.status === 401
          ? 'LBC Ultra AI authentication failed on the server. Check that LBC_API_KEY matches the lbc-ai-api deployment.'
          : data.error || 'The LBC AI API request failed. Please try again.';
      return res.status(upstream.status === 401 ? 502 : upstream.status).json({ ok: false, error: message });
    }
    const text = typeof data.text === 'string' ? data.text : '';
    if (!text) {
      return res.status(502).json({ ok: false, error: 'The LBC AI API returned an empty reply. Please try again.' });
    }
    return res.status(200).json({ ok: true, text, model: data.model, tier: data.tier || tier });
  } catch {
    return res.status(502).json({ ok: false, error: 'Could not reach the LBC AI API. Please try again.' });
  }
}
