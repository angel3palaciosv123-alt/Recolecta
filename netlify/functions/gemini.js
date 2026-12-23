/* Intermediario entre Recolecta y Gemini.
   La clave se lee de la variable de entorno GEMINI_API_KEY de Netlify; si no existe, se usa CLAVE_RESPALDO.
   Este archivo se ejecuta en el servidor: la clave no llega al navegador. No suba este archivo a un repositorio público. */
const CLAVE_RESPALDO = 'AQ.Ab8RN6LJdgsUcWk1OhGNpQaaiiW1jK_yeSh8oUhK1dpd-upCpA';
const MODELO = 'gemini-2.5-flash';
const json = (c, o) => ({ statusCode: c, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });

exports.handler = async (ev) => {
  if (ev.httpMethod !== 'POST') return json(405, { error: { message: 'Método no permitido.' } });
  /* solo se atienden solicitudes que vengan de este mismo sitio */
  const h = ev.headers || {}, host = h.host || '', org = h.origin || h.referer || '';
  if (org && host && !org.includes('//' + host)) return json(403, { error: { message: 'Origen no permitido.' } });
  const key = process.env.GEMINI_API_KEY || CLAVE_RESPALDO;
  if (!key) return json(500, { error: { message: 'Falta la clave de Gemini en el servidor.' } });
  if ((ev.body || '').length > 400000) return json(413, { error: { message: 'Solicitud demasiado grande.' } });
  let b; try { b = JSON.parse(ev.body || '{}'); } catch (e) { return json(400, { error: { message: 'Solicitud inválida.' } }); }
  const model = /^gemini-[a-z0-9.\-]+$/i.test(b.model || '') ? b.model : MODELO;
  delete b.model;
  b.generationConfig = Object.assign({}, b.generationConfig, { maxOutputTokens: 4096 });
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(b)
    });
    return { statusCode: r.status, headers: { 'Content-Type': 'application/json' }, body: await r.text() };
  } catch (e) {
    return json(502, { error: { message: 'No se pudo contactar a Gemini.' } });
  }
};
