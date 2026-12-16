'use strict';

// Public demo configuration: never load credentials from source files.
function config(env = process.env) {
  const url = new URL(env.RENDER_EXTERNAL_URL || 'https://invalid.invalid');
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.onrender.com') ||
      url.username || url.password || url.port || url.pathname !== '/' || url.search || url.hash) {
    throw Error('RENDER_EXTERNAL_URL harus berupa URL HTTPS onrender.com yang valid.');
  }
  if (!env.RENDER_EXTERNAL_URL) throw Error('RENDER_EXTERNAL_URL belum tersedia.');
  const password = env.PC_DEMO_ACCESS || '';
  if (!/^[A-Za-z0-9_-]{24,128}$/.test(password)) {
    throw Error('PC_DEMO_ACCESS wajib berupa kode acak 24–128 karakter (huruf, angka, - atau _).');
  }
  const port = Number(env.PORT || 10000);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('PORT tidak valid.');
  if (env.PC_DATA_MODE !== 'temporary' && env.PC_DATA_MODE !== 'persistent') {
    throw Error('PC_DATA_MODE wajib temporary atau persistent.');
  }
  return { origin: url.origin, password, port, dataMode: env.PC_DATA_MODE };
}
module.exports = { config };
