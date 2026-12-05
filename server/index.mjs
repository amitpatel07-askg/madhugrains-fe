// Madhu Grains website backend (runs on Render; see README.md).
// Public:  POST /api/v1/contact | /orders | /visitors | /chat | /chat/lead,  GET /api/v1/chat/history/:id,
//          GET /api/v1/tts/settings/public, GET /health
// Admin:   POST /api/v1/admin/login, then everything under /api/v1/admin/* with "Authorization: Bearer <token>"
// Every new lead is saved and sent to you (Telegram / email / webhook, see notify.mjs).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeStore, KINDS } from './store.mjs';
import { makeNotifier } from './notify.mjs';
import { makeAuth } from './auth.mjs';
import { makeChat } from './chat.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const env = { ...readEnv(path.join(HERE, '.env')), ...process.env };   // .env only for local testing; Render sets real env vars
function readEnv(f) {
  const o = {};
  if (fs.existsSync(f)) for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) o[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return o;
}

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const store = await makeStore({ databaseUrl: env.DATABASE_URL, dataDir: env.DATA_DIR || path.join(HERE, 'data'), log });
const notifier = makeNotifier(env, log);
const auth = makeAuth(env);
const chat = makeChat(env, log);

const ORIGINS = (env.ALLOWED_ORIGINS || 'https://madhugrains.com,https://www.madhugrains.com').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
const originOk = (o) => !!o && (ORIGINS.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o));

// ---------- small helpers ----------
class HttpError extends Error { constructor(status, detail) { super(detail); this.status = status; } }
const bad = (detail) => { throw new HttpError(400, detail); };

const str = (v, max = 200) => (v === undefined || v === null ? '' : String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max));
const isEmail = (v) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(v);
function email(v) {
  const e = str(v, 200).toLowerCase();
  if (!e || e === 'no-email@example.com') return '';
  if (!isEmail(e)) bad('Please enter a valid email address');
  return e;
}
// Indian mobiles become +91XXXXXXXXXX; other numbers (8–15 digits) are kept as typed.
function phone(v, required = true) {
  const raw = str(v, 40).replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)));
  let d = raw.replace(/\D/g, '');
  if (!d) { if (required) bad('Please enter your mobile number'); return ''; }
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (/^[6-9]\d{9}$/.test(d)) return '+91' + d;
  if (raw.trim().startsWith('+') && d.length >= 8 && d.length <= 15) return '+' + d;
  bad('Please enter a valid 10-digit mobile number');
}
const name = (v) => { const n = str(v, 100); if (!n) bad('Please enter your name'); return n; };

// Very small in-memory rate limiter: `max` requests per `windowMs` per visitor, plus a site-wide ceiling.
const hits = new Map();
function limit(group, ip, max, windowMs, globalMax) {
  const now = Date.now();
  for (const key of [`${group}:${ip}`, `${group}:*`]) {
    const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= (key.endsWith(':*') ? globalMax : max)) throw new HttpError(429, 'Too many requests. Please wait a few minutes, or call/WhatsApp +91 74892 54540.');
    arr.push(now);
    hits.set(key, arr);
  }
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some((t) => now - t < 3600e3)) hits.delete(k); }, 600e3).unref();

const clientIp = (req) => String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

