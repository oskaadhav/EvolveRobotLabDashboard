// ===================== ERL FULL SYSTEM + DRAG DROP =====================

// ===== HASH =====
async function hashPassword(password) {
  const msgBuffer = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// ===== ELEMENTS =====
const loginScreen = document.getElementById("login-screen");
const appShell = document.getElementById("app-shell");
const mainContent = document.getElementById("main-content");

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
const btnSignup = document.getElementById("btn-signup");
const signupError = document.getElementById("signup-error");
const signupSuccess = document.getElementById("signup-success");

// Toggle
document.getElementById("show-signup").onclick = () => {
  document.getElementById("login-form").classList.add("hidden");
  document.getElementById("signup-form").classList.remove("hidden");
};

document.getElementById("show-login").onclick = () => {
  document.getElementById("signup-form").classList.add("hidden");
  document.getElementById("login-form").classList.remove("hidden");
};

// Logout
document.getElementById("btn-logout").onclick = () => {
  localStorage.removeItem("currentUser");
  location.reload();
};

// ===== INIT =====
async function init() {
  let users = JSON.parse(localStorage.getItem("users") || "[]");
  let tasks = JSON.parse(localStorage.getItem("tasks") || "[]");

  if (users.length === 0) {
    const pass = await hashPassword("admin123");
    users = [
      { name: "Admin", email: "admin@erl.com", password: pass, role: "admin", xp: 100 }
    ];
    localStorage.setItem("users", JSON.stringify(users));
  }

  if (tasks.length === 0) {
    tasks = [
      { id: 1, title: "Arduino Basics", status: "todo" },
      { id: 2, title: "Line Follower Robot", status: "progress" },
      { id: 3, title: "ROS Intro", status: "done" }
    ];
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }
}

// ===== LOGIN =====
btnLogin.onclick = async () => {
  const email = loginEmail.value;
  const pass = loginPassword.value;

  const users = JSON.parse(localStorage.getItem("users"));
  const hashed = await hashPassword(pass);

  const user = users.find(u => u.email === email && u.password === hashed);

  if (!user) {
    loginError.textContent = "Invalid login";
    return;
  }

  localStorage.setItem("currentUser", JSON.stringify(user));
  loadApp(user);
};

// ===== SIGNUP =====
btnSignup.onclick = async () => {
  const name = signupName.value;
  const email = signupEmail.value;
  const pass = signupPassword.value;
  const confirm = signupConfirm.value;

  if (pass !== confirm) {
    signupError.textContent = "Passwords mismatch";
    return;
  }

  let users = JSON.parse(localStorage.getItem("users"));

  if (users.find(u => u.email === email)) {
    signupError.textContent = "User exists";
    return;
  }

  const hashed = await hashPassword(pass);

  users.push({ name, email, password: hashed, role: "student", xp: 0 });

  localStorage.setItem("users", JSON.stringify(users));

  signupSuccess.textContent = "Account created";
};

// ===== LOAD APP =====
function loadApp(user) {
  loginScreen.classList.add("hidden");
  appShell.classList.remove("hidden");

  document.getElementById("topbar-name").textContent = user.name;
  document.getElementById("topbar-role").textContent = user.role;

  renderDashboard(user);
}

// ===== DASHBOARD =====
function renderDashboard(user) {
  mainContent.innerHTML = `
    <h2>Dashboard</h2>
    ${renderKanban()}
    ${user.role === "admin" ? renderAdmin() : ""}
    ${renderLeaderboard()}
  `;
}

// ===== KANBAN =====
function renderKanban() {
  const tasks = JSON.parse(localStorage.getItem("tasks"));

  return `
  <div class="kanban">
    ${col("Not Started", tasks.filter(t => t.status === "todo"), "todo")}
    ${col("In Progress", tasks.filter(t => t.status === "progress"), "progress")}
    ${col("Done", tasks.filter(t => t.status === "done"), "done")}
  </div>`;
}

function col(title, tasks, status) {
  return `
  <div class="kanban-col">
    <div class="kanban-col-header">${title}</div>
    <div class="kanban-col-body"
         ondragover="allowDrop(event)"
         ondrop="dropTask(event, '${status}')">
      ${tasks.map(card).join("")}
    </div>
  </div>`;
}

function card(t) {
  return `
  <div class="kanban-card"
       draggable="true"
       ondragstart="dragTask(event, ${t.id})">
    <div>${t.title}</div>
  </div>`;
}

// ===== DRAG DROP =====
let draggedTaskId = null;

window.dragTask = function(e, id) {
  draggedTaskId = id;
  e.target.classList.add("dragging");
};

window.allowDrop = function(e) {
  e.preventDefault();
};

window.dropTask = function(e, newStatus) {
  e.preventDefault();

  let tasks = JSON.parse(localStorage.getItem("tasks"));

  tasks = tasks.map(t =>
    t.id === draggedTaskId ? { ...t, status: newStatus } : t
  );

  localStorage.setItem("tasks", JSON.stringify(tasks));

  const user = JSON.parse(localStorage.getItem("currentUser"));
  renderDashboard(user);
};

// ===== ADMIN =====
function renderAdmin() {
  return `
    <h3>Add Task</h3>
    <input id="taskInput" placeholder="Task name">
    <button onclick="addTask()">Add</button>
  `;
}

window.addTask = function() {
  const title = document.getElementById("taskInput").value;

  let tasks = JSON.parse(localStorage.getItem("tasks"));

  tasks.push({
    id: Date.now(),
    title,
    status: "todo"
  });

  localStorage.setItem("tasks", JSON.stringify(tasks));

  const user = JSON.parse(localStorage.getItem("currentUser"));
  renderDashboard(user);
};

// ===== LEADERBOARD =====
function renderLeaderboard() {
  const users = JSON.parse(localStorage.getItem("users"));

  users.sort((a, b) => b.xp - a.xp);

  return `
    <h3>Leaderboard</h3>
    <ul>
      ${users.map(u => `<li>${u.name} - ${u.xp} XP</li>`).join("")}
    </ul>
  `;
}

// ===== SESSION =====
function checkSession() {
  const user = JSON.parse(localStorage.getItem("currentUser"));
  if (user) loadApp(user);
}

// ===== START =====
(async () => {
  await init();
  checkSession();
})();