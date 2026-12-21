export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: 'missing_key' });
  const { message, system } = req.body || {};
  if (!message) return res.status(400).json({ error: 'empty' });
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: (system || '') + '\n\nCliente perguntou: ' + String(message).slice(0, 1000) }] }] })
    });
    const data = await r.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) return res.status(502).json({ error: 'upstream' });
    return res.status(200).json({ reply });
  } catch {
    return res.status(502).json({ error: 'upstream' });
  }
}
