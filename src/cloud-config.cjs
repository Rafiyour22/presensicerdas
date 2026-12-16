'use strict';

// Public demo configuration: never load credentials from source files.
function config(env = process.env) {
  const railwayDomain = env.RAILWAY_PUBLIC_DOMAIN;
  const raw = railwayDomain
    ? 'https://' + railwayDomain
    : env.RENDER_EXTERNAL_URL;
  if (!raw) throw Error('Domain publik hosting belum tersedia.');
  const url = new URL(raw);
  const allowedSuffix = railwayDomain ? '.up.railway.app' : '.onrender.com';
  if (url.protocol !== 'https:' || !url.hostname.endsWith(allowedSuffix) ||
      url.username || url.password || url.port || url.pathname !== '/' || url.search || url.hash ||
      (railwayDomain && url.hostname !== railwayDomain)) {
    throw Error('Domain HTTPS hosting tidak valid.');
  }
  const publicDemo = env.PC_PUBLIC_DEMO === '1';
  if (publicDemo && env.PC_DATA_MODE !== 'temporary') {
    throw Error('Demo publik hanya diizinkan dengan PC_DATA_MODE=temporary.');
  }
  const password = env.PC_DEMO_ACCESS || '';
  if (!publicDemo && !/^[A-Za-z0-9_-]{24,128}$/.test(password)) {
    throw Error('PC_DEMO_ACCESS wajib berupa kode acak 24–128 karakter (huruf, angka, - atau _).');
  }
  const port = Number(env.PORT || 10000);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('PORT tidak valid.');
  if (env.PC_DATA_MODE !== 'temporary' && env.PC_DATA_MODE !== 'persistent') {
    throw Error('PC_DATA_MODE wajib temporary atau persistent.');
  }
  return { origin: url.origin, password, port, publicDemo, dataMode: env.PC_DATA_MODE };
}
module.exports = { config };
