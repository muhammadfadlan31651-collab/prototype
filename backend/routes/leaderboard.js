const express = require("express");
const pool = require("../db/pool");
const { optionalAuth } = require("../middleware/auth");
const { asyncHandler } = require("../middleware/errorHandler");
const { parseLeaderboardLevel } = require("../middleware/validate");

const router = express.Router();

router.get(
  "/leaderboard",
  optionalAuth,
  asyncHandler(async (req, res) => {
    const level = parseLeaderboardLevel(req.query.level);

    const result = await pool.query(
      `SELECT best.user_id, u.username, best.level, best.skor, best.waktu
       FROM (
         SELECT DISTINCT ON (s.user_id, s.level)
           s.user_id, s.level, s.skor, s.waktu
         FROM sessions s
         WHERE ($1::int IS NULL OR s.level = $1)
         ORDER BY s.user_id, s.level, s.skor DESC, s.waktu ASC
       ) best
       JOIN users u ON u.id = best.user_id
       ORDER BY best.skor DESC, best.waktu ASC
       LIMIT 10`,
      [level]
    );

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
      filterLevel: level === null ? "all" : level,
      entries,
    });
  })
);

module.exports = router;