function readJson(req, maxBytes = 20000) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size > maxBytes) { reject(new HttpError(413, 'Request too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
      if (!size) return resolve({});
      try { const v = JSON.parse(Buffer.concat(chunks).toString('utf8')); resolve(v && typeof v === 'object' && !Array.isArray(v) ? v : {}); }
      catch { reject(new HttpError(400, 'Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

const istDay = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const isToday = (iso) => istDay(iso) === istDay(Date.now());

// Save, answer, then notify in the background (a slow Telegram/email never delays the visitor).
// If the database is briefly unavailable, retry once; if it still fails, the lead is still sent to you, so it isn't lost.
async function saveLead(kind, data) {
  let rec;
  for (let attempt = 1; !rec; attempt++) {
    try { rec = await store.add(kind, { ...data, is_read: false }); }
    catch (e) {
      log(`could not save ${kind} (attempt ${attempt}): ${e.message}`);
      if (attempt < 2) { await new Promise((r) => setTimeout(r, 1000)); continue; }
      const unsaved = { ...data, id: 'unsaved', created_at: new Date().toISOString(), message: [data.message, '(not saved in the dashboard: database error)'].filter(Boolean).join('\n') };
      const report = await notifier.send(kind, unsaved);
      if (Object.values(report).includes('sent')) return unsaved;
      throw e;
    }
  }
  notifier.send(kind, rec).then((report) => { if (Object.keys(report).length) store.update(kind, rec.id, { notified: report }).catch(() => {}); });
  log(`new ${kind} ${rec.id}`);
  return rec;
}
const honeypot = (b) => str(b.website || b.company_website, 200) !== '';   // a hidden field only bots fill in

// ---------- routes ----------
const routes = [];
const route = (method, pattern, handler, { admin = false } = {}) =>
  routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[\\w.-]+)') + '$'), handler, admin });

const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const thanks = { success: true, message: 'Thank you! Our team will contact you soon.' };

route('POST', '/api/v1/contact', async ({ body, ip }) => {
  limit('form', ip, 8, 600e3, 300);
  if (honeypot(body)) return thanks;
  const rec = await saveLead('contacts', {
    name: name(body.name), phone: phone(body.phone), email: email(body.email),
    company: str(body.company, 120), subject: str(body.subject || 'general', 60),
    message: str(body.message, 3000), source: str(body.source || 'contact', 40), source_page: str(body.source_page, 200),
  });
  return { ...thanks, id: rec.id };
});

route('POST', '/api/v1/orders', async ({ body, ip }) => {
  limit('form', ip, 8, 600e3, 300);
  if (honeypot(body)) return thanks;
  const qty = Math.round(Number(body.quantity));
  if (!Number.isFinite(qty) || qty < 1 || qty > 10000) bad('Please enter a quantity between 1 and 10000');
  const pin = str(body.customer_pincode, 10).replace(/\s/g, '');
  if (pin && !/^\d{6}$/.test(pin)) bad('Please enter a 6-digit pincode');
  const productName = str(body.product_name, 120);
  if (!productName) bad('Please choose a product');
  const rec = await saveLead('orders', {
    product_id: str(body.product_id, 60), product_name: productName, packaging_size: str(body.packaging_size, 60), quantity: qty,
    customer_name: name(body.customer_name), customer_phone: phone(body.customer_phone), customer_email: email(body.customer_email),
    customer_address: str(body.customer_address, 400), customer_city: str(body.customer_city, 80), customer_pincode: pin,
    notes: str(body.notes, 1500), status: 'pending', source_page: str(body.source_page, 200),
  });
  return { ...thanks, id: rec.id, order_id: rec.id };
});

route('POST', '/api/v1/visitors', async ({ body, ip }) => {
  limit('form', ip, 8, 600e3, 300);
  if (honeypot(body)) return thanks;
  const rec = await saveLead('visitors', {
    name: name(body.name), phone: phone(body.phone), email: email(body.email),
    interest: str(body.interest, 300), source_page: str(body.source_page, 200),
  });
  return { ...thanks, id: rec.id };
});

route('POST', '/api/v1/chat', async ({ body, ip }) => {
  limit('chat', ip, 40, 600e3, 1500);
  const content = str(body.content, 1000);
  if (!content) bad('Please type a message');
  const now = new Date().toISOString();
  let session = body.session_id ? await store.get('chats', str(body.session_id, 40)) : null;
  if (!session) session = await store.add('chats', { messages: [], message_count: 0, is_lead: false, is_read: true, source_page: str(body.source_page, 200), last_message_at: now });
  const messages = [...(session.messages || []), { role: 'user', content, created_at: now }];
  const reply = messages.length > 60
    ? 'This chat is getting long. Please call or WhatsApp us at +91 74892 54540 and we will help you directly. / कृपया +91 74892 54540 पर कॉल या WhatsApp कीजिए।'
    : await chat.reply(messages, str(body.language, 5));
  messages.push({ role: 'assistant', content: reply, created_at: new Date().toISOString() });
  await store.update('chats', session.id, { messages, message_count: messages.length, last_message_at: new Date().toISOString() });
  return { session_id: session.id, message: { role: 'assistant', content: reply } };
});

route('GET', '/api/v1/chat/history/:id', async ({ params }) => {
  const s = await store.get('chats', params.id);
  return (s?.messages || []).map(({ role, content, created_at }) => ({ role, content, created_at }));
});

route('POST', '/api/v1/chat/lead', async ({ body, ip }) => {
  limit('form', ip, 8, 600e3, 300);
  if (honeypot(body)) return thanks;
  const lead = {
    visitor_name: name(body.name), visitor_phone: phone(body.phone), visitor_email: email(body.email),
    visitor_interest: str(body.interest, 300), is_lead: true, is_read: false,
  };
  let s = body.session_id ? await store.get('chats', str(body.session_id, 40)) : null;
  if (s) s = await store.update('chats', s.id, lead);
  else s = await store.add('chats', { ...lead, messages: [], message_count: 0, last_message_at: new Date().toISOString() });
  notifier.send('chats', s).then((report) => store.update('chats', s.id, { notified: report }).catch(() => {}));
  log(`new chat lead ${s.id}`);
  return { ...thanks, session_id: s.id };
});

// The old voice (TTS) feature isn't part of this backend: tell the chatbot it's off.
route('GET', '/api/v1/tts/settings/public', async () => ({ is_enabled: false, is_available: false, auto_play: false }));

// ---------- admin ----------
route('POST', '/api/v1/admin/login', async ({ body, ip }) => {
  limit('login', ip, 8, 900e3, 100);
  if (!auth.enabled) throw new HttpError(503, 'Admin login is not set up yet: add ADMIN_PASSWORD (8+ characters) on Render.');
  const token = auth.login(body.email, body.password);
  if (!token) throw new HttpError(401, 'Invalid email or password');
  return { success: true, token, admin: auth.adminInfo() };
});

const listOf = async (kind) => (await store.list(kind)).map((r) => (kind === 'chats' ? (({ messages, ...rest }) => rest)(r) : r));
const unread = (rows) => rows.filter((r) => !r.is_read).length;
const today = (rows) => rows.filter((r) => isToday(r.created_at)).length;

route('GET', '/api/v1/admin/dashboard/stats', async () => {
  const rows = await store.list('contacts');
  return { total_contacts: rows.length, unread_contacts: unread(rows), today_contacts: today(rows) };
}, { admin: true });
route('GET', '/api/v1/admin/orders/stats', async () => {
  const rows = await store.list('orders');
  const s = { total: rows.length, unread: unread(rows) };
  for (const st of ORDER_STATUSES) s[st] = rows.filter((r) => (r.status || 'pending') === st).length;
  return s;
}, { admin: true });
route('GET', '/api/v1/admin/visitors/stats', async () => {
  const rows = await store.list('visitors');
  return { total: rows.length, unread: unread(rows), today: today(rows) };
}, { admin: true });
route('GET', '/api/v1/admin/chat/stats', async () => {
  const rows = await store.list('chats');
  return {
    total_sessions: rows.length, total_leads: rows.filter((r) => r.is_lead).length, unread_sessions: unread(rows),
    today_sessions: today(rows), active_sessions: rows.filter((r) => Date.now() - Date.parse(r.last_message_at || r.created_at) < 30 * 60e3).length,
  };
}, { admin: true });

const ADMIN_KINDS = { contacts: 'contacts', orders: 'orders', visitors: 'visitors', 'chat/sessions': 'chats' };
for (const [urlPart, kind] of Object.entries(ADMIN_KINDS)) {
  route('GET', `/api/v1/admin/${urlPart}`, () => listOf(kind), { admin: true });
  route('GET', `/api/v1/admin/${urlPart}/:id`, async ({ params }) => (await store.get(kind, params.id)) || notFound(), { admin: true });
  route('PATCH', `/api/v1/admin/${urlPart}/:id/read`, async ({ params }) => ((await store.update(kind, params.id, { is_read: true })) ? { success: true } : notFound()), { admin: true });
  route('DELETE', `/api/v1/admin/${urlPart}/:id`, async ({ params }) => ((await store.remove(kind, params.id)) ? { success: true } : notFound()), { admin: true });
}
function notFound() { throw new HttpError(404, 'Not found'); }

route('PATCH', '/api/v1/admin/orders/:id/status', async ({ params, query }) => {
  const st = query.get('new_status');
  if (!ORDER_STATUSES.includes(st)) bad('Unknown status');
  return (await store.update('orders', params.id, { status: st, is_read: true })) ? { success: true } : notFound();
}, { admin: true });

// What is set up on the server: shown at the top of the admin dashboard.
route('GET', '/api/v1/admin/status', async () => ({
  storage: store.type === 'postgres' ? 'database' : 'temporary',
  notifications: notifier.channels,
  chat_ai: chat.ai,
  chat_model: chat.model,
}), { admin: true });

route('POST', '/api/v1/admin/test-notify', async () => {
  if (!notifier.channels.length) bad('No notification channel is set up yet (Telegram, email or webhook).');
  const report = await notifier.send('test', { name: 'Test from the admin dashboard', phone: '+919999999999', message: 'If you can read this, website leads will reach you here.', created_at: new Date().toISOString() });
  return { success: Object.values(report).some((v) => v === 'sent'), report };
}, { admin: true });

// Download everything as a spreadsheet (opens in Excel / Google Sheets).
const CSV_COLUMNS = {
  contacts: ['created_at', 'name', 'phone', 'email', 'company', 'subject', 'message', 'source', 'source_page', 'is_read'],
  orders: ['created_at', 'customer_name', 'customer_phone', 'customer_email', 'product_name', 'packaging_size', 'quantity', 'customer_address', 'customer_city', 'customer_pincode', 'notes', 'status', 'source_page'],
  visitors: ['created_at', 'name', 'phone', 'email', 'interest', 'source_page', 'is_read'],
  chats: ['created_at', 'visitor_name', 'visitor_phone', 'visitor_email', 'visitor_interest', 'is_lead', 'message_count', 'last_message_at', 'source_page'],
};
route('GET', '/api/v1/admin/export/:kind', async ({ params }) => {
  const kind = params.kind.replace(/\.csv$/, '');
  if (!KINDS.includes(kind)) notFound();
  const cols = CSV_COLUMNS[kind];
  // Quote every cell; a cell that Excel would run as a formula (=, @, +/- followed by text) gets a leading ' so it stays text.
  const q = (v) => {
    let s = String(v ?? '').replace(/\r?\n/g, ' ');
    if (/^[=@\t\r]/.test(s) || /^[+-][^\d\s]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const ist = (v) => (v ? new Date(v).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false }) : '');
  const rows = (await store.list(kind)).map((r) => cols.map((c) => q(/_at$/.test(c) ? ist(r[c]) : r[c])).join(','));
  return { raw: '﻿' + [cols.join(','), ...rows].join('\r\n'), type: 'text/csv; charset=utf-8', file: `madhugrains-${kind}-${istDay(Date.now())}.csv` };
}, { admin: true });

// ---------- server ----------
const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  const headers = { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', Vary: 'Origin' };
  if (originOk(origin)) Object.assign(headers, {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  });
  const send = (status, data) => {
    if (data && data.raw !== undefined) {
      res.writeHead(status, { ...headers, 'Content-Type': data.type, 'Content-Disposition': `attachment; filename="${data.file}"` });
      return res.end(data.raw);
    }
    res.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
  };
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'OPTIONS') { res.writeHead(204, headers); return res.end(); }
    if (url.pathname === '/health' || url.pathname === '/api/v1/health') return send(200, { ok: true });
    if (url.pathname === '/') return send(200, { service: 'Madhu Grains API', ok: true });
    const pathname = url.pathname.replace(/\/+$/, '');
    let matchedPath = false;
    for (const r of routes) {
      const m = r.re.exec(pathname);
      if (!m) continue;
      matchedPath = true;
      if (r.method !== req.method) continue;
      if (r.admin) {
        limit('admin', clientIp(req), 300, 600e3, 3000);
        if (!auth.verify(req.headers.authorization)) throw new HttpError(401, 'Please log in again');
      }
      const body = ['POST', 'PATCH'].includes(req.method) ? await readJson(req) : {};
      const out = await r.handler({ body, params: m.groups || {}, query: url.searchParams, ip: clientIp(req), req });
      return send(200, out);
    }
    throw new HttpError(matchedPath ? 405 : 404, matchedPath ? 'Method not allowed' : 'Not found');
  } catch (e) {
    if (e instanceof HttpError) return send(e.status, { success: false, detail: e.message });
    log(`error on ${req.method} ${url.pathname}: ${e.stack || e.message}`);
    return send(500, { success: false, detail: 'Something went wrong on our side. Please call/WhatsApp +91 74892 54540.' });
  }
});

const PORT = Number(env.PORT || 8000);
server.listen(PORT, () => {
  log(`Madhu Grains API on port ${PORT}`);
  log(`storage: ${store.type === 'postgres' ? 'Postgres database' : 'temporary file (set DATABASE_URL to keep leads)'}`);
  log(`notifications: ${notifier.channels.join(', ') || 'NONE (set TELEGRAM_* or RESEND_API_KEY + LEAD_EMAIL_TO)'}`);
  log(`admin login: ${auth.enabled ? 'on' : 'OFF (set ADMIN_PASSWORD, 8+ characters)'}; chat AI: ${chat.ai ? chat.model : 'off (fixed answers)'}`);
  log(`allowed websites: ${ORIGINS.join(', ')} (+ localhost)`);
});
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { server.close(); setTimeout(() => process.exit(0), 1500).unref(); });
