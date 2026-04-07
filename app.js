// ===================== ERL CLEAN REBUILD =====================

// ===== CONSTS =====
const SPECIALIZATIONS = ["AI", "ROS", "Embedded", "Electronics", "Python", "Arduino"];
const STORAGE_KEYS = {
  USERS: "users",
  TASKS: "tasks",
  CURRENT_USER: "currentUser",
  MESSAGES: "chatMessages"
};

let currentUser = null;
let draggedTask = null;

// ===== DOM =====
const loginScreen = document.getElementById("login-screen");
const appShell = document.getElementById("app-shell");
const mainContent = document.getElementById("main-content");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const btnLogin = document.getElementById("btn-login");
const loginError = document.getElementById("login-error");
const signupName = document.getElementById("signup-name");
const signupEmail = document.getElementById("signup-email");
const signupPassword = document.getElementById("signup-password");
const signupConfirm = document.getElementById("signup-confirm");
const signupSpec = document.getElementById("signup-spec");
const btnSignup = document.getElementById("btn-signup");
const signupError = document.getElementById("signup-error");
const signupSuccess = document.getElementById("signup-success");
const btnLogout = document.getElementById("btn-logout");
const btnDeleteAccount = document.getElementById("btn-delete-account");

// ===== UTIL =====
async function hashPassword(password) {
  const msgBuffer = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

function safeParse(key, fallback = []) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getUsers() {
  return safeParse(STORAGE_KEYS.USERS, []);
}

function getStudents() {
  return getUsers().filter(u => u.role === "student");
}

function getTasks() {
  return safeParse(STORAGE_KEYS.TASKS, []).map(task => ({
    id: task.id ?? Date.now(),
    title: task.title ?? "Untitled",
    description: task.description ?? "",
    status: task.status ?? "todo",
    assignedTo: task.assignedTo ?? ""
  }));
}

function saveTasks(tasks) {
  writeJson(STORAGE_KEYS.TASKS, tasks);
}

function getCurrentTasks() {
  if (!currentUser) return [];
  return getTasks().filter(t => t.assignedTo === currentUser.email);
}

function getMessages() {
  return safeParse(STORAGE_KEYS.MESSAGES, []);
}

function saveMessages(messages) {
  writeJson(STORAGE_KEYS.MESSAGES, messages);
}

// ===== INIT =====
async function init() {
  let users = getUsers();
  if (!users.some(u => u.email === "admin@erl.com")) {
    const pass = await hashPassword("admin123");
    users.push({
      name: "Admin",
      email: "admin@erl.com",
      password: pass,
      role: "admin",
      specialization: "Core",
      xp: 100
    });
    writeJson(STORAGE_KEYS.USERS, users);
  }

  const tasks = getTasks();
  if (tasks.length === 0) {
    saveTasks([
      { id: 1, title: "Arduino Basics", description: "Brush up on circuits", status: "todo", assignedTo: "" },
      { id: 2, title: "Line Follower Robot", description: "Calibrate sensors", status: "progress", assignedTo: "" },
      { id: 3, title: "ROS Intro", description: "Complete tutorials", status: "done", assignedTo: "" }
    ]);
  }

  if (signupSpec.options.length <= 1) {
    SPECIALIZATIONS.forEach(spec => {
      const option = document.createElement("option");
      option.value = spec;
      option.textContent = spec;
      signupSpec.appendChild(option);
    });
  }
}

// ===== TOGGLERS =====
document.getElementById("show-signup").onclick = () => {
  document.getElementById("login-form").classList.add("hidden");
  document.getElementById("signup-form").classList.remove("hidden");
  loginError.textContent = "";
  signupSuccess.textContent = "";
};

document.getElementById("show-login").onclick = () => {
  document.getElementById("signup-form").classList.add("hidden");
  document.getElementById("login-form").classList.remove("hidden");
  signupError.textContent = "";
};

btnLogout.onclick = () => {
  currentUser = null;
  localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  location.reload();
};

btnDeleteAccount.onclick = () => deleteCurrentAccount();

// ===== LOGIN =====
btnLogin.onclick = async () => {
  const users = getUsers();
  const hashed = await hashPassword(loginPassword.value);
  const email = loginEmail.value.trim().toLowerCase();
  const user = users.find(u => u.email.toLowerCase() === email && u.password === hashed);
  if (!user) {
    loginError.textContent = "Invalid login";
    return;
  }
  currentUser = user;
  writeJson(STORAGE_KEYS.CURRENT_USER, user);
  renderDashboard(user);
};

// ===== SIGNUP =====
btnSignup.onclick = async () => {
  signupError.textContent = "";
  signupSuccess.textContent = "";
  const name = signupName.value.trim();
  const email = signupEmail.value.trim().toLowerCase();
  const pass = signupPassword.value;
  const confirm = signupConfirm.value;
  const spec = signupSpec.value;

  if (!name || !email || !pass || !confirm || !spec) {
    signupError.textContent = "Fill all fields";
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    signupError.textContent = "Enter a valid email";
    return;
  }

  if (pass !== confirm) {
    signupError.textContent = "Passwords mismatch";
    return;
  }

  const users = getUsers();
  if (users.some(u => u.email === email)) {
    signupError.textContent = "User exists";
    return;
  }

  const hashed = await hashPassword(pass);
  users.push({ name, email, password: hashed, role: "student", specialization: spec, xp: 0 });
  writeJson(STORAGE_KEYS.USERS, users);
  signupSuccess.textContent = "Account created. You can log in now.";
  signupName.value = "";
  signupEmail.value = "";
  signupPassword.value = "";
  signupConfirm.value = "";
  signupSpec.selectedIndex = 0;
};

// ===== MOUNT =====
function renderDashboard(user) {
  currentUser = user;
  loginScreen.classList.add("hidden");
  appShell.classList.remove("hidden");
  document.getElementById("topbar-name").textContent = user.name;
  document.getElementById("topbar-role").textContent = `${user.role} • ${user.specialization}`;

  if (user.role === "admin") {
    mainContent.innerHTML = `
      <div class="section-title">Admin Desk</div>
      ${renderAdmin()}
      <div class="chat-card">${renderChatLayout()}</div>
    `;
    initAdminView();
    wireChatSubmit();
    refreshChat();
    return;
  }

  mainContent.innerHTML = `
    <div class="section-title">Your Task Board</div>
    <div id="kanban-wrapper">${renderKanban()}</div>
    <div class="chat-card" id="chat-wrapper">${renderChatLayout()}</div>
  `;
  wireChatSubmit();
  refreshChat();
}

function renderKanban() {
  const tasks = getCurrentTasks();
  return `
    <div class="kanban">
      ${column("Not Started", tasks.filter(t => t.status === "todo"), "todo")}
      ${column("In Progress", tasks.filter(t => t.status === "progress"), "progress")}
      ${column("Completed", tasks.filter(t => t.status === "done"), "done")}
    </div>
  `;
}

function column(title, list, status) {
  return `
    <div class="kanban-col">
      <div class="kanban-col-header">
        <span>${title}</span>
        <span class="count">${list.length}</span>
      </div>
      <div class="kanban-col-body" ondragover="allowDrop(event)" ondrop="dropTask(event,'${status}')">
        ${list.map(card).join("")}
      </div>
    </div>
  `;
}

function card(task) {
  return `
  <div class="kanban-card" draggable="true" ondragstart="dragTask(event,${task.id})">
    <div class="kc-title">${task.title}</div>
    ${task.description ? `<p class="kc-desc">${task.description}</p>` : ""}
  </div>
`;
}

function renderChatLayout() {
  const messages = getMessages();
  return `
    <div class="chat-panel">
      <div class="chat-panel-head">
        <div class="chat-panel-title">Lab Chat</div>
      </div>
      <div class="chat-thread" id="chat-thread">
        ${messages.map(messageBubble).join("")}
      </div>
      <div class="chat-composer">
        <textarea id="chat-input" placeholder="Share an update..." rows="2"></textarea>
        <button type="button" class="btn-primary" id="btn-chat-send">Send</button>
      </div>
    </div>
  `;
}

function messageBubble(message) {
  const isMine = currentUser && message.email === currentUser.email;
  return `
    <div class="chat-bubble${isMine ? " mine" : ""}">
      <div class="chat-bubble-author">${message.name}</div>
      <div class="chat-bubble-text">${message.text}</div>
      <div class="chat-bubble-time">${new Date(message.timestamp).toLocaleTimeString()}</div>
    </div>
  `;
}

function updateKanbanBoard() {
  if (currentUser?.role === "admin") return;
  const wrapper = document.getElementById("kanban-wrapper");
  if (!wrapper) return;
  wrapper.innerHTML = renderKanban();
}

// ===== DRAG =====
function dragTask(event, id) {
  draggedTask = id;
}

function allowDrop(event) {
  event.preventDefault();
}

function dropTask(event, status) {
  event.preventDefault();
  if (draggedTask === null) return;
  const tasks = getTasks().map(t => (t.id === draggedTask ? { ...t, status } : t));
  saveTasks(tasks);
  draggedTask = null;
  updateKanbanBoard();
}

function wireChatSubmit() {
  const button = document.getElementById("btn-chat-send");
  const textarea = document.getElementById("chat-input");
  if (!button || !textarea) return;
  button.onclick = () => {
    const text = textarea.value.trim();
    if (!text || !currentUser) return;
    const messages = getMessages();
    messages.push({
      id: Date.now(),
      email: currentUser.email,
      name: currentUser.name,
      text,
      timestamp: Date.now()
    });
    saveMessages(messages);
    textarea.value = "";
    refreshChat();
  };
}

function refreshChat() {
  const thread = document.getElementById("chat-thread");
  if (!thread) return;
  thread.innerHTML = getMessages().map(messageBubble).join("");
  thread.scrollTop = thread.scrollHeight;
}

window.dragTask = dragTask;
window.allowDrop = allowDrop;
window.dropTask = dropTask;
window.deleteStudentAccount = deleteStudentAccount;

// ===== ADMIN VIEW =====
function renderAdmin() {
  return `
    <div class="admin-layout">
      <section class="admin-panel">
      <div class="section-title">Create & assign task</div>
      <input class="admin-field" type="text" id="admin-task-title" placeholder="Task title">
      <textarea class="admin-field" id="admin-task-desc" rows="3" placeholder="Task description"></textarea>
      <select class="admin-field" id="admin-task-student">
          <option value="" disabled selected>Select student</option>
        </select>
        <div id="admin-task-feedback" class="admin-feedback"></div>
        <button type="button" class="btn-primary" id="admin-task-submit">Assign task</button>
      </section>
      <section class="admin-panel">
        <div class="section-title">Assigned tasks</div>
        <div id="admin-task-list"></div>
      </section>
      <section class="admin-panel">
        <div class="section-title">Student accounts</div>
        <div id="admin-student-list"></div>
      </section>
    </div>
  `;
}

function initAdminView() {
  refreshAdminAssigneeOptions();
  renderAdminTaskList();
  renderStudentList();
  document.getElementById("admin-task-submit").onclick = handleAdminTask;
}

function refreshAdminAssigneeOptions() {
  const select = document.getElementById("admin-task-student");
  if (!select) return;
  const students = getStudents();
  select.innerHTML =
    '<option value="" disabled selected>Select student</option>' +
    students.map(s => `<option value="${s.email}">${s.name} (${s.specialization})</option>`).join("");
  select.disabled = students.length === 0;
}

function handleAdminTask() {
  const titleInput = document.getElementById("admin-task-title");
  const descInput = document.getElementById("admin-task-desc");
  const studentSelect = document.getElementById("admin-task-student");
  const feedback = document.getElementById("admin-task-feedback");
  if (!titleInput || !descInput || !studentSelect) return;

  const title = titleInput.value.trim();
  const description = descInput.value.trim();
  const assignee = studentSelect.value;

  if (!title || !description || !assignee) {
    if (feedback) feedback.textContent = "All fields are required.";
    return;
  }

  const tasks = getTasks();
  tasks.push({
    id: Date.now(),
    title,
    description,
    status: "todo",
    assignedTo: assignee
  });
  saveTasks(tasks);
  if (feedback) feedback.textContent = "Task created.";
  titleInput.value = "";
  descInput.value = "";
  studentSelect.value = "";
  renderAdminTaskList();
}

function renderAdminTaskList() {
  const list = document.getElementById("admin-task-list");
  if (!list) return;
  const tasks = getTasks();
  if (tasks.length === 0) {
    list.innerHTML = '<p class="section-subtitle">No tasks yet.</p>';
    return;
  }
  list.innerHTML = tasks
    .map(
      t => `
      <article class="admin-task-item">
        <div class="ati-info">
          <div class="ati-title">${t.title}</div>
          <div class="ati-meta">${t.description}</div>
          <div class="ati-meta">${t.assignedTo ? getStudentLabel(t.assignedTo) : "Unassigned"}</div>
          <div class="ati-meta">Status: ${statusLabel(t.status)}</div>
        </div>
        <button type="button" class="btn-danger" onclick="deleteTask(${t.id})">Delete</button>
      </article>
    `
    )
    .join("");
}

function renderStudentList() {
  const container = document.getElementById("admin-student-list");
  if (!container) return;
  const students = getStudents();
  if (students.length === 0) {
    container.innerHTML = '<p class="section-subtitle">No students yet.</p>';
    return;
  }
  container.innerHTML = students
    .map(
      s => `
      <article class="student-card">
        <div>
          <div class="sc-name">${s.name}</div>
          <div class="sc-email">${s.email}</div>
          <div class="sc-spec">${s.specialization}</div>
        </div>
        <button type="button" class="btn-danger" onclick="deleteStudentAccount('${s.email}')">Delete</button>
      </article>
    `
    )
    .join("");
}

function statusLabel(status) {
  if (status === "progress") return "In Progress";
  if (status === "done") return "Completed";
  return "Not Started";
}

function deleteTask(id) {
  if (!confirm("Delete this task?")) return;
  const tasks = getTasks().filter(t => t.id !== id);
  saveTasks(tasks);
  renderAdminTaskList();
}
window.deleteTask = deleteTask;

function deleteStudentAccount(email) {
  if (!confirm("Delete this student and their tasks?")) return;
  const users = getUsers().filter(u => u.email !== email);
  writeJson(STORAGE_KEYS.USERS, users);
  const tasks = getTasks().filter(t => t.assignedTo !== email);
  saveTasks(tasks);
  renderStudentList();
  refreshAdminAssigneeOptions();
}

function getStudentLabel(email) {
  const student = getStudents().find(s => s.email === email);
  return student ? `${student.name} (${student.specialization})` : email;
}

function deleteCurrentAccount() {
  if (!currentUser) return;
  if (!confirm("Delete your account? This removes all your work.")) return;
  const users = getUsers().filter(u => u.email !== currentUser.email);
  writeJson(STORAGE_KEYS.USERS, users);
  const tasks = getTasks().filter(t => t.assignedTo !== currentUser.email);
  saveTasks(tasks);
  localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  currentUser = null;
  location.reload();
}

// ===== SESSION =====
function checkSession() {
  const user = safeParse(STORAGE_KEYS.CURRENT_USER, null);
  if (user) {
    currentUser = user;
    renderDashboard(user);
  }
}

// ===== START =====
(async () => {
  await init();
  checkSession();
})();
