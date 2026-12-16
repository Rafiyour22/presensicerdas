
// ==========================================
// HTML ELEMENTS
// ==========================================

const $ = (id) => document.getElementById(id);

const authForm = $("authForm");

const loginTab = $("loginTab");
const registerTab = $("registerTab");

const nameInput = $("name");
const emailInput = $("email");
const passwordInput = $("password");
const confirmInput = $("confirmPassword");

const submitButton = $("submitButton");
const togglePassword = $("togglePassword");

let mode = "login";

// ==========================================
// FORM MODE
// ==========================================

function setMode(newMode) {
    mode = newMode;

    const isRegister = mode === "register";

    $("nameGroup").hidden = !isRegister;
    $("confirmGroup").hidden = !isRegister;

    nameInput.disabled = !isRegister;
    confirmInput.disabled = !isRegister;

    nameInput.required = isRegister;
    confirmInput.required = isRegister;

    passwordInput.autocomplete = isRegister
        ? "new-password"
        : "current-password";

    passwordInput.minLength = isRegister ? 12 : 0;

    loginTab.classList.toggle("active", !isRegister);

    registerTab.classList.toggle("active", isRegister);

    loginTab.setAttribute("aria-pressed", String(!isRegister));

    registerTab.setAttribute("aria-pressed", String(isRegister));

    $("formTitle").textContent = isRegister
        ? "Buat akun baru"
        : "Selamat datang!";

    $("formSubtitle").textContent = isRegister
        ? "Daftar untuk bergabung dengan PresensiCerdas."
        : "Masuk untuk mengakses akun Anda.";

    submitButton.textContent = isRegister
        ? "Buat akun sekarang"
        : "Masuk ke akun";

    $("switchLabel").textContent = isRegister
        ? "Sudah punya akun?"
        : "Belum punya akun?";

    $("switchMode").textContent = isRegister
        ? "Masuk sekarang"
        : "Daftar sekarang";

    passwordInput.value = "";
    confirmInput.value = "";

    passwordInput.type = "password";
    togglePassword.textContent = "Lihat";

    hideMessage();
}

// ==========================================
// MESSAGE HANDLING
// ==========================================

function showMessage(text, type = "error") {
    const message = $("message");

    message.textContent = text;
    message.className = "message " + type;
    message.hidden = false;
}

function hideMessage() {
    $("message").hidden = true;
}

// ==========================================
// API REQUEST
// ==========================================

async function requestAPI(endpoint, data) {
    const response = await fetch(
        "/api/auth/" + endpoint,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            credentials: "same-origin",

            body: JSON.stringify(data)
        }
    );

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error("Respons server tidak valid.");
    }

    if (!response.ok) {
        throw new Error(
            result.message || "Permintaan gagal."
        );
    }

    return result;
}

// ==========================================
// AUTHENTICATED VIEW
// ==========================================


// PC_ADMIN_STAGE6
function showAccount(user) {
    window.location.replace(user.role === "admin" ? "/admin.html" : "/dashboard.html");
}


// ==========================================
// REGISTER AND LOGIN
// ==========================================

authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage();

    const currentMode = mode;

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (currentMode === "register") {

        if (nameInput.value.trim().length < 3) {
            showMessage("Nama minimal 3 karakter.");
            return;
        }

        if (password.length < 12) {
            showMessage("Password minimal 12 karakter.");
            return;
        }

        if (password !== confirmInput.value) {
            showMessage("Konfirmasi password tidak cocok.");
            return;
        }

    }

    submitButton.disabled = true;
    loginTab.disabled = true;
    registerTab.disabled = true;
    $("switchMode").disabled = true;

    submitButton.textContent = "Memproses...";

    try {

        if (currentMode === "register") {

            const result = await requestAPI("register", {
                name: nameInput.value.trim(),
                email: email,
                password: password
            });

            setMode("login");

            emailInput.value = email;

            showMessage(result.message, "success");

        } else {

            const result = await requestAPI("login", {
                email: email,
                password: password
            });

            showAccount(result.user);

        }

    } catch (error) {

        showMessage(error.message);

    } finally {

        submitButton.disabled = false;
        loginTab.disabled = false;
        registerTab.disabled = false;
        $("switchMode").disabled = false;

        submitButton.textContent = mode === "register"
            ? "Buat akun sekarang"
            : "Masuk ke akun";

    }
});

// ==========================================
// PASSWORD VISIBILITY
// ==========================================

togglePassword.addEventListener("click", () => {
    const isHidden = passwordInput.type === "password";

    passwordInput.type = isHidden
        ? "text"
        : "password";

    togglePassword.textContent = isHidden
        ? "Sembunyikan"
        : "Lihat";
});

// ==========================================
// SESSION CHECK
// ==========================================

async function checkSession() {
    try {

        const response = await fetch("/api/auth/me", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.status === 401) {
            return;
        }

        if (!response.ok) {
            throw new Error("Gagal memeriksa sesi.");
        }

        const result = await response.json();

        showAccount(result.user);

    } catch (error) {

        console.error(error);

        showMessage(
            "Koneksi ke server belum tersedia."
        );

    }
}

// ==========================================
// LOGOUT
// ==========================================

$("logoutButton").addEventListener("click", async () => {

    $("logoutButton").disabled = true;

    try {

        await requestAPI("logout", {});

        $("accountView").hidden = true;
        $("authView").hidden = false;

        authForm.reset();

        setMode("login");

        showMessage(
            "Anda berhasil keluar dari akun.",
            "success"
        );

        document.title = "PresensiCerdas | Login";

    } catch (error) {

        $("accountMessage").textContent = error.message;

    } finally {

        $("logoutButton").disabled = false;

    }

});

// ==========================================
// NAVIGATION
// ==========================================

loginTab.addEventListener("click", () => {
    setMode("login");
});

registerTab.addEventListener("click", () => {
    setMode("register");
});

$("switchMode").addEventListener("click", () => {
    setMode(
        mode === "login" ? "register" : "login"
    );
});

// ==========================================
// INITIALIZATION
// ==========================================

setMode("login");

checkSession();
