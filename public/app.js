function showTab(tab) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll("#tabs button").forEach(b => b.classList.remove("active"));
  document.getElementById(tab).classList.add("active");
  event.target.classList.add("active");
}

async function login() {
  const username = document.getElementById("loginUser").value.trim();
  const password = document.getElementById("loginPass").value.trim();
  const msg = document.getElementById("loginMsg");
  msg.textContent = "";

  try {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Login failed");
    localStorage.setItem("user", JSON.stringify(data));
    window.location.href = "dashboard.html";
  } catch (e) {
    msg.textContent = e.message;
  }
}

async function signup() {
  const username = document.getElementById("suUser").value.trim();
  const password = document.getElementById("suPass").value.trim();
  const name = document.getElementById("suName").value.trim();
  const course = document.getElementById("suCourse").value.trim();
  const rollno = document.getElementById("suRoll").value.trim();
  const avatar = document.getElementById("suAvatar").files[0];
  const msg = document.getElementById("signupMsg");
  msg.textContent = "";

  try {
    const form = new FormData();
    form.append("username", username);
    form.append("password", password);
    form.append("name", name);
    form.append("course", course);
    form.append("rollno", rollno);
    if (avatar) form.append("avatar", avatar);

    const res = await fetch("/api/signup", { method: "POST", body: form });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Signup failed");

    msg.style.color = "#0ea5e9";
    msg.textContent = "Account created! Switch to Login.";
    showTab("login");
  } catch (e) {
    msg.textContent = e.message;
  }
}
