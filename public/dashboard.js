const user = JSON.parse(localStorage.getItem("user") || "null");
if (!user) window.location.href = "index.html";

document.getElementById("pName").textContent = user.name || user.username;
document.getElementById("pCourse").textContent = user.course || "B.Tech";
document.getElementById("pRoll").textContent = user.rollno || "SE001";
document.getElementById("pAvatar").src = user.avatar || "/default-avatar.png";

let allRecords = [];

async function refresh() {
  const res = await fetch(`/api/records?uid=${user.id}`);
  allRecords = await res.json();
  renderTable();
}

function renderTable() {
  const body = document.getElementById("tableBody");
  const search = document.getElementById("search").value.toLowerCase();
  let rows = allRecords.filter((r) =>
    r.name.toLowerCase().includes(search)
  );
  rows.sort((a, b) => b.marks - a.marks);

  body.innerHTML = "";
  rows.forEach((r) => {
    const percent = r.marks + "%";
    body.innerHTML += `
      <tr>
        <td>${r.id}</td>
        <td contenteditable="false" id="name-${r.id}">${r.name}</td>
        <td contenteditable="false" id="marks-${r.id}">${r.marks}</td>
        <td>${percent}</td>
        <td>
          <button class="mini-btn edit" onclick="editRecord(${r.id})">✏️</button>
          <button class="mini-btn del" onclick="deleteRecord(${r.id})">🗑️</button>
        </td>
      </tr>`;
  });
  updateStats(rows);
}

function updateStats(rows) {
  const total = rows.length;
  const avg = total
    ? Math.round(rows.reduce((a, b) => a + b.marks, 0) / total)
    : 0;
  let best = "--";
  if (total) {
    const top = [...rows].sort((a, b) => b.marks - a.marks)[0];
    best = `${top.name} (${top.marks}%)`;
  }
  document.getElementById("avgPct").textContent = avg + "%";
  document.getElementById("bestSub").textContent = best;
  document.getElementById("totalSubs").textContent = total;
}

async function addRecord() {
  const name = document.getElementById("subject").value.trim();
  const marks = Number(document.getElementById("marks").value);
  if (!name || isNaN(marks) || marks < 0 || marks > 100) {
    alert("Enter valid subject and marks 0–100");
    return;
  }
  await fetch("/api/records", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ uid: user.id, name, marks }),
  });
  document.getElementById("subject").value = "";
  document.getElementById("marks").value = "";
  refresh();
}

async function editRecord(id) {
  const n = document.getElementById(`name-${id}`);
  const m = document.getElementById(`marks-${id}`);
  if (n.isContentEditable) {
    n.contentEditable = "false";
    m.contentEditable = "false";
    const newName = n.textContent.trim();
    const newMarks = Number(m.textContent.trim());
    if (!newName || isNaN(newMarks)) {
      alert("Invalid input");
      refresh();
      return;
    }
    await fetch("/api/records", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, uid: user.id, name: newName, marks: newMarks }),
    });
    refresh();
  } else {
    n.contentEditable = "true";
    m.contentEditable = "true";
    n.focus();
  }
}

async function deleteRecord(id) {
  if (!confirm("Delete this record?")) return;
  await fetch(`/api/records/${id}`, { method: "DELETE" });
  refresh();
}

async function uploadNewAvatar() {
  const file = document.getElementById("newAvatar").files[0];
  if (!file) return;

  const form = new FormData();
  form.append("avatar", file);
  form.append("uid", user.id);

  const res = await fetch("/api/update-avatar", { method: "POST", body: form });
  const data = await res.json();

  if (res.ok) {
    document.getElementById("pAvatar").src = data.avatar + "?" + Date.now();
    alert("Profile picture updated!");
  } else {
    alert("Error updating avatar: " + data.error);
  }
}

function logout() {
  localStorage.removeItem("user");
  window.location.href = "index.html";
}

document.getElementById("search").addEventListener("input", renderTable);
refresh();
