process.on('uncaughtException', console.error);

const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bodyParser = require("body-parser");
const cors = require("cors");
const path = require("path");
const multer = require("multer");
const fs = require("fs");

const app = express();
const db = new sqlite3.Database("./myacademics.db");

app.use(cors());
app.use(bodyParser.json());
app.use(express.static("public"));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ---------- Multer setup ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");
    cb(null, "uploads");
  },
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname)
});
const upload = multer({ storage });

// ---------- Database ----------
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    name TEXT,
    course TEXT,
    rollno TEXT,
    avatar TEXT
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS records(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    name TEXT,
    marks INTEGER,
    FOREIGN KEY(user_id) REFERENCES users(id)
  )`);
});

// ---------- Signup ----------
app.post("/api/signup", upload.single("avatar"), (req, res) => {
  const { username, password, name, course, rollno } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: "Missing credentials" });
  const avatar = req.file ? `/uploads/${req.file.filename}` : "/default-avatar.png";
  db.run(
    "INSERT INTO users(username,password,name,course,rollno,avatar) VALUES(?,?,?,?,?,?)",
    [username, password, name || "Student", course || "B.Tech", rollno || "SE001", avatar],
    function (err) {
      if (err)
        return res.status(409).json({ error: "Username exists or database error" });
      res.json({ message: "ok", userId: this.lastID });
    }
  );
});

// ---------- Login ----------
app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  db.get(
    "SELECT * FROM users WHERE username=? AND password=?",
    [username, password],
    (err, row) => {
      if (err) return res.status(500).json({ error: "DB error" });
      if (!row) return res.status(401).json({ error: "Invalid login" });
      res.json(row);
    }
  );
});

// ---------- Records ----------
app.get("/api/records", (req, res) => {
  const uid = Number(req.query.uid);
  db.all("SELECT * FROM records WHERE user_id=?", [uid], (err, rows) => {
    if (err) return res.status(500).json({ error: "DB error" });
    res.json(rows);
  });
});

app.post("/api/records", (req, res) => {
  const { uid, name, marks } = req.body;
  db.run(
    "INSERT INTO records(user_id,name,marks) VALUES(?,?,?)",
    [uid, name, marks],
    function (err) {
      if (err) return res.status(500).json({ error: "Insert failed" });
      res.json({ id: this.lastID });
    }
  );
});

app.put("/api/records", (req, res) => {
  const { id, uid, name, marks } = req.body;
  db.run(
    "UPDATE records SET name=?, marks=? WHERE id=? AND user_id=?",
    [name, marks, id, uid],
    err => {
      if (err) return res.status(500).json({ error: "Update failed" });
      res.json({ message: "ok" });
    }
  );
});

app.delete("/api/records/:id", (req, res) => {
  const id = req.params.id;
  db.run("DELETE FROM records WHERE id=?", [id], err => {
    if (err) return res.status(500).json({ error: "Delete failed" });
    res.json({ message: "ok" });
  });
});

// ---------- Update Avatar ----------
app.post("/api/update-avatar", upload.single("avatar"), (req, res) => {
  const { uid } = req.body;
  if (!uid || !req.file)
    return res.status(400).json({ error: "Missing user or file" });

  const newAvatar = `/uploads/${req.file.filename}`;
  db.get("SELECT avatar FROM users WHERE id=?", [uid], (err, row) => {
    if (row && row.avatar && row.avatar.startsWith("/uploads/")) {
      const oldPath = path.join(__dirname, row.avatar);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
  });
  db.run("UPDATE users SET avatar=? WHERE id=?", [newAvatar, uid], err => {
    if (err) return res.status(500).json({ error: "Failed to update photo" });
    res.json({ message: "Avatar updated", avatar: newAvatar });
  });
});

// ---------- Default route ----------
app.get("/", (_req, res) =>
  res.sendFile(path.join(__dirname, "public", "index.html"))
);

// ✅ FIX: Dynamic Port for Render
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ My Academics running → http://localhost:${PORT}`);
});
