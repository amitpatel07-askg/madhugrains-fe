# Madhu Grains backend

The website (madhugrains.com) stays on GitHub Pages. This small server runs on Render and receives everything visitors send:

| Website part | What happens |
|---|---|
| Contact page form, home-page quote form | saved + sent to you |
| "Order" form on the Products page | saved + sent to you |
| Visitor pop-up | saved + sent to you |
| Chatbot | answers questions; when the visitor leaves name + phone, sent to you |
| madhugrains.com/admin | log in to see, mark, delete and download (CSV) all of the above |

"Sent to you" means a Telegram message and/or an email, the moment someone submits. If the server is down or asleep for too long, the website offers the visitor a WhatsApp button with their details already filled in, so a lead is not lost.

## Set it up (about 20 minutes, all free)

### 1. Telegram: get leads on your phone (recommended)
1. In Telegram, open **@BotFather**, send `/newbot`, and pick a name such as *Madhu Grains Leads*. BotFather replies with a **token** like `123456:ABC...`. Keep it private.
2. Open your new bot and send it any message, for example `hi`.
3. In a browser, open `https://api.telegram.org/bot<TOKEN>/getUpdates`, putting your token in place of `<TOKEN>`. Find `"chat":{"id":123456789` in the page. That number is your **chat id**.
   To send leads to several people, create a Telegram group, add the bot to it, and use the group's id (it starts with `-`).

### 2. Email (optional, in addition to or instead of Telegram)
1. Sign up at **resend.com** with the email address where you want leads.
2. Go to **API Keys**, create a key, and copy it.
3. Until you verify your own domain in Resend, it only delivers to the address you signed up with, so use that address as `LEAD_EMAIL_TO`.

### 3. A free database, so the admin dashboard keeps leads permanently (recommended)
Render's free server forgets its files whenever it restarts. Render's own free database expires after 30 days. Use **Neon** instead: its free plan is permanent.
1. Sign up at **neon.com** and create a project (region: *Asia Pacific (Singapore)*).
2. Copy the **connection string**. It looks like `postgresql://user:password@ep-....neon.tech/neondb?sslmode=require`.

The server creates its table by itself on first use.

### 4. Render
1. Sign up at **render.com** with GitHub and allow access to the `madhugrains-fe` repository.
2. Go to **New → Blueprint** and pick the repository. Render reads `render.yaml` and proposes one free web service, **madhugrains-api**.
3. Fill in the values it asks for:

   | Setting | What to enter |
   |---|---|
   | `ADMIN_EMAIL` | the email you'll type on the admin login page |
   | `ADMIN_PASSWORD` | a strong password, at least 12 characters |
   | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | from step 1 |
   | `RESEND_API_KEY`, `LEAD_EMAIL_TO` | from step 2 (or leave empty) |
   | `DATABASE_URL` | from step 3 |
   | `LEAD_WEBHOOK_URL` | optional, see "Google Sheet" below |
   | `ANTHROPIC_API_KEY` | optional, see "Chatbot AI" below |

4. Click **Apply** and wait for the deploy to finish (a few minutes).
5. Open `https://madhugrains-api.onrender.com/health`. It should show `{"ok":true}`.
   **If Render gave the service a different address**, put that address in `.env.production` at the top of the repository (`VITE_API_URL=https://<address>/api/v1`) and push again.

### 5. Test
1. Open **madhugrains.com/admin** and log in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
2. Press **Send test message** at the top. A Telegram message and/or email should arrive within seconds.
3. Fill in the Contact form on the website once yourself.

## Good to know
- **The free plan sleeps after 15 minutes without visitors.** Waking up takes about a minute.
  - The website wakes the server as soon as someone opens any page, and forms wait up to 90 seconds before falling back to WhatsApp, so most people never notice.
  - To avoid the wait completely, either upgrade the service to Render's paid Starter plan, or use a free monitor such as UptimeRobot to open `/health` every 10 minutes. One always-on free service fits within Render's 750 free hours a month.
- **Changing settings later:** Render dashboard → madhugrains-api → **Environment**. After saving, Render restarts the service.
  - Changing `ADMIN_PASSWORD` or `ADMIN_TOKEN_SECRET` logs everyone out of the dashboard.
- **Privacy:** leads contain names and phone numbers.
  - Only someone with the admin password can see them.
  - Delete a person's entry when they ask (there is a delete button in the dashboard).
  - Never share the Render environment values.
- **Spam protection:**
  - Each visitor can send at most 8 forms every 10 minutes.
  - Hidden "honeypot" fields silently drop most bots.
  - Only madhugrains.com (and localhost, for testing) may call the server from a browser.
  - Admin login is limited to 8 tries per 15 minutes.

## Optional: Google Sheet with every lead
1. Create a Google Sheet, then open **Extensions → Apps Script** and paste:
   ```js
   function doPost(e) {
     const d = JSON.parse(e.postData.contents);
     const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
     sh.appendRow([new Date(), d.type, d.name || d.customer_name || d.visitor_name, d.phone || d.customer_phone || d.visitor_phone,
       d.email || d.customer_email || d.visitor_email || '', d.subject || d.product_name || d.interest || d.visitor_interest || '',
       d.message || d.notes || d.chat || '', d.source_page || '']);
     return ContentService.createTextOutput('ok');
   }
   ```
2. Go to **Deploy → New deployment → Web app**. Set *Execute as*: **Me** and *Who has access*: **Anyone**. Copy the web-app URL.
3. Put that URL in `LEAD_WEBHOOK_URL` on Render.

## Optional: chatbot AI
Without a key, the chatbot answers common questions (products, packs, rates, wholesale, delivery, contact) from fixed Hindi/English answers.

With an Anthropic API key in `ANTHROPIC_API_KEY`, it writes its own answers. It still uses only the business facts in `chat.mjs` and is told never to invent prices, delivery areas or certifications.
- **Model:** the default is `claude-opus-5-5`. Set `CHAT_MODEL=claude-haiku-5-5` for a much cheaper model.
- **Refusals:** if the model declines to answer, the request automatically falls back to another model (server-side fallback). This is enabled for Opus and Sonnet, not Haiku.
- **Cost cap:** `CHAT_AI_HOURLY_LIMIT` (default 200) caps AI replies per hour. Above that, and whenever the AI can't be reached, the fixed answers are used.

To change what the chatbot knows (products, pack sizes, hours), edit `BUSINESS` and `PRODUCTS` in `chat.mjs`.

## Run it on your computer
```
cd server
npm install
copy .env.example .env      # then fill in what you want to test
npm start                   # http://localhost:8000
npm test                    # full check: forms, chatbot, notifications, admin (nothing leaves the computer)
```
The website in development mode (`npm run dev` in the repository root) talks to `http://localhost:8000` automatically.

## Files
| File | What it does |
|---|---|
| `index.mjs` | the web server: routes, checks, spam limits |
| `store.mjs` | saving leads (Neon/Postgres, or a temporary file) |
| `notify.mjs` | Telegram, email and webhook messages |
| `chat.mjs` | chatbot answers and business facts |
| `auth.mjs` | admin login |
| `test/smoke.mjs` | the automatic check |
| `../render.yaml` | Render setup |
