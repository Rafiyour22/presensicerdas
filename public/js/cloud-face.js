'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const video = $('pcVideo');
  const start = $('pcStart'), sample = $('pcSample'), compare = $('pcCompare');
  const status = text => { $('pcFaceStatus').textContent = text; };
  let stream = null, reference = null, busy = false, active = false, epoch = 0;
  function controls() {
    start.disabled = !active || busy || !!stream;
    sample.disabled = busy || !stream;
    compare.disabled = busy || !stream || !reference;
  }
  function stop() {
    epoch++;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null; reference = null; video.srcObject = null;
    status('Kamera berhenti. Sampel dihapus dari memori aplikasi.'); controls();
  }
  function action(fn) {
    return async () => {
      if (busy || !active) return;
      busy = true; controls();
      try { await fn(epoch); } catch (e) { status(e.message || 'Uji gagal.'); }
      finally { busy = false; controls(); }
    };
  }
  async function capture(ticket) {
    if (!stream || video.readyState < 2) throw Error('Kamera belum siap.');
    const faces = await faceapi.detectAllFaces(video,
      new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.65 }))
      .withFaceLandmarks().withFaceDescriptors();
    if (ticket !== epoch) throw Error('Kamera sudah dihentikan.');
    if (faces.length !== 1 || faces[0].detection.score < 0.75 ||
        faces[0].detection.box.width < 100 || faces[0].detection.box.height < 100) {
      throw Error('Pastikan satu wajah terlihat jelas dan cukup dekat.');
    }
    return faces[0].descriptor;
  }
  start.addEventListener('click', action(async ticket => {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !globalThis.faceapi) {
      throw Error('HTTPS, kamera, atau library belum tersedia.');
    }
    status('Memuat model lokal...');
    const base = '/assets/faceapi/models';
    await Promise.all([faceapi.nets.tinyFaceDetector.loadFromUri(base),
      faceapi.nets.faceLandmark68Net.loadFromUri(base), faceapi.nets.faceRecognitionNet.loadFromUri(base)]);
    if (ticket !== epoch) return;
    const candidate = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    if (ticket !== epoch) { candidate.getTracks().forEach(t => t.stop()); return; }
    stream = candidate; video.srcObject = stream;
    try { await video.play(); } catch (e) { stop(); throw e; }
    stream.getTracks().forEach(t => t.addEventListener('ended', stop));
    status('Kamera aktif. Ambil sampel A.');
  }));
  sample.addEventListener('click', action(async ticket => {
    reference = await capture(ticket); status('Sampel A siap. Ubah sedikit sudut, lalu bandingkan B.');
  }));
  compare.addEventListener('click', action(async ticket => {
    const probe = await capture(ticket);
    const distance = Math.hypot(...Array.from(reference, (v, i) => v - probe[i]));
    status((distance <= 0.48 ? 'Cocok' : 'Tidak cocok') + ' · jarak ' + distance.toFixed(4) + ' · ambang prototipe 0,48');
  }));
  $('pcStop').addEventListener('click', stop);
  window.addEventListener('pagehide', stop);
  fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' }).then(r => {
    if (!r.ok) { location.replace('/'); return; }
    active = true; controls(); status('Siap. Kamera belum aktif.');
  }).catch(() => status('Sesi belum dapat diperiksa. Muat ulang halaman.'));
})();
