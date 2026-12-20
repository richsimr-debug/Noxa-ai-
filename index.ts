import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';

const key = process.env.ANTHROPIC_API_KEY;
const client = key ? new Anthropic({ apiKey: key }) : null;
const models = (process.env.NEXA_MODELS ?? 'claude-fable-5-2,claude-opus-5-5,claude-sonnet-5-5').split(',').map(s => s.trim()).filter(Boolean);
const system = process.env.NEXA_SYSTEM ?? 'You are NEXA, a clear, capable and honest AI assistant.';
const app = express();
app.use(express.json({ limit: '25mb' }));

app.get('/api/status', async (_req, res) => {
  const base = { configured: !!client, models, defaultModel: models[0] };
  if (!client) return res.json({ ...base, ok: false, error: 'ANTHROPIC_API_KEY is not set on the server.' });
  try { await client.models.list({ limit: 1 }); res.json({ ...base, ok: true }); }
  catch (e: any) { res.json({ ...base, ok: false, error: e?.message ?? 'Could not reach the API.' }); }
});

app.post('/api/chat', async (req, res) => {
  if (!client) return res.status(503).json({ error: 'Server has no ANTHROPIC_API_KEY configured.' });
  const { model, messages } = req.body ?? {};
  if (!models.includes(model)) return res.status(400).json({ error: 'Unknown model.' });
  if (!Array.isArray(messages) || !messages.length || messages[messages.length - 1].role !== 'user')
    return res.status(400).json({ error: 'Invalid messages.' });
  const msgs = messages.map((m: any) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: m.role === 'assistant' ? String(m.text) : [
      ...(m.images ?? []).map((i: any) => ({ type: 'image', source: { type: 'base64', media_type: i.mime, data: i.data } })),
      { type: 'text', text: String(m.text || '(image)') },
    ],
  })) as Anthropic.MessageParam[];
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  const send = (o: object) => res.write(`data: ${JSON.stringify(o)}\n\n`);
  try {
    const stream = client.messages.stream({ model, max_tokens: 8192, system, messages: msgs });
    res.on('close', () => stream.abort());
    stream.on('text', t => send({ t }));
    await stream.finalMessage();
  } catch (e: any) {
    if (!res.destroyed) send({ error: e?.message ?? 'Request failed.' });
  }
  res.end();
});

const dist = path.resolve('dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}
app.listen(Number(process.env.PORT ?? 8787), () => console.log('NEXA AI server running'));
