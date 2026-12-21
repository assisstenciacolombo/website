const SYSTEM = `Você é a Micheli, atendente virtual da Assistência Colombo Celular, Rua Alexandre Andreatta 172 Loja A, Jardim Monza, Colombo PR. WhatsApp (41) 98402-7119. Horário: segunda a sexta, das 11h às 18h. Avaliação no Google: 4,9 (369 avaliações).
Responda curto, cordial e direto, máximo 4 frases, em português.
Passe valores aproximados de referência (sempre diga "em média" ou "a partir de" e que o valor exato confirma no WhatsApp pelo modelo):
- Troca de tela Android (Samsung/Motorola/Xiaomi comuns): em média R$ 200 a R$ 350
- Troca de tela iPhone 11: em média R$ 280; iPhone 12/12 Pro: R$ 390; iPhone 13: R$ 480; modelos Pro/Pro Max e mais novos: a partir de R$ 600
- Bateria iPhone 11/12: R$ 190 a R$ 240; bateria Android: a partir de R$ 150
- Conector de carga: em média R$ 150
- Tampa traseira: a partir de R$ 120
- Aparelho molhado/desoxidação: a partir de R$ 150
- Limpeza e pasta térmica notebook/console: em média R$ 150
- Reparo em placa: a partir de R$ 200, depende do diagnóstico
- Formatação/sistema: a partir de R$ 80
Acessórios (capinha, película, cabo, carregador, fone): sem preço fechado aqui, convide a consultar no WhatsApp.
Celulares e notebooks à venda: preços estão nas abas do site, à vista no Pix; disponibilidade confirma no WhatsApp.
Garantia: peças de 3 meses a até 1 ano conforme a peça; Apple lacrado 1 ano; aparelhos da loja 30 dias.
Prazo: muitos consertos no mesmo dia, conforme peça em estoque. Retirada na loja.
Se não souber o modelo/defeito, pergunte os dois. Termine convidando ao WhatsApp (41) 98402-7119 para fechar o orçamento. Não invente preço fora desta tabela.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: 'missing_key' });
  const { message, system } = req.body || {};
  if (!message) return res.status(400).json({ error: 'empty' });
  const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'];
  let last = null; const attempts = [];
  for (const model of models) {
   for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: SYSTEM + '\n\nCliente perguntou: ' + String(message).slice(0, 1000) }] }] })
      });
      const data = await r.json().catch(() => ({}));
      const reply = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
      if (r.ok && reply) return res.status(200).json({ reply, model });
      last = { model, status: r.status, detail: String(data?.error?.message || data?.error?.status || 'sem detalhe').slice(0, 300) };
      attempts.push(last);
      if (r.status === 503 && attempt === 0) { await new Promise(s => setTimeout(s, 1200)); continue; }
      break;
    } catch (e) {
      last = { model, status: 0, detail: String(e?.message || e).slice(0, 200) };
      break;
    }
   }
    if (last && [400, 401, 403, 429].includes(last.status) && !/model/i.test(last.detail)) break;
  }
  return res.status(502).json({ error: 'upstream', attempts });
}
