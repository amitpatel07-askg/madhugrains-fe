// Admin login for /admin on the website. One admin: ADMIN_EMAIL (optional) + ADMIN_PASSWORD, set on Render.
// A successful login returns a signed token that is valid for 7 days. Tokens are signed with ADMIN_TOKEN_SECRET
// (Render generates it); changing that secret or the password logs everyone out.
import crypto from 'node:crypto';

const DAYS = 7;
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));   // equal-length digests, so no length leak

export function makeAuth(env) {
  const password = env.ADMIN_PASSWORD || '';
  const email = (env.ADMIN_EMAIL || '').trim().toLowerCase();
  // Mixing in the password means a password change also ends old sessions.
  const key = sha(`${env.ADMIN_TOKEN_SECRET || ''}|${password}`);
  const sign = (payload) => crypto.createHmac('sha256', key).update(payload).digest('base64url');

  return {
    enabled: password.length >= 8,
    login(inputEmail, inputPassword) {
      if (password.length < 8) return null;
      const okEmail = !email || same(String(inputEmail || '').trim().toLowerCase(), email);
      const okPass = same(String(inputPassword || ''), password);
      if (!(okEmail && okPass)) return null;
      const payload = Buffer.from(JSON.stringify({ sub: email || 'admin', exp: Date.now() + DAYS * 864e5 })).toString('base64url');
      return { access_token: `${payload}.${sign(payload)}`, token_type: 'bearer', expires_in: DAYS * 86400 };
    },
    verify(header) {
      if (password.length < 8) return null;
      const m = /^Bearer\s+([\w-]+)\.([\w-]+)$/.exec(header || '');
      if (!m) return null;
      const [, payload, sig] = m;
      const want = sign(payload);
      if (sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
      try {
        const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
        return data.exp > Date.now() ? data : null;
      } catch { return null; }
    },
    adminInfo: () => ({ email: email || 'admin', full_name: 'Madhu Grains Admin' }),
  };
}
