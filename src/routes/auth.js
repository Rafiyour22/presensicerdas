
// ==========================================
// PRESENSICERDAS - AUTHENTICATION SYSTEM
// ==========================================

const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const router = express.Router();

const DATA_FILE = path.join(
    __dirname,
    "../../data/users.json"
);

const sessions = new Map();
const attempts = new Map();

const SESSION_DURATION = 8 * 60 * 60 * 1000;

const cookieOptions = {
    httpOnly: true,
    sameSite: "strict",
    secure: true,
    path: "/"
};

// ==========================================
// SECURITY MIDDLEWARE
// ==========================================

router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");

    const origin = req.get("origin");

    if (origin && origin !== process.env.PC_ORIGIN) {
        return res.status(403).json({
            message: "Origin tidak diizinkan."
        });
    }

    if (req.method === "POST" &&
        !req.is("application/json")) {
        return res.status(415).json({
            message: "Format data harus JSON."
        });
    }

    next();
});

function rateLimit(req, res, next) {
    const now = Date.now();
    const key = req.ip;

    let entry = attempts.get(key);

    if (!entry || now >= entry.expiresAt) {
        entry = {
            count: 0,
            expiresAt: now + 15 * 60 * 1000
        };
    }

    if (entry.count >= 20) {
        return res.status(429).json({
            message: "Terlalu banyak percobaan. Coba lagi nanti."
        });
    }

    entry.count++;

    attempts.set(key, entry);

    next();
}

// ==========================================
// DATA STORAGE
// ==========================================

// PC_SQLITE_STAGE7
const userStore = require('../config/database');
const readUsers = userStore.readUsers;

// ==========================================
// PASSWORD SECURITY
// ==========================================

function hashPassword(password, salt) {
    return crypto.scryptSync(
        password,
        salt,
        64,
        {
            N: 32768,
            r: 8,
            p: 3,
            maxmem: 64 * 1024 * 1024
        }
    ).toString("hex");
}

function verifyPassword(password, user) {
    const calculatedHash = Buffer.from(
        hashPassword(password, user.salt),
        "hex"
    );

    const storedHash = Buffer.from(
        user.passwordHash,
        "hex"
    );

    return calculatedHash.length === storedHash.length &&
        crypto.timingSafeEqual(
            calculatedHash,
            storedHash
        );
}

function publicUser(user) {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
    };
}

function normalizeEmail(email) {
    return typeof email === "string"
        ? email.trim().toLowerCase()
        : "";
}

// ==========================================
// SESSION MANAGEMENT
// ==========================================

function getToken(req) {
    const cookies = req.headers.cookie || "";

    const match = cookies.match(
        /(?:^|;\s*)pc_session=([a-f0-9]{64})(?:;|$)/
    );

    return match ? match[1] : null;
}

function cleanupSessions() {
    const now = Date.now();

    for (const [token, session] of sessions) {
        if (session.expiresAt <= now) {
            sessions.delete(token);
        }
    }
}

// ==========================================
// API REGISTER
// ==========================================

router.post("/register", rateLimit, (req, res) => {
    const { name, email, password } = req.body || {};

    const normalizedEmail = normalizeEmail(email);

    if (
        typeof name !== "string" ||
        name.trim().length < 3 ||
        name.trim().length > 100
    ) {
        return res.status(400).json({
            message: "Nama harus terdiri dari 3-100 karakter."
        });
    }

    if (
        normalizedEmail.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
        return res.status(400).json({
            message: "Alamat email tidak valid."
        });
    }

    if (
        typeof password !== "string" ||
        password.length < 12 ||
        password.length > 128
    ) {
        return res.status(400).json({
            message: "Password harus terdiri dari 12-128 karakter."
        });
    }

    const users = readUsers();

    const existingUser = users.find(
        user => user.email === normalizedEmail
    );

    if (existingUser) {
        return res.status(409).json({
            message: "Email sudah terdaftar."
        });
    }

    const salt = crypto.randomBytes(16).toString("hex");

    const newUser = {
        id: crypto.randomUUID(),
        name: name.trim(),
        email: normalizedEmail,
        salt: salt,
        passwordHash: hashPassword(password, salt),
        role: "user",
        createdAt: new Date().toISOString()
    };

    if (!userStore.insertUser(newUser)) {
        return res.status(409).json({ message: "Email sudah terdaftar." });
    }

    return res.status(201).json({
        success: true,
        message: "Registrasi berhasil. Silakan login."
    });
});

// ==========================================
// API LOGIN
// ==========================================

router.post("/login", rateLimit, (req, res) => {
    const { email, password } = req.body || {};

    if (
        typeof password !== "string" ||
        password.length > 128 ||
        password.length < 12
    ) {
        return res.status(401).json({
            message: "Email atau password salah."
        });
    }

    const users = readUsers();

    const user = users.find(
        item => item.email === normalizeEmail(email)
    );

    if (!user) {
        // Menjaga biaya komputasi untuk akun tidak ditemukan
        hashPassword(password, "00000000000000000000000000000000");

        return res.status(401).json({
            message: "Email atau password salah."
        });
    }

    if (!verifyPassword(password, user)) {
        return res.status(401).json({
            message: "Email atau password salah."
        });
    }

    cleanupSessions();

    const previousToken = getToken(req);

    if (previousToken) {
        sessions.delete(previousToken);
    }

    const token = crypto.randomBytes(32).toString("hex");

    sessions.set(token, {
        userId: user.id,
        expiresAt: Date.now() + SESSION_DURATION
    });

    res.cookie("pc_session", token, {
        ...cookieOptions,
        maxAge: SESSION_DURATION
    });

    return res.json({
        success: true,
        message: "Login berhasil.",
        user: publicUser(user)
    });
});

// ==========================================
// API CURRENT USER
// ==========================================

router.get("/me", (req, res) => {
    cleanupSessions();

    const token = getToken(req);

    const session = sessions.get(token);

    if (!session) {
        return res.status(401).json({
            message: "Silakan login terlebih dahulu."
        });
    }

    const user = readUsers().find(
        item => item.id === session.userId
    );

    if (!user) {
        sessions.delete(token);

        return res.status(401).json({
            message: "Akun tidak ditemukan."
        });
    }

    return res.json({
        success: true,
        user: publicUser(user)
    });
});

// ==========================================
// API LOGOUT
// ==========================================

router.post("/logout", (req, res) => {
    const token = getToken(req);

    if (token) {
        sessions.delete(token);
    }

    res.clearCookie("pc_session", cookieOptions);

    return res.json({
        success: true,
        message: "Logout berhasil."
    });
});

// ==========================================
// ERROR HANDLING
// ==========================================

router.use((error, req, res, next) => {
    console.error("Authentication error:", error);

    res.status(500).json({
        message: "Terjadi kesalahan pada server."
    });
});

// PC_ADMIN_STAGE6
const adminModule = require("./admin")({ getToken, sessions, readUsers, cleanupSessions });
router.use("/admin", adminModule.router);
router.requireAdminPage = adminModule.requireAdminPage;

// PC_FACE_STAGE8
router.use('/face', require('./face')({getToken,sessions,readUsers,cleanupSessions,verifyPassword}));
// PC_ATTENDANCE_STAGE9
router.use('/attendance', require('./attendance')({getToken,sessions,readUsers,cleanupSessions,verifyPassword}));
// PC_KNN_STAGE10
router.use('/knn', require('./knn')({getToken,sessions,readUsers,cleanupSessions}));
// PC_REPORTS_STAGE11
router.use('/reports', require('./reports')({getToken,sessions,readUsers,cleanupSessions}));
module.exports = router;
