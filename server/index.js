const path = require("path");
// Baca .env dari folder utama, lalu dari folder server (salah satunya cukup)
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");

const pool = require("./db/pool");
const authRoutes = require("./routes/auth");
const quizRoutes = require("./routes/quiz");
const leaderboardRoutes = require("./routes/leaderboard");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.join(__dirname, "..");

const ALLOWED_STATIC_FILES = new Set([
  "index.html",
  "style.css",
  "addon.css",
  "assets.js",
  "data.js",
  "game.js",
  "audio.js",
  "addon.js",
  "music.mp3",
]);

app.use(express.json());

// Sajikan folder assets dan file frontend (tanpa membuka .env / server)
app.use("/assets", express.static(path.join(ROOT_DIR, "assets")));

app.get("/", (_req, res) => {
  res.sendFile(path.join(ROOT_DIR, "index.html"));
});

app.get("/:file", (req, res, next) => {
  if (ALLOWED_STATIC_FILES.has(req.params.file)) {
    return res.sendFile(path.join(ROOT_DIR, req.params.file));
  }
  return next();
});

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api", quizRoutes);
app.use("/api", leaderboardRoutes);

app.use((req, res) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ error: "Endpoint tidak ditemukan." });
  }
  return res.sendFile(path.join(ROOT_DIR, "index.html"));
});

// Di laptop server dijalankan biasa; di Vercel cukup app yang diekspor
if (!process.env.VERCEL) {
  app.listen(PORT, async () => {
    console.log(`Server jalan di http://localhost:${PORT}`);
    if (!process.env.DATABASE_URL) {
      console.warn("[DB] DATABASE_URL belum terbaca. Cek file .env.");
    } else {
      try {
        await pool.query("SELECT 1");
        console.log("[DB] Database terhubung.");
      } catch (err) {
        console.error("[DB] Gagal terhubung:", err.message);
      }
    }
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.startsWith("ganti_dengan")) {
      console.warn("[AUTH] JWT_SECRET masih contoh. Ganti dengan teks acak yang panjang.");
    }
  });
}

module.exports = app;