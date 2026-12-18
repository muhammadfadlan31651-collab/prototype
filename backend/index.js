const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const express = require("express");

const pool = require("./db/pool");
const authRoutes = require("./routes/auth");
const quizRoutes = require("./routes/quiz");
const leaderboardRoutes = require("./routes/leaderboard");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const FRONTEND_DIR = path.join(__dirname, "..", "frontend");

app.use(express.json());
app.use(express.static(FRONTEND_DIR));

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
  if (req.path.startsWith("/.") || /^\/(backend|database)(\/|$)/i.test(req.path)) {
    return res.status(404).end();
  }
  return res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, async () => {
    console.log(`Server jalan di http://localhost:${PORT}`);
    if (!process.env.DATABASE_URL) {
      console.error("[DB] DATABASE_URL belum diatur di .env.");
    } else {
      try {
        await pool.query("SELECT 1");
        console.log("[DB] Database terhubung.");
      } catch (err) {
        console.error("[DB] Gagal terhubung:", err.message);
      }
    }
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.startsWith("ganti_dengan")) {
      console.error("[AUTH] JWT_SECRET belum diatur atau masih contoh di .env.");
    }
  });
}

module.exports = app;
