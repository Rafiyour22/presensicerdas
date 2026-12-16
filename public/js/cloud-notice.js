'use strict';
(() => {
  const note = document.createElement('div');
  note.className = 'pc-cloud-notice';
  note.textContent = 'PresensiCerdas v2.0 · DEMO ONLINE. Gunakan akun dan data uji, bukan data pribadi nyata. Penyimpanan wajah server dinonaktifkan. Data dapat hilang jika hosting sementara dimulai ulang.';
  // Avoid inserting a new grid child into existing login/dashboard body layouts.
  const parent = document.querySelector('main.content') || document.querySelector('.gate-card') || document.querySelector('main');
  if (parent) parent.prepend(note);
})();
