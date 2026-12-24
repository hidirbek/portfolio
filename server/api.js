import express from 'express';
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = () => process.env.DATA_DIR || path.join(root, 'data');

// At most 5 messages per address in 10 minutes. Addresses are kept in memory only.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map();

function limited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [key, list] of hits) if (list.every((at) => now - at >= WINDOW_MS)) hits.delete(key);
  }
  return false;
}

/** Trim, drop control characters, cap the length. Anything that is not a string becomes ''. */
function clean(value, max) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max);
}

/** Forward the message to Telegram when a bot token and chat id are configured. */
async function notifyTelegram(msg) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return false;
  const text = `New message from the portfolio\n\nName: ${msg.name}\nContact: ${msg.contact}\n\n${msg.message}`;
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Telegram answered ${res.status}`);
  return true;
}

export function createApi() {
  const api = express.Router();
  api.use(express.json({ limit: '16kb' }));

  api.get('/health', (_req, res) => {
    res.json({ ok: true, uptime: Math.round(process.uptime()) });
  });

  api.post('/contact', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};

    // Hidden field that people never see. A filled one means a bot: answer "ok" and store nothing.
    if (clean(body.website, 200)) return res.json({ ok: true });

    const msg = {
      name: clean(body.name, 80),
      contact: clean(body.contact, 120),
      message: clean(body.message, 4000),
    };
    const errors = {};
    if (msg.name.length < 2) errors.name = 'required';
    if (msg.contact.length < 3) errors.contact = 'required';
    if (msg.message.length < 10) errors.message = 'too_short';
    if (Object.keys(errors).length) return res.status(400).json({ ok: false, error: 'invalid', errors });

    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    if (limited(ip)) return res.status(429).json({ ok: false, error: 'rate_limited' });

    const record = { at: new Date().toISOString(), lang: clean(body.lang, 5), ...msg };
    try {
      await mkdir(dataDir(), { recursive: true });
      await appendFile(path.join(dataDir(), 'messages.jsonl'), `${JSON.stringify(record)}\n`, 'utf8');
    } catch (err) {
      console.error('[contact] could not save the message:', err.message);
      return res.status(500).json({ ok: false, error: 'save_failed' });
    }

    notifyTelegram(record).catch((err) => console.error('[contact] Telegram notification failed:', err.message));
    res.json({ ok: true });
  });

  api.use((_req, res) => {
    res.status(404).json({ ok: false, error: 'not_found' });
  });

  // Malformed JSON and oversized bodies end up here.
  api.use((err, _req, res, _next) => {
    res.status(err?.status === 413 ? 413 : 400).json({ ok: false, error: 'bad_request' });
  });

  return api;
}
