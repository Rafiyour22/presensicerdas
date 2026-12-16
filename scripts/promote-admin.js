"use strict";
const store = require('../src/config/database');
const email = (process.argv[2] || '').trim().toLowerCase();
try {
  if (!email || process.argv.length !== 3) throw new Error('Penggunaan: node scripts/promote-admin.js "email-akun"');
  const result = store.promoteAdmin(email);
  if (result === 'missing') throw new Error('Akun tidak ditemukan di SQLite. Daftarkan dahulu.');
  console.log(result === 'already' ? 'Akun sudah administrator.' : 'BERHASIL: role akun menjadi admin. Password dan akun lain tetap.');
} catch(e) { console.error('GAGAL:',e.message); process.exitCode=1; } finally { store.close(); }
