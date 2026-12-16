'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { config } = require('./src/cloud-config.cjs');
const root = __dirname;

function initialize(root, cfg) {
  const dir = path.join(root, 'data');
  // Persistent mode: fail closed unless the requested data directory is an actual mount.
  if (cfg.dataMode === 'persistent') {
    if (!fs.existsSync(dir) || process.platform !== 'linux') throw Error('Disk persistent belum terpasang.');
    const mounts = fs.readFileSync('/proc/self/mountinfo', 'utf8').split('\n');
    const resolved = fs.realpathSync(dir);
    if (!mounts.some(line => line.split(' ')[4]?.replace(/\\040/g, ' ') === resolved)) {
      throw Error('Mount persistent harus tepat pada folder data. Jangan memakai storage sementara.');
    }
  } else {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  const file = path.join(dir, 'presensicerdas.sqlite');
  const created = !fs.existsSync(file);
  if (created) fs.closeSync(fs.openSync(file, 'wx', 0o600));
  let db;
  try {
    db = new DatabaseSync(file);
    db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
    if (created) {
      db.exec('BEGIN');
      try {
        db.exec(fs.readFileSync(path.join(root, 'cloud-schema.sql'), 'utf8'));
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
    }
    if (db.prepare('PRAGMA user_version').get().user_version !== 1 ||
        db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok' ||
        db.prepare('PRAGMA foreign_key_check').all().length) throw Error('Integritas SQLite gagal.');
    db.prepare('SELECT id,name,email,salt,passwordHash,role,createdAt FROM users LIMIT 0');
    db.prepare('SELECT id,userId,workDate,checkInAt,checkOutAt,status FROM attendance LIMIT 0');
  } finally { if (db) db.close(); }
}

if (require.main === module) {
  try {
    const cfg = config();
    process.env.PC_ORIGIN = cfg.origin;
    process.env.PORT = String(cfg.port);
    process.chdir(root);
    initialize(root, cfg);
    console.log('PresensiCerdas v2.0 demo — SQLite siap (' + cfg.dataMode + ').');
    require('./server.js');
  } catch (e) {
    console.error('DEPLOY GAGAL:', e.message);
    process.exitCode = 1;
  }
}
module.exports = { initialize };
