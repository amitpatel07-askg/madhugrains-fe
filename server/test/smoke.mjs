// End-to-end check of the backend on this computer: nothing leaves the machine.
//   cd server && npm test
// Starts the server with a throwaway data folder and a fake "webhook" that records the notifications, then submits
// every form, chats, logs in as admin and checks the dashboard data.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mg-api-'));
const PORT = 8765, HOOK = 8766, BASE = `http://localhost:${PORT}/api/v1`;
const ORIGIN = 'https://madhugrains.com';
let failures = 0;
const ok = (cond, label) => { console.log(`${cond ? '  ✓' : '  ✗'} ${label}`); if (!cond) failures++; };

const notified = [];
const hook = http.createServer((req, res) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => { notified.push(JSON.parse(b)); res.end('ok'); }); }).listen(HOOK);

const server = spawn(process.execPath, [path.join(HERE, '..', 'index.mjs')], {
  env: { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, ADMIN_EMAIL: 'owner@example.com', ADMIN_PASSWORD: 'test-password-123', ADMIN_TOKEN_SECRET: 'x'.repeat(32), LEAD_WEBHOOK_URL: `http://localhost:${HOOK}/`, DATABASE_URL: process.env.TEST_DATABASE_URL || '', ANTHROPIC_API_KEY: '', TELEGRAM_BOT_TOKEN: '', RESEND_API_KEY: '' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => (serverLog += d));
server.stderr.on('data', (d) => (serverLog += d));
for (let i = 0; i < 50 && !serverLog.includes('Madhu Grains API on port'); i++) await new Promise((r) => setTimeout(r, 100));

const call = async (method, p, body, token, extra = {}) => {
  const res = await fetch(BASE + p, { method, headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extra }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: res.headers };
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  console.log('Public forms');
  let r = await call('POST', '/contact', { name: 'Ravi Kumar', phone: '098765 43210', email: '', subject: 'wholesale', message: 'Need 200 kg atta every month', company: 'Ravi Kirana' });
  ok(r.status === 200 && r.data.success, 'contact form saved');
  ok(r.headers.get('access-control-allow-origin') === ORIGIN, 'CORS allows madhugrains.com');
  r = await call('POST', '/contact', { name: 'X', phone: '12345', message: 'hi' });
  ok(r.status === 400 && /mobile/.test(r.data.detail), 'bad phone number rejected with a clear message');
  r = await call('POST', '/contact', { name: 'Bot', phone: '9876543210', message: 'spam', website: 'http://spam.example' });
  ok(r.status === 200, 'honeypot submission quietly accepted (and dropped)');
  r = await call('POST', '/orders', { product_id: 'atta', product_name: 'Chakki Atta', packaging_size: '10 Kg Pack', quantity: 3, customer_name: 'Sunita', customer_phone: '+91 91234 56789', customer_email: 'sunita@example.com', customer_address: 'Ward 5', customer_city: 'Itarsi', customer_pincode: '461111', notes: 'Call after 5 pm' });
  ok(r.status === 200 && r.data.order_id, 'order saved');
  r = await call('POST', '/orders', { product_name: 'Atta', quantity: 0, customer_name: 'A', customer_phone: '9123456789' });
  ok(r.status === 400, 'order with quantity 0 rejected');
  r = await call('POST', '/visitors', { name: 'नेहा', phone: '९८२६० १२३४५', interest: 'Besan', source_page: '/' });
  ok(r.status === 200, 'visitor popup saved (Hindi digits accepted)');

  console.log('Chatbot (fixed answers, no AI key)');
  r = await call('POST', '/chat', { content: 'atta ka rate kya hai?', source_page: '/' });
  ok(r.status === 200 && r.data.session_id && /रेट/.test(r.data.message.content), 'Hinglish price question answered in Hindi');
  const sid = r.data.session_id;
  r = await call('POST', '/chat', { content: 'Do you do wholesale?', session_id: sid });
  ok(r.data.session_id === sid && /wholesale/i.test(r.data.message.content), 'English wholesale question answered, same session');
  r = await call('GET', `/chat/history/${sid}`);
  ok(Array.isArray(r.data) && r.data.length === 4, 'chat history has 4 messages');
  r = await call('POST', '/chat/lead', { session_id: sid, name: 'Amit', phone: '9000000001', interest: 'Bulk atta' });
  ok(r.status === 200, 'chat lead saved');
  r = await call('GET', '/tts/settings/public');
  ok(r.data.is_enabled === false, 'voice feature reported as off');

  await wait(500);
  console.log('Notifications');
  const types = notified.map((n) => n.type).sort().join(',');
  ok(types === 'chats,contacts,orders,visitors', `one notification per lead (got: ${types})`);
  ok(notified.find((n) => n.type === 'contacts')?.phone === '+919876543210', 'phone normalised to +91…');
  ok(!notified.some((n) => n.message === 'spam'), 'honeypot spam not notified');

  console.log('Admin');
  r = await call('GET', '/admin/contacts');
  ok(r.status === 401, 'admin data needs login');
  r = await call('POST', '/admin/login', { email: 'owner@example.com', password: 'wrong-password' });
  ok(r.status === 401, 'wrong password rejected');
  r = await call('POST', '/admin/login', { email: 'Owner@Example.com', password: 'test-password-123' });
  ok(r.status === 200 && r.data.token?.access_token, 'admin login works');
  const token = r.data.token.access_token;
  r = await call('GET', '/admin/dashboard/stats', null, token);
  ok(r.data.total_contacts === 1 && r.data.unread_contacts === 1 && r.data.today_contacts === 1, 'contact stats');
  r = await call('GET', '/admin/contacts', null, token);
  const contactId = r.data[0]?.id;
  ok(r.data.length === 1 && r.data[0].company === 'Ravi Kirana', 'contact list');
  r = await call('PATCH', `/admin/contacts/${contactId}/read`, null, token);
  r = await call('GET', '/admin/dashboard/stats', null, token);
  ok(r.data.unread_contacts === 0, 'mark as read');
  r = await call('GET', '/admin/orders', null, token);
  const orderId = r.data[0]?.id;
  r = await call('PATCH', `/admin/orders/${orderId}/status?new_status=confirmed`, null, token);
  r = await call('GET', '/admin/orders/stats', null, token);
  ok(r.data.total === 1 && r.data.confirmed === 1 && r.data.pending === 0, 'order status update');
  r = await call('GET', '/admin/visitors/stats', null, token);
  ok(r.data.total === 1, 'visitor stats');
  r = await call('GET', '/admin/chat/stats', null, token);
  ok(r.data.total_sessions === 1 && r.data.total_leads === 1, 'chat stats');
  r = await call('GET', '/admin/chat/sessions', null, token);
  ok(r.data[0] && !('messages' in r.data[0]) && r.data[0].visitor_name === 'Amit', 'chat list (without messages)');
  r = await call('GET', `/admin/chat/sessions/${sid}`, null, token);
  ok(r.data.messages?.length === 4, 'chat detail with messages');
  r = await call('GET', '/admin/export/orders.csv', null, token);
  ok(r.status === 200 && r.headers.get('content-type').startsWith('text/csv') && String(r.data).includes('Sunita'), 'CSV export');
  r = await call('GET', '/admin/status', null, token);
  ok(r.data.storage === (process.env.TEST_DATABASE_URL ? 'database' : 'temporary') && r.data.notifications.includes('webhook'), 'status endpoint');
  r = await call('POST', '/admin/test-notify', {}, token);
  ok(r.data.success === true, 'test notification');
  r = await call('DELETE', `/admin/contacts/${contactId}`, null, token);
  r = await call('GET', '/admin/contacts', null, token);
  ok(r.data.length === 0, 'delete contact');

  console.log('Protection');
  r = await call('OPTIONS', '/contact', null, null, { Origin: 'https://evil.example' });
  ok(!r.headers.get('access-control-allow-origin'), 'other websites are not allowed by CORS');
  let last;
  for (let i = 0; i < 9; i++) last = await call('POST', '/admin/login', { email: 'x', password: 'y' });
  ok(last.status === 429, 'login attempts are rate limited');
} catch (e) {
  failures++;
  console.error(e);
} finally {
  server.kill();
  hook.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
}
if (failures) console.log('\nServer log:\n' + serverLog);
console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
