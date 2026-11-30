const express = require('express');
const fs = require('fs');
const path = require('path');
const { verify } = require('./lib');

const products = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'products.json'), 'utf8'));
const KEY = (process.env.ANTHROPIC_API_KEY || '').trim();
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
const app = express();
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Optional: let Claude extract product / price / discount from messy multilingual speech.
async function llmParse(transcript) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: MODEL, max_tokens: 200,
      system: 'Extract JSON only: {"product_query": English product name, "shelf_price": number|null, "shelf_discount_pct": number|null} from a shopper speaking in any Indian language. No prose.',
      messages: [{ role: 'user', content: transcript }]
    })
  });
  if (!r.ok) throw new Error('LLM HTTP ' + r.status);
  const data = await r.json();
  return JSON.parse(data.content.map(c => c.text || '').join('').replace(/```json|```/g, '').trim());
}

app.get('/api/health', (_q, res) => res.json({ ok: true }));
app.get('/api/config', (_q, res) => res.json({ llm: KEY ? 'enabled' : 'key not set', products: products.length }));

app.post('/api/verify', async (req, res) => {
  const transcript = String(req.body?.transcript || '').slice(0, 300).trim();
  const lang = ['en','hi','pa','bn','ta','te','mr','gu','kn','ml'].includes(req.body?.lang) ? req.body.lang : 'en';
  if (!transcript) return res.status(400).json({ error: 'empty transcript' });
  let parsed = null, engine = 'rules';
  if (KEY) { try { parsed = await llmParse(transcript); engine = 'claude'; } catch (e) { console.warn('LLM fallback:', e.message); } }
  res.json({ ...verify(transcript, products, lang, parsed), engine });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Voice Price Check on http://localhost:${port} (LLM: ${KEY ? 'on' : 'key not set'})`));
