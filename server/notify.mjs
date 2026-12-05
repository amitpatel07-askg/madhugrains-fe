// Sends each new lead to you. Any combination works; set the ones you want on Render:
//   Telegram  TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID       instant message on your phone (free)
//   Email     RESEND_API_KEY + LEAD_EMAIL_TO              via resend.com's web API (Render's free plan blocks normal
//             LEAD_EMAIL_FROM (optional)                  SMTP email). Without your own domain, Resend only delivers
//                                                         to the address you signed up with: use that as LEAD_EMAIL_TO.
//   Webhook   LEAD_WEBHOOK_URL                            gets the lead as JSON, e.g. a Google Sheets Apps Script
const TIMEOUT = 10000;

const LABELS = {
  contacts: 'Contact form',
  orders: 'Order request',
  visitors: 'Website enquiry',
  chats: 'Chatbot lead',
  test: 'Test message',
};

const ist = (iso) => new Date(iso || Date.now()).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true });

// A short, readable text version of a lead (used for Telegram and email).
export function leadText(kind, r) {
  const lines = [`🌾 New ${LABELS[kind] || kind} – madhugrains.com`, ''];
  const add = (label, v) => { if (v !== undefined && v !== null && String(v).trim() !== '') lines.push(`${label}: ${v}`); };
  if (kind === 'orders') {
    add('Name', r.customer_name); add('Phone', r.customer_phone); add('Email', r.customer_email);
    add('Product', r.product_name); add('Pack', r.packaging_size); add('Quantity', r.quantity);
    add('Address', [r.customer_address, r.customer_city, r.customer_pincode].filter(Boolean).join(', '));
    add('Notes', r.notes);
  } else if (kind === 'chats') {
    add('Name', r.visitor_name); add('Phone', r.visitor_phone); add('Email', r.visitor_email); add('Interest', r.visitor_interest);
    const last = (r.messages || []).filter((m) => m.role === 'user').slice(-3).map((m) => `• ${m.content}`);
    if (last.length) lines.push('', 'They asked the chatbot:', ...last);
  } else {
    add('Name', r.name); add('Phone', r.phone); add('Email', r.email); add('Company', r.company);
    add('About', r.subject); add('Interest', r.interest); add('Message', r.message);
  }
  add('Page', r.source_page || r.source);
  lines.push(`Time: ${ist(r.created_at)}`);
  const phone = r.phone || r.customer_phone || r.visitor_phone;
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length >= 10) lines.push('', `WhatsApp them: https://wa.me/${digits.length === 10 ? '91' + digits : digits}`);
  return lines.join('\n');
}

async function post(url, body, headers = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctl.signal });
    if (!res.ok) throw new Error(`${res.status} ${(await res.text().catch(() => '')).slice(0, 200)}`);
    return true;
  } finally { clearTimeout(t); }
}

export function makeNotifier(env, log = console.log) {
  const channels = [];
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    const ids = env.TELEGRAM_CHAT_ID.split(',').map((s) => s.trim()).filter(Boolean);
    channels.push({
      name: 'telegram',
      send: (kind, r, text) => Promise.all(ids.map((chat_id) =>
        post(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { chat_id, text, disable_web_page_preview: true }))),
    });
  }
  if (env.RESEND_API_KEY && env.LEAD_EMAIL_TO) {
    channels.push({
      name: 'email',
      send: (kind, r, text) => {
        const name = r.name || r.customer_name || r.visitor_name || '';
        const email = r.email || r.customer_email || r.visitor_email;
        return post('https://api.resend.com/emails', {
          from: env.LEAD_EMAIL_FROM || 'Madhu Grains Website <onboarding@resend.dev>',
          to: env.LEAD_EMAIL_TO.split(',').map((s) => s.trim()).filter(Boolean),
          subject: `New ${LABELS[kind] || kind}${name ? ': ' + name : ''}`,
          text,
          ...(email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? { reply_to: email } : {}),
        }, { Authorization: `Bearer ${env.RESEND_API_KEY}` });
      },
    });
  }
  if (env.LEAD_WEBHOOK_URL) {
    channels.push({
      name: 'webhook',
      send: (kind, r) => {
        const { messages, ...rest } = r;                   // keep the sheet row small
        return post(env.LEAD_WEBHOOK_URL, { type: kind, ...rest, ...(messages ? { chat: messages.filter((m) => m.role === 'user').map((m) => m.content).join(' | ').slice(0, 1500) } : {}) });
      },
    });
  }

  return {
    channels: channels.map((c) => c.name),
    // Never throws: a failed channel is logged and reported, the others still go out.
    async send(kind, record) {
      const text = leadText(kind, record);
      const results = await Promise.allSettled(channels.map((c) => c.send(kind, record, text)));
      const report = {};
      results.forEach((res, i) => {
        report[channels[i].name] = res.status === 'fulfilled' ? 'sent' : 'failed';
        if (res.status === 'rejected') log(`notify ${channels[i].name} failed: ${res.reason?.message || res.reason}`);
      });
      if (!channels.length) log(`new ${kind} (no notification channel set up): ${record.id}`);
      return report;
    },
  };
}
