// ===================== ERL ORIGINAL SYSTEM (FIXED) =====================

// ===== HASH =====
async function hashPassword(password) {
  const msgBuffer = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// ===== SPECIALIZATION =====
const SPECIALIZATIONS = ["AI", "ROS", "Embedded", "Electronics", "Python", "Arduino"];

// ===== ELEMENTS =====
const loginScreen = document.getElementById("login-screen");
const appShell = document.getElementById("app-shell");

// Login
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const btnLogin = document.getElementById("btn-login");
const loginError = document.getElementById("login-error");

// Signup
const signupName = document.getElementById("signup-name");
const signupEmail = document.getElementById("signup-email");
const signupPassword = document.getElementById("signup-password");
const signupConfirm = document.getElementById("signup-confirm");
const signupSpec = document.getElementById("signup-spec");
const btnSignup = document.getElementById("btn-signup");
const signupError = document.getElementById("signup-error");
const signupSuccess = document.getElementById("signup-success");

// ===== TOGGLE =====
document.getElementById("show-signup").onclick = () => {
  document.getElementById("login-form").classList.add("hidden");
  document.getElementById("signup-form").classList.remove("hidden");
};

document.getElementById("show-login").onclick = () => {
  document.getElementById("signup-form").classList.add("hidden");
  document.getElementById("login-form").classList.remove("hidden");
};

// ===== LOGOUT =====
document.getElementById("btn-logout").onclick = () => {
  localStorage.removeItem("currentUser");
  location.reload();
};

// ===== INIT =====
async function init() {
  let users = JSON.parse(localStorage.getItem("users") || "[]");

  // Create admin if none
  if (users.length === 0) {
    const pass = await hashPassword("admin123");
    users.push({
      name: "Admin",
      email: "admin@erl.com",
      password: pass,
      role: "admin",
      specialization: "Core",
      xp: 100
    });
    localStorage.setItem("users", JSON.stringify(users));
  }

  // Populate specialization dropdown
  if (signupSpec && signupSpec.options.length <= 1) {
    SPECIALIZATIONS.forEach(spec => {
      const opt = document.createElement("option");
      opt.value = spec;
      opt.textContent = spec;
      signupSpec.appendChild(opt);
    });
  }
}

// ===== LOGIN =====
btnLogin.addEventListener("click", async () => {
  loginError.textContent = "";

  const email = loginEmail.value.trim();
  const password = loginPassword.value.trim();

  if (!email || !password) {
    loginError.textContent = "Enter credentials";
    return;
  }

  const users = JSON.parse(localStorage.getItem("users"));
  const hashed = await hashPassword(password);

  const user = users.find(u => u.email === email && u.password === hashed);

  if (!user) {
    loginError.textContent = "Invalid login";
    return;
  }

  localStorage.setItem("currentUser", JSON.stringify(user));
  showApp(user);
});

// ===== SIGNUP =====
btnSignup.addEventListener("click", async () => {
  signupError.textContent = "";
  signupSuccess.textContent = "";

  const name = signupName.value.trim();
  const email = signupEmail.value.trim();
  const password = signupPassword.value;
  const confirm = signupConfirm.value;
  const spec = signupSpec.value;

  if (!name || !email || !password || !confirm || !spec) {
    signupError.textContent = "Fill all fields";
    return;
  }

  if (password !== confirm) {
    signupError.textContent = "Passwords mismatch";
    return;
  }

  let users = JSON.parse(localStorage.getItem("users"));

  if (users.find(u => u.email === email)) {
    signupError.textContent = "User exists";
    return;
  }

  const hashed = await hashPassword(password);

  users.push({
    name,
    email,
    password: hashed,
    role: "student",
    specialization: spec,
    xp: 0
  });

  localStorage.setItem("users", JSON.stringify(users));

  signupSuccess.textContent = "Account created";

  setTimeout(() => {
    document.getElementById("signup-form").classList.add("hidden");
    document.getElementById("login-form").classList.remove("hidden");
  }, 800);
});

// ===== SHOW APP =====
function showApp(user) {
  loginScreen.classList.add("hidden");
  appShell.classList.remove("hidden");

  document.getElementById("topbar-name").textContent = user.name;
  document.getElementById("topbar-role").textContent =
    user.role + (user.specialization ? " • " + user.specialization : "");

  // 👉 IMPORTANT: call YOUR ORIGINAL render function
  if (typeof renderDashboard === "function") {
    renderDashboard(user);
  }
}

// ===== SESSION =====
function checkSession() {
  const user = JSON.parse(localStorage.getItem("currentUser"));
  if (user) showApp(user);
}

// ===================== DRAG & DROP (NON-DESTRUCTIVE) =====================

let draggedId = null;

window.dragTask = function (e, id) {
  draggedId = id;
  e.target.classList.add("dragging");
};

window.allowDrop = function (e) {
  e.preventDefault();
};

window.dropTask = function (e, status) {
  e.preventDefault();

  let tasks = JSON.parse(localStorage.getItem("tasks") || "[]");

  tasks = tasks.map(t =>
    t.id === draggedId ? { ...t, status } : t
  );

  localStorage.setItem("tasks", JSON.stringify(tasks));

  const user = JSON.parse(localStorage.getItem("currentUser"));

  // re-render using YOUR system
  if (typeof renderDashboard === "function") {
    renderDashboard(user);
  }
};

// ===== START =====
(async () => {
  await init();
  checkSession();
})();