
const express = require("express");
const path = require("path");

const authRoutes = require("./src/routes/auth");

const app = express();
// PC_CLOUD_STAGE13
require("./src/cloud-guard.cjs")(app);
// PC_FINAL_STAGE12
require("./src/middleware/local-hardening")(app);

const PORT = Number(process.env.PORT);
const HOST = '0.0.0.0';

// ==========================================
// MIDDLEWARE
// ==========================================

app.disable("x-powered-by");

app.use(express.json({ limit: "16kb" }));

app.use(express.urlencoded({
    extended: true,
    limit: "16kb"
}));

// ==========================================
// API ROUTES
// ==========================================

app.use("/api/auth", authRoutes);

app.get("/api/status", (req, res) => {
    res.status(200).json({
        application: "PresensiCerdas",
        version: "1.1.0",
        status: "online",
        message: "Server berhasil dijalankan",
        timestamp: new Date().toISOString()
    });
});

// ==========================================
// FRONTEND
// ==========================================

// PC_ADMIN_STAGE6
app.get("/admin.html", authRoutes.requireAdminPage, (req, res) => {
    res.sendFile(path.join(__dirname, "src/views/admin.html"));
});

app.use(express.static(
    path.join(__dirname, "public")
));

// ==========================================
// START SERVER
// ==========================================

const server = app.listen(PORT, HOST);

server.on("listening", () => {
    console.log("====================================");
    console.log("          PRESENSICERDAS");
    console.log("   Intelligent Attendance System");
    console.log("====================================");
    console.log("Status  : ONLINE");
    console.log("Version : 1.1.0");
    console.log(`Port    : ${PORT}`);
    console.log(`Website : http://${HOST}:${PORT}`);
    console.log("Auth    : ENABLED");
    console.log("====================================");
});

server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
        console.error(`Port ${PORT} sudah digunakan.`);
    } else {
        console.error("Server error:", error.message);
    }

    process.exitCode = 1;
});
