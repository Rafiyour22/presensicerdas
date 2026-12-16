PRESENSICERDAS — TAHAP 13 / v2.0.1 INSTALLER FIX — DEMO ONLINE

1. Ekstrak folder PresensiCerdas_Deployment_Tahap13_Fix ke folder utama project
   lokal, sejajar server.js. Buka terminal VS Code pada project asli.
   Jalankan:
     node PresensiCerdas_Deployment_Tahap13_Fix/pasang-deployment.cjs
   Tidak perlu mematikan server lama. Tidak perlu tahap 12.1, tetapi tahap 12
   dan semua modul sebelumnya wajib lengkap. Output baru ada di
   ~/PresensiCerdas-Deploy. Bila sudah ada, jangan dihapus; pilih folder baru
   sebagai argumen kedua. Installer berhenti jika pola kode tidak dikenali.

2. Buka folder ~/PresensiCerdas-Deploy dengan VS Code (File > Open Folder).
   Cek isi file sebelum commit, terutama public/assets dan source code:
   jangan ada data pribadi, foto pengguna, password, token atau kunci.
   Installer tidak membawa folder data, backup, .env, node_modules atau .git.
   Uji dependency: npm ci. Jika gagal, jangan upload dahulu.

3. Buat repository GitHub PRIVATE baru, kosong (tanpa README/gitignore).
   Dari terminal folder DEPLOY (bukan project asli):
     git init -b main
     git add .
     git status --short
   Periksa daftar file. Tidak boleh ada data/, .env, node_modules, file .key,
   backup atau akun asli. Lalu:
     git commit -m "PresensiCerdas v2.0 demo deployment"
     git remote add origin URL_REPOSITORY_GITHUB_ANDA
     git push -u origin main
   Ganti URL_REPOSITORY_GITHUB_ANDA dengan URL HTTPS dari GitHub.
   Jika git meminta login, gunakan mekanisme resmi GitHub. Jangan kirim token.

4. Render > New Web Service > Git Provider > pilih repo tersebut.
   Name: presensicerdas (atau nama tersedia)
   Language/Runtime: Node
   Branch: main
   Root Directory: kosong
   Build Command: npm ci
   Start Command: node cloud-start.cjs
   Health Check Path (Advanced): /healthz
   Region: Singapore jika tersedia
   Instance: Free untuk demo sementara saja, atau paid untuk persistent disk.
   Environment Variables:
     PC_DATA_MODE = temporary     (untuk Free)
     PC_DEMO_ACCESS = kode acak dari perintah di bawah
   Buat kode akses dengan terminal:
     node -e "console.log(require('node:crypto').randomBytes(24).toString('hex'))"
   Simpan di Render Environment saja. Jangan commit, jangan kirim screenshot
   berisi kode. RENDER_EXTERNAL_URL dan PORT disediakan otomatis oleh Render.
   .node-version menetapkan Node 24.22.1; apabila dependency lokal mensyaratkan
   versi lain, sesuaikan setelah memeriksa package.json dan log build.

5. Klik Deploy. Setelah live, buka URL HTTPS yang diberikan Render di browser.
   Dialog akses pertama: username demo, password PC_DEMO_ACCESS.
   Lalu registrasi akun uji di halaman PresensiCerdas. Gunakan identitas dan
   password khusus demo, bukan akun asli. Share URL dan kode akses secara
   terpisah hanya kepada penguji yang diizinkan. Kode akses bukan password akun.
   Uji Android Chrome / iPhone Safari, login, check-in, check-out, riwayat.
   Kamera: gunakan halaman Verifikasi wajah, ambil dua sampel wajah sendiri.
   Hanya berjalan di browser, tidak menyimpan atau mengirim descriptor.
   Absensi tidak menjadi bukti liveness, lokasi, atau identitas fisik.

6. Jika data perlu tetap tersimpan, pilih layanan berbayar dengan disk:
   mount path /opt/render/project/src/data (root repo diisi kosong),
   PC_DATA_MODE = persistent. Launcher menolak mulai jika mount tidak ada.
   Database fresh dibuat otomatis. Free tidak memiliki persistent disk,
   data bisa hilang setiap restart/deploy/spin-down. Jangan pakai data nyata.
   Admin: setelah membuat akun demo sendiri, pada layanan paid buka Shell
   dan jalankan node scripts/promote-admin.js "email-akun-demo-anda"
   lalu login ulang. Jangan mempromosikan akun orang lain. Free tidak punya
   Shell, jadi paket ini belum menyediakan provisioning admin Free. Admin,
   KNN, dan laporan seluruh akun masih bisa diuji pada project lokal.
   KNN aktual memerlukan set data historis yang cukup; data fresh belum cukup.
   Sesi berada dalam memori; restart membuat pengguna login kembali.

7. Project ini adalah prototipe demo terbatas, bukan sistem produksi. Akses
   menggunakan kode demo bersama + autentikasi aplikasi. Jangan gunakan untuk
   absensi sungguhan atau biometrik orang lain. Jika ingin produksi, perlu
   audit keamanan, kebijakan privasi, kontrol pengguna dan penyimpanan aman.
   Paket mempertahankan modul lokal, tetapi versi cloud mengganti enrollment
   wajah dengan uji dua sampel dalam browser. PWA penuh hanya bila tahap 12.1
   sudah terpasang sebelumnya; CSS mobile ikut ditambahkan pada export.

DOKUMENTASI RESMI:
https://render.com/docs/web-services
https://render.com/docs/free
https://render.com/docs/disks
https://render.com/docs/node-version
