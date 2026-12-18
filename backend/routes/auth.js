const express = require("express");
const pool = require("../db/pool");
const { signUserToken } = require("../middleware/auth");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const { validateUsername } = require("../middleware/validate");

const router = express.Router();

async function sendAuthResponse(res, user, status, message) {
  await pool.query("INSERT INTO login_history (user_id) VALUES ($1)", [user.id]);
  return res.status(status).json({
    message,
    token: signUserToken(user),
    user: { id: user.id, username: user.username },
  });
}

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const username = validateUsername(req.body?.username);
    const existing = await pool.query(
      "SELECT id FROM users WHERE LOWER(username) = LOWER($1)",
      [username]
    );
    if (existing.rows.length > 0) {
      throw new AppError(409, "Nama itu sudah dipakai. Coba nama lain atau klik Masuk.");
    }

    const inserted = await pool.query(
      "INSERT INTO users (username) VALUES ($1) RETURNING id, username",
      [username]
    );
    return sendAuthResponse(res, inserted.rows[0], 201, "Akun berhasil dibuat!");
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const username = validateUsername(
      req.body?.username,
      "Isi username dulu ya (3–32 karakter)."
    );
    const result = await pool.query(
      "SELECT id, username FROM users WHERE LOWER(username) = LOWER($1)",
      [username]
    );
    if (result.rows.length === 0) {
      throw new AppError(404, "Username belum terdaftar. Klik Daftar ya!");
    }

    return sendAuthResponse(res, result.rows[0], 200, "Berhasil masuk!");
  })
);

module.exports = router;
