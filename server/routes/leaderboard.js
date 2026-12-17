const express = require("express");
const pool = require("../db/pool");
const { optionalAuth } = require("../middleware/auth");

const router = express.Router();

// GET /api/leaderboard?level=1|2|3|all — Top 10 skor tertinggi, bisa difilter per level
router.get("/leaderboard", optionalAuth, async (req, res) => {
  const levelParam = req.query.level;
  const hasLevelFilter = levelParam && levelParam !== "all";
  const level = hasLevelFilter ? Number(levelParam) : null;

  if (hasLevelFilter && (!Number.isInteger(level) || level < 1)) {
    return res.status(400).json({ error: "Filter level tidak valid." });
  }

  try {
    // Ambil skor terbaik tiap user per level agar satu pemain tidak memenuhi seluruh papan
    const query = hasLevelFilter
      ? `
        SELECT best.user_id, u.username, best.level, best.skor, best.waktu
        FROM (
          SELECT DISTINCT ON (s.user_id, s.level)
            s.user_id, s.level, s.skor, s.waktu
          FROM sessions s
          WHERE s.level = $1
          ORDER BY s.user_id, s.level, s.skor DESC, s.waktu ASC
        ) best
        JOIN users u ON u.id = best.user_id
        ORDER BY best.skor DESC, best.waktu ASC
        LIMIT 10
      `
      : `
        SELECT best.user_id, u.username, best.level, best.skor, best.waktu
        FROM (
          SELECT DISTINCT ON (s.user_id, s.level)
            s.user_id, s.level, s.skor, s.waktu
          FROM sessions s
          ORDER BY s.user_id, s.level, s.skor DESC, s.waktu ASC
        ) best
        JOIN users u ON u.id = best.user_id
        ORDER BY best.skor DESC, best.waktu ASC
        LIMIT 10
      `;

    const params = hasLevelFilter ? [level] : [];
    const result = await pool.query(query, params);
    const currentUserId = req.user ? req.user.id : null;

    const entries = result.rows.map((row, idx) => ({
      rank: idx + 1,
      userId: Number(row.user_id),
      username: row.username,
      level: Number(row.level),
      skor: Number(row.skor),
      waktu: row.waktu,
      isCurrentUser: currentUserId !== null && Number(row.user_id) === currentUserId,
    }));

    return res.json({
      filterLevel: hasLevelFilter ? level : "all",
      entries,
    });
  } catch (err) {
    console.error("[LEADERBOARD]", err);
    return res.status(500).json({ error: "Gagal memuat leaderboard." });
  }
});

module.exports = router;
