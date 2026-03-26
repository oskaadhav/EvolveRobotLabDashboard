async function hashPassword(password) {
  const msgBuffer = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// initialize user if not exists
async function init() {
  const users = JSON.parse(localStorage.getItem("users") || "[]");

  if (users.length === 0) {
    const defaultPass = await hashPassword("admin123");
    const defaultUser = [{ email: "admin@test.com", password: defaultPass }];
    localStorage.setItem("users", JSON.stringify(defaultUser));
  }
}

await init();

document.getElementById("loginBtn").addEventListener("click", async () => {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const status = document.getElementById("status");

  const users = JSON.parse(localStorage.getItem("users") || "[]");
  const hashed = await hashPassword(password);

  const user = users.find(u => u.email === email && u.password === hashed);

  if (user) {
    status.textContent = "Login Success";
  } else {
    status.textContent = "Invalid credentials";
  }
});
