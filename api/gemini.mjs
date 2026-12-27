// Vercel Serverless Function: Gemini proxy seguro para Recolecta.
const MODEL_DEFAULT = 'gemini-3.5-flash-lite';
const MAX_BODY_BYTES = 400_000;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 12;
const requestsByIp = new Map();

function send(res, status, payload, extraHeaders = {}) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [name, value] of Object.entries(extraHeaders)) res.setHeader(name, value);
  return res.status(status).json(payload);
}

function getClientIp(req) {
  return req.headers['x-real-ip'] ||
    (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    'unknown';
}

function rateLimited(ip) {
  const now = Date.now();
  const recent = (requestsByIp.get(ip) || []).filter(t => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    requestsByIp.set(ip, recent);
    return true;
  }
  recent.push(now);
  requestsByIp.set(ip, recent);
  // Evita que el mapa de IP crezca indefinidamente en una instancia caliente.
  if (requestsByIp.size > 1000) {
    for (const [key, times] of requestsByIp) {
      if (!times.some(t => now - t < RATE_WINDOW_MS)) requestsByIp.delete(key);
    }
  }
  return false;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { error: { message: 'Método no permitido.' } });
  }

  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const origin = req.headers.origin;
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return send(res, 403, { error: { message: 'Origen no permitido.' } });
      }
    } catch {
      return send(res, 403, { error: { message: 'Origen no válido.' } });
    }
  }

  const ip = getClientIp(req);
  if (rateLimited(ip)) {
    return send(res, 429, { error: { message: 'Has enviado demasiadas consultas. Espera un minuto e inténtalo de nuevo.' } }, { 'Retry-After': '60' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); }
    catch { return send(res, 400, { error: { message: 'El cuerpo de la solicitud no es JSON válido.' } }); }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return send(res, 400, { error: { message: 'Solicitud inválida.' } });
  }
  let serialized;
  try { serialized = JSON.stringify(body); }
  catch { return send(res, 400, { error: { message: 'Solicitud inválida.' } }); }
  if (Buffer.byteLength(serialized, 'utf8') > MAX_BODY_BYTES) {
    return send(res, 413, { error: { message: 'La solicitud es demasiado grande.' } });
  }

  if (!Array.isArray(body.contents) || body.contents.length < 1 || body.contents.length > 24) {
    return send(res, 400, { error: { message: 'El historial de conversación no es válido.' } });
  }
  for (const item of body.contents) {
    if (!item || !['user', 'model'].includes(item.role) || !Array.isArray(item.parts) ||
        item.parts.length < 1 || item.parts.some(part => !part || typeof part.text !== 'string')) {
      return send(res, 400, { error: { message: 'El formato del historial no es válido.' } });
    }
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return send(res, 500, { error: { message: 'El servidor no tiene configurada la variable GEMINI_API_KEY en Vercel.' } });
  }

  const model = typeof body.model === 'string' && /^gemini-[a-z0-9.-]+$/i.test(body.model)
    ? body.model
    : MODEL_DEFAULT;
  delete body.model;
  body.generationConfig = {
    ...(body.generationConfig || {}),
    maxOutputTokens: Math.max(1, Math.min(Number(body.generationConfig?.maxOutputTokens) || 4096, 4096))
  };

  try {
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(55_000)
      }
    );
    const responseText = await upstream.text();
    let responseJson;
    try { responseJson = JSON.parse(responseText); }
    catch { responseJson = { error: { message: 'Gemini devolvió una respuesta no válida.' } }; }
    return send(res, upstream.status, responseJson);
  } catch (error) {
    return send(res, 502, { error: { message: 'No se pudo contactar a Gemini. Inténtalo nuevamente.' } });
  }
}
