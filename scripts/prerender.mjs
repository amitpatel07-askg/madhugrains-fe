// After `vite build`: open every public page in a headless browser and save the finished HTML, so search engines and
// link previews (WhatsApp, Facebook) get the real page, its title, description and schema.org data, with HTTP 200.
//
//   node scripts/prerender.mjs            (CI installs Chromium with `npx playwright install --with-deps chromium`)
//   PRERENDER_CHANNEL=chrome node scripts/prerender.mjs     (local run with an installed Google Chrome)
//
// Output (GitHub Pages serves /products from products.html, so addresses keep no trailing slash):
//   /                -> dist/index.html          /chakki-atta -> dist/chakki-atta.html
//   /products        -> dist/products.html       unknown address -> dist/404.html (the plain app, marked noindex)
//   /blog/           -> dist/blog/index.html     /blog/<slug>   -> dist/blog/<slug>.html
// It also writes dist/sitemap.xml for the same pages.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { ARTICLES, BLOG_PATH } from '../src/blog/posts/index.js';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const SITE = 'https://madhugrains.com';

// Keep in step with the routes in src/App.jsx and the slugs in src/seo/productPages.js.
const ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/products', priority: '0.9', changefreq: 'weekly' },
  { path: '/chakki-atta', priority: '0.9', changefreq: 'monthly' },
  { path: '/long-grain-rice', priority: '0.8', changefreq: 'monthly' },
  { path: '/chana-dal', priority: '0.8', changefreq: 'monthly' },
  { path: '/besan', priority: '0.8', changefreq: 'monthly' },
  { path: '/daliya', priority: '0.8', changefreq: 'monthly' },
  { path: '/wholesale', priority: '0.9', changefreq: 'monthly' },
  { path: '/faq', priority: '0.7', changefreq: 'monthly' },
  { path: '/about', priority: '0.6', changefreq: 'monthly' },
  { path: '/philosophy', priority: '0.5', changefreq: 'monthly' },
  { path: '/contact', priority: '0.7', changefreq: 'monthly' },
  { path: '/privacy-policy', priority: '0.2', changefreq: 'yearly' },
  { path: BLOG_PATH, priority: '0.7', changefreq: 'weekly' },
  // Every blog article, in each language, with its other-language twin for the sitemap.
  ...ARTICLES.map((a) => ({
    path: a.path,
    priority: '0.6',
    changefreq: 'monthly',
    lastmod: a.post.updated || a.post.date,
    alternates: { en: `/blog/${a.post.en.slug}`, hi: `/blog/${a.post.hi.slug}` },
  })),
];

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.mp4': 'video/mp4',
  '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' };

const shell = await readFile(join(DIST, 'index.html'), 'utf8');

// A small static server for dist/, answering every unknown address with the plain app (like the 404 page will).
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const file = normalize(join(DIST, decodeURIComponent(url.pathname)));
  if (file.startsWith(DIST) && extname(file) && existsSync(file)) {
    if (extname(file) === '.mp4') { res.writeHead(204); return res.end(); } // videos are not needed for the HTML
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
    return res.end(await readFile(file));
  }
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(shell);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

// Block the backend and other outside requests: they are not part of the page and would slow the build.
const browser = await chromium.launch({ channel: process.env.PRERENDER_CHANNEL || undefined, headless: true });
const results = [];
let failed = false;

for (const route of ROUTES) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await ctx.route(/^https?:\/\//, (r) => (r.request().url().startsWith(origin) || /fonts\.(googleapis|gstatic)\.com/.test(r.request().url()) ? r.continue() : r.abort()));
  await ctx.addInitScript(() => {
    sessionStorage.setItem('languagePopupShown', 'true');
    sessionStorage.setItem('visitorPopupShown', 'true');
    localStorage.setItem('madhugrains-language', 'en');
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(origin + route.path, { waitUntil: 'load' });
  await page.waitForSelector('h1', { timeout: 20000 });
  // Scroll through once so blocks that appear on scroll are in their final state, then let the page settle.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(800);

  const info = await page.evaluate(() => {
    // The chakki animation draws itself again in the browser; keep its section empty in the saved HTML.
    document.querySelectorAll('#chakki-soop').forEach((el) => { el.innerHTML = ''; });
    const q = (s) => document.querySelectorAll(s).length;
    return {
      html: '<!doctype html>\n' + document.documentElement.outerHTML,
      title: document.title,
      titles: q('title'),
      descriptions: q('meta[name="description"]'),
      canonicals: q('link[rel="canonical"]'),
      canonical: document.querySelector('link[rel="canonical"]')?.href,
      h1: document.querySelector('h1')?.textContent.trim(),
      image: document.querySelector('meta[property="og:image"]')?.content,
      jsonLd: q('script[type="application/ld+json"]'),
    };
  });
  await ctx.close();

  const problems = [];
  if (info.titles !== 1) problems.push(`${info.titles} <title> tags`);
  if (info.descriptions !== 1) problems.push(`${info.descriptions} descriptions`);
  if (info.canonicals !== 1 || info.canonical !== SITE + route.path) problems.push(`canonical ${info.canonical}`);
  if (/not found/i.test(info.title)) problems.push('rendered the not-found page');
  if (errors.length) problems.push(`page errors: ${errors.join(' | ')}`);
  if (problems.length) failed = true;
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${route.path.padEnd(24)} ${info.title.slice(0, 70)} | h1: ${info.h1?.slice(0, 40)} | ld+json: ${info.jsonLd}${problems.length ? '\n     ' + problems.join('; ') : ''}`);
  results.push({ ...route, ...info });
}

await browser.close();
server.close();
if (failed) {
  console.error('Prerender found problems; dist/ was left as the plain app.');
  process.exit(1);
}

for (const r of results) {
  // "/" and folder pages ("/blog/") are saved as index.html; every other page as <name>.html.
  const out = r.path.endsWith('/') ? join(DIST, r.path.slice(1), 'index.html') : join(DIST, `${r.path.slice(1)}.html`);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, r.html);
}

// Unknown addresses get the plain app, which shows the "page not found" screen; never index it.
await writeFile(join(DIST, '404.html'), shell.replace('<head>', '<head>\n    <meta name="robots" content="noindex" />'));

const today = new Date().toISOString().slice(0, 10);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${results.map((r) => `  <url>
    <loc>${SITE}${r.path}</loc>
    <lastmod>${r.lastmod || today}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>${r.alternates ? Object.entries(r.alternates).map(([l, p]) => `
    <xhtml:link rel="alternate" hreflang="${l}-IN" href="${SITE}${p}" />`).join('') : ''}${r.image ? `
    <image:image><image:loc>${esc(r.image)}</image:loc></image:image>` : ''}
  </url>`).join('\n')}
</urlset>
`;
await writeFile(join(DIST, 'sitemap.xml'), sitemap);
console.log(`Saved ${results.length} pages, 404.html and sitemap.xml`);
