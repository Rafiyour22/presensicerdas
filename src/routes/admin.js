"use strict";
const express = require("express");

module.exports = function createAdmin({ getToken, sessions, readUsers, cleanupSessions }) {
  const router = express.Router();
  const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" });
  const dayKey = value => { const d = new Date(value); if (!value || !Number.isFinite(d.getTime())) return null; const parts = Object.fromEntries(dayFormat.formatToParts(d).map(p => [p.type, p.value])); return `${parts.year}-${parts.month}-${parts.day}`; };
  const safeUser = ({ id, name, email, role, createdAt }) => ({ id, name, email, role, createdAt });
  function check(req) {
    cleanupSessions();
    const session = sessions.get(getToken(req));
    if (!session || session.expiresAt <= Date.now()) return { status: 401 };
    const users = readUsers();
    const user = users.find(u => u.id === session.userId);
    if (!user) return { status: 401 };
    if (user.role !== "admin") return { status: 403 };
    return { user, users };
  }
  function requireAdminPage(req, res, next) {
    res.set("Cache-Control", "no-store");
    try {
      const result = check(req);
      if (result.status === 401) return res.redirect("/");
      if (result.status === 403) return res.redirect("/dashboard.html");
      next();
    } catch (error) { console.error(error); res.status(500).send("Gagal memeriksa akses administrator."); }
  }
  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    try {
      const result = check(req);
      if (result.status) return res.status(result.status).json({ message: result.status === 401 ? "Silakan login." : "Akses khusus administrator." });
      req.adminContext = result;
      next();
    } catch (error) { next(error); }
  });
  router.get("/overview", (req, res) => {
    const { user, users } = req.adminContext;
    const now = new Date();
    const today = dayKey(now);
    const trend = Array.from({ length: 7 }, (_, i) => ({ date: dayKey(new Date(now.getTime() - (6-i)*86400000)), count: 0 }));
    const byDate = new Map(trend.map(d => [d.date, d]));
    for (const u of users) { const row = byDate.get(dayKey(u.createdAt)); if (row) row.count++; }
    const projected = users.map(safeUser).sort((a,b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    res.json({ admin: safeUser(user), users: projected, counts: { total: users.length, admin: users.filter(u=>u.role==="admin").length, user: users.filter(u=>u.role==="user").length, today: users.filter(u=>dayKey(u.createdAt)===today).length }, trend, generatedAt: now.toISOString() });
  });
  router.use((error, req, res, next) => { console.error("Admin error:", error); if (res.headersSent) return next(error); res.status(500).json({ message: "Gagal memuat data administrator." }); });
  return { router, requireAdminPage };
};
