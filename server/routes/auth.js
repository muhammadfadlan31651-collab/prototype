const express = require("express");
const pool = require("../db/pool");
const { signUserToken } = require("../middleware/auth");

const router = express.Router();

function validateUsername(username) {
  const clean = String(username || "").trim();
  if (clean.length < 3 || clean.length > 32) {
    return { valid: false, error: "Nama panggilan harus 3–32 huruf atau angka." };
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(clean)) {
    return { valid: false, error: "Nama hanya boleh huruf, angka, titik, garis bawah, atau strip." };
  }
  return { valid: true, value: clean };
}

// POST /api/auth/register — Daftar akun baru pakai username saja (tanpa PIN/email)
router.post("/register", async (req, res) => {
  const uCheck = validateUsername(req.body?.username);
  if (!uCheck.valid) {
    return res.status(400).json({ error: uCheck.error });
  }

  const username = uCheck.value;

  try {
    const existing = await pool.query(
      "SELECT id FROM users WHERE LOWER(username) = LOWER($1)",
      [username]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "Nama itu sudah dipakai. Coba nama lain atau klik Masuk." });
    }

    const inserted = await pool.query(
      `INSERT INTO users (username)
       VALUES ($1)
       RETURNING id, username, dibuat_pada`,
      [username]
    );

    const user = inserted.rows[0];
    await pool.query("INSERT INTO login_history (user_id) VALUES ($1)", [user.id]);

    const token = signUserToken(user);

    return res.status(201).json({
      message: "Akun berhasil dibuat!",
      token,
      user: { id: user.id, username: user.username },
    });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "Nama itu sudah dipakai. Coba nama lain ya." });
    }
    console.error("[AUTH/REGISTER]", err);
    return res.status(500).json({ error: "Server lagi sibuk. Coba sebentar lagi ya." });
  }
});

// POST /api/auth/login — Masuk pakai username saja
router.post("/login", async (req, res) => {
  const uCheck = validateUsername(req.body?.username);
  if (!uCheck.valid) {
    return res.status(400).json({ error: "Isi username dulu ya (3–32 karakter)." });
  }

  const username = uCheck.value;

  try {
    const result = await pool.query(
      "SELECT id, username FROM users WHERE LOWER(username) = LOWER($1)",
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Username belum terdaftar. Klik Daftar ya!" });
    }

    const user = result.rows[0];
    await pool.query("INSERT INTO login_history (user_id) VALUES ($1)", [user.id]);

    const token = signUserToken(user);
    return res.json({
      message: "Berhasil masuk!",
      token,
      user: { id: user.id, username: user.username },
    });
  } catch (err) {
    console.error("[AUTH/LOGIN]", err);
    return res.status(500).json({ error: "Server lagi sibuk. Coba sebentar lagi ya." });
  }
});

module.exports = router;
