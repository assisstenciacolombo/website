export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: 'missing_key' });
  const { message, system } = req.body || {};
  if (!message) return res.status(400).json({ error: 'empty' });
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
  let last = null; const attempts = [];
  for (const model of models) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: (system || '') + '\n\nCliente perguntou: ' + String(message).slice(0, 1000) }] }] })
      });
      const data = await r.json().catch(() => ({}));
      const reply = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
      if (r.ok && reply) return res.status(200).json({ reply, model });
      last = { model, status: r.status, detail: String(data?.error?.message || data?.error?.status || 'sem detalhe').slice(0, 300) };
      attempts.push(last);
      if ([400, 401, 403, 429].includes(r.status) && !/model/i.test(last.detail)) break;
    } catch (e) {
      last = { model, status: 0, detail: String(e?.message || e).slice(0, 200) };
    }
  }
  return res.status(502).json({ error: 'upstream', attempts });
}
