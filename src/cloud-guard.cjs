'use strict';
const crypto = require('node:crypto');
const { config } = require('./cloud-config.cjs');
const digest = value => crypto.createHash('sha256').update(value).digest();

function cookieSecure(cookie) {
  let value = String(cookie);
  if (!/;\s*secure\s*(?:;|$)/i.test(value)) value += '; Secure';
  if (!/;\s*httponly\s*(?:;|$)/i.test(value)) value += '; HttpOnly';
  if (!/;\s*samesite=/i.test(value)) value += '; SameSite=Lax';
  return value;
}

module.exports = function cloudGuard(app) {
  const cfg = config();
  const expected = digest('demo:' + cfg.password);
  let minute = 0, writes = 0;
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    // Render health checks must not expose any account or database data.
    if (req.path === '/healthz' && ['GET', 'HEAD'].includes(req.method)) {
      return res.status(200).type('text/plain').send('ok');
    }
    const auth = req.headers.authorization || '';
    let supplied = '';
    if (auth.length <= 1024 && /^Basic [A-Za-z0-9+/=]+$/i.test(auth)) {
      supplied = Buffer.from(auth.slice(6), 'base64').toString('utf8');
    }
    if (!cfg.publicDemo && !crypto.timingSafeEqual(expected, digest(supplied))) {
      res.setHeader('WWW-Authenticate', 'Basic realm="PresensiCerdas Demo", charset="UTF-8"');
      return res.status(401).send('Masukkan kode akses demo.');
    }
    // The access code is separate from individual application accounts.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      if (req.headers.origin !== cfg.origin) {
        return res.status(403).json({ message: 'Origin tidak diizinkan.' });
      }
      const now = Math.floor(Date.now() / 60000);
      if (minute !== now) { minute = now; writes = 0; }
      if (++writes > 60) {
        res.setHeader('Retry-After', '60');
        return res.status(429).json({ message: 'Batas tindakan demo. Coba lagi nanti.' });
      }
    }
    // Keep original session format but ensure cookies sent over public HTTPS are secure.
    const original = res.setHeader;
    res.setHeader = function (name, value) {
      if (String(name).toLowerCase() === 'set-cookie') {
        value = Array.isArray(value) ? value.map(cookieSecure) : cookieSecure(value);
      }
      return original.call(this, name, value);
    };
    next();
  });
};
module.exports.cookieSecure = cookieSecure;
