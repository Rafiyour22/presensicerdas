"use strict";
const $ = id => document.getElementById(id);
const titles = { dashboard: "Dashboard", attendance: "Absensi", history: "Riwayat absensi", profile: "Profil saya" };
const timeFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const dateFormat = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "long", year: "numeric" });
let clockTimer;
let checking = false;
let loggedIn = false;

function updateClock() {
  const now = new Date();
  $("clock").textContent = timeFormat.format(now);
  $("date").textContent = dateFormat.format(now);
}

function showUser(user) {
  const name = user.name || "Pengguna";
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join("").toUpperCase() || "P";
  $("avatar").textContent = initials;
  $("profileAvatar").textContent = initials;
  $("headerName").textContent = name;
  $("greetingName").textContent = name.trim().split(/\s+/)[0] || "Pengguna";
  $("profileName").textContent = name;
  $("fullName").textContent = name;
  $("profileEmail").textContent = user.email || "—";
  $("headerRole").textContent = user.role === "admin" ? "Administrator" : "Pengguna";
  $("profileRole").textContent = user.role || "user";
  $("sessionGate").hidden = true;
  $("workspace").hidden = false;
  $("notice").hidden = true;
  loggedIn = true;
  updateClock();
  if (!clockTimer) clockTimer = setInterval(updateClock, 1000);
}

function showGateError(message) {
  loggedIn = false;
  $("workspace").hidden = true;
  $("sessionGate").hidden = false;
  $("gateMessage").textContent = message;
  $("retryButton").hidden = false;
  $("backLogin").hidden = false;
  clearInterval(clockTimer);
  clockTimer = undefined;
}

// Check the actual server-side session, never trust a browser-stored role.
async function checkSession() {
  if (checking) return;
  checking = true;
  $("retryButton").disabled = true;
  try {
    const response = await fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" });
    if (response.status === 401) {
      loggedIn = false;
      $("workspace").hidden = true;
      window.location.replace("/");
      return;
    }
    if (!response.ok) throw new Error("Gagal memeriksa sesi.");
    const data = await response.json();
    if (!data.user || !data.user.id) throw new Error("Data akun tidak valid.");
    showUser(data.user);
  } catch (error) {
    console.error(error);
    showGateError("Koneksi ke server gagal. Pastikan Node.js masih berjalan, lalu coba lagi.");
  } finally {
    checking = false;
    $("retryButton").disabled = false;
  }
}

function setMenu(open) {
  const sidebar = document.querySelector(".sidebar");
  sidebar.classList.toggle("open", open);
  $("overlay").hidden = !open;
  $("menuButton").setAttribute("aria-expanded", String(open));
  $("menuButton").setAttribute("aria-label", open ? "Tutup navigasi" : "Buka navigasi");
}

function navigate(page) {
  if (!Object.hasOwn(titles, page)) return;
  for (const key of Object.keys(titles)) $("page-" + key).hidden = key !== page;
  document.querySelectorAll("[data-page]").forEach(button => {
    const active = button.dataset.page === page;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  $("pageTitle").textContent = titles[page];
  document.title = titles[page] + " | PresensiCerdas";
  setMenu(false);
  window.scrollTo(0, 0);
}

async function logout() {
  const button = $("logoutButton");
  button.disabled = true;
  try {
    const response = await fetch("/api/auth/logout", {
      method: "POST", headers: { "Content-Type": "application/json" },
      credentials: "same-origin", body: JSON.stringify({})
    });
    if (!response.ok && response.status !== 401) throw new Error("Logout gagal.");
    loggedIn = false;
    $("workspace").hidden = true;
    window.location.replace("/");
  } catch (error) {
    $("notice").textContent = "Gagal keluar dari akun. Periksa koneksi server, lalu coba lagi.";
    $("notice").hidden = false;
    setMenu(false);
    window.scrollTo(0, 0);
    console.error(error);
  } finally {
    button.disabled = false;
  }
}

document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.page)));
document.querySelectorAll("[data-jump]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.jump)));
$("menuButton").addEventListener("click", () => setMenu($("overlay").hidden));
$("overlay").addEventListener("click", () => setMenu(false));
$("retryButton").addEventListener("click", checkSession);
$("logoutButton").addEventListener("click", logout);
document.addEventListener("keydown", event => { if (event.key === "Escape") setMenu(false); });
window.matchMedia("(min-width: 761px)").addEventListener("change", event => { if (event.matches) setMenu(false); });
window.addEventListener("pageshow", event => { if (event.persisted) checkSession(); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && loggedIn) checkSession(); });
// Periodic verification catches expired sessions while the tab stays open.
setInterval(() => { if (loggedIn && document.visibilityState === "visible") checkSession(); }, 60000);
checkSession();
