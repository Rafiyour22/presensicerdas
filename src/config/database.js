"use strict";
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const DB_FILE = path.join(__dirname, '../../data/presensicerdas.sqlite');
let db;
function open() {
  if (!db) {
    if (!fs.existsSync(DB_FILE)) throw new Error('Database tidak ditemukan. Jalankan installer migrasi terlebih dahulu.');
    const candidate = new DatabaseSync(DB_FILE);
    try {
      candidate.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
      if (candidate.prepare('PRAGMA user_version').get().user_version !== 1) throw new Error('Versi database tidak sesuai.');
      db = candidate;
    } catch(e) { candidate.close(); throw e; }
  }
  return db;
}
function readUsers() {
  return open().prepare('SELECT id,name,email,salt,passwordHash,role,createdAt FROM users ORDER BY rowid').all().map(row => ({...row}));
}
function insertUser(u) {
  return open().prepare(`INSERT INTO users (id,name,email,salt,passwordHash,role,createdAt) VALUES (?,?,?,?,?,?,?) ON CONFLICT(email) DO NOTHING`).run(u.id,u.name,u.email,u.salt,u.passwordHash,u.role,u.createdAt).changes === 1;
}
function promoteAdmin(email) {
  const row = open().prepare('SELECT role FROM users WHERE email=?').get(email);
  if (!row) return 'missing';
  if (row.role === 'admin') return 'already';
  const result = open().prepare("UPDATE users SET role='admin' WHERE email=? AND role='user'").run(email);
  if (result.changes !== 1) throw new Error('Role tidak berhasil diubah.');
  return 'updated';
}
function summary() {
  const d = open();
  const users = d.prepare("SELECT COUNT(*) AS total, COALESCE(SUM(role='user'),0) AS users, COALESCE(SUM(role='admin'),0) AS admins FROM users").get();
  return {...users, attendance:d.prepare('SELECT COUNT(*) AS n FROM attendance').get().n, integrity:d.prepare('PRAGMA integrity_check').get().integrity_check, foreignKeyErrors:d.prepare('PRAGMA foreign_key_check').all().length};
}
function close() { if (db) { db.close(); db=undefined; } }
module.exports = {readUsers, insertUser, promoteAdmin, summary, close};
