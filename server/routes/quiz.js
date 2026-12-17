const crypto = require("crypto");
const express = require("express");
const jwt = require("jsonwebtoken");
const pool = require("../db/pool");
const { JWT_SECRET, requireAuth } = require("../middleware/auth");

const router = express.Router();

const MAX_LIVES = 3;
const LEVEL_META = [
  { level: 1, title: "Kenali Data Pribadi", subtitle: "Dasar menjaga info sensitif" },
  { level: 2, title: "Waspada Penipuan", subtitle: "Kenali phishing & pesan palsu" },
  { level: 3, title: "Jagoan Keamanan", subtitle: "Password kuat & Wi-Fi aman" },
];

// Pelacak sequence anti-replay untuk sesi kuis yang sedang berjalan
const activeAttempts = new Map();

function signAttemptToken(state) {
  return jwt.sign(
    { ...state, purpose: "quiz_attempt" },
    JWT_SECRET,
    { expiresIn: "2h" }
  );
}

async function getPassedLevels(userId) {
  const res = await pool.query(
    "SELECT level_lulus FROM progress WHERE user_id = $1 ORDER BY level_lulus ASC",
    [userId]
  );
  return res.rows.map((r) => Number(r.level_lulus));
}

function getUnlockedLevel(passedLevels, totalLevels) {
  const maxPassed = passedLevels.length > 0 ? Math.max(...passedLevels) : 0;
  return Math.min(totalLevels, maxPassed + 1);
}

// GET /api/progress — Ambil progres level user & skor terbaik per level
router.get("/progress", requireAuth, async (req, res) => {
  try {
    const passedLevels = await getPassedLevels(req.user.id);
    const bestRes = await pool.query(
      `SELECT level, MAX(skor) AS best_score
       FROM sessions
       WHERE user_id = $1
       GROUP BY level`,
      [req.user.id]
    );

    const bestScores = {};
    for (const row of bestRes.rows) {
      bestScores[row.level] = Number(row.best_score);
    }

    const totalLevels = LEVEL_META.length;
    const unlockedLevel = getUnlockedLevel(passedLevels, totalLevels);

    return res.json({
      user: req.user,
      passedLevels,
      unlockedLevel,
      bestScores,
      levels: LEVEL_META.map((meta) => ({
        ...meta,
        passed: passedLevels.includes(meta.level),
        unlocked: meta.level <= unlockedLevel,
      })),
    });
  } catch (err) {
    console.error("[QUIZ/PROGRESS]", err);
    return res.status(500).json({ error: "Gagal memuat progres." });
  }
});

// GET /api/levels/:level/questions — Ambil soal level TANPA kunci_jawaban
router.get("/levels/:level/questions", requireAuth, async (req, res) => {
  const level = Number(req.params.level);
  if (!Number.isInteger(level) || level < 1 || level > LEVEL_META.length) {
    return res.status(400).json({ error: "Level tidak ditemukan." });
  }

  try {
    const passedLevels = await getPassedLevels(req.user.id);
    if (level > 1 && !passedLevels.includes(level - 1)) {
      return res.status(403).json({
        error: `Selesaikan Level ${level - 1} dulu ya.`,
      });
    }

    const qRes = await pool.query(
      `SELECT id, level, soal, pilihan
       FROM questions
       WHERE level = $1
       ORDER BY id ASC`,
      [level]
    );

    if (qRes.rows.length === 0) {
      return res.status(404).json({ error: "Soal untuk level ini belum tersedia." });
    }

    const attemptId = crypto.randomUUID();
    const initialState = {
      attemptId,
      userId: req.user.id,
      level,
      questionIds: qRes.rows.map((q) => Number(q.id)),
      solvedIds: [],
      wrongIndicesCurrent: [],
      lives: MAX_LIVES,
      score: 0,
      status: "playing",
      seq: 0,
    };

    if (activeAttempts.size >= 2000) {
      const oldestKey = activeAttempts.keys().next().value;
      if (oldestKey) activeAttempts.delete(oldestKey);
    }
    activeAttempts.set(attemptId, { seq: 0, userId: req.user.id, saved: false });

    const attemptToken = signAttemptToken(initialState);
    const meta = LEVEL_META.find((m) => m.level === level);

    return res.json({
      level,
      title: meta ? meta.title : `Level ${level}`,
      maxLives: MAX_LIVES,
      totalQuestions: qRes.rows.length,
      attemptToken,
      questions: qRes.rows.map((q) => ({
        id: Number(q.id),
        level: Number(q.level),
        soal: q.soal,
        pilihan: q.pilihan,
      })),
    });
  } catch (err) {
    console.error("[QUIZ/QUESTIONS]", err);
    return res.status(500).json({ error: "Gagal mengambil soal." });
  }
});

// POST /api/quiz/answer — Periksa jawaban dan hitung skor di server
router.post("/quiz/answer", requireAuth, async (req, res) => {
  const { attemptToken, questionId, selectedIndex } = req.body || {};
  const qId = Number(questionId);
  const chosen = Number(selectedIndex);

  if (!attemptToken || !Number.isInteger(qId) || !Number.isInteger(chosen)) {
    return res.status(400).json({ error: "Data jawaban tidak lengkap." });
  }

  let state;
  try {
    state = jwt.verify(attemptToken, JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Sesi kuis kadaluarsa. Ulangi level ya." });
  }

  if (state.purpose !== "quiz_attempt" || Number(state.userId) !== req.user.id) {
    return res.status(403).json({ error: "Sesi kuis tidak sah." });
  }

  const tracked = activeAttempts.get(state.attemptId);
  if (tracked && tracked.seq !== state.seq) {
    return res.status(409).json({ error: "Permintaan ganda terdeteksi. Coba lagi." });
  }

  if (state.status !== "playing") {
    return res.status(400).json({ error: "Sesi kuis ini sudah selesai." });
  }

  if (!state.questionIds.includes(qId)) {
    return res.status(400).json({ error: "Soal tidak sesuai level ini." });
  }

  if (state.solvedIds.includes(qId)) {
    return res.status(400).json({ error: "Soal ini sudah dijawab benar." });
  }

  // Pastikan soal dijawab berurutan sesuai daftar
  const expectedQuestionId = state.questionIds[state.solvedIds.length];
  if (qId !== expectedQuestionId) {
    return res.status(400).json({ error: "Jawab soal sesuai urutan ya." });
  }

  if (state.wrongIndicesCurrent.includes(chosen)) {
    return res.status(400).json({ error: "Pilihan ini sudah dicoba. Pilih yang lain!" });
  }

  try {
    const qRes = await pool.query(
      "SELECT pilihan, kunci_jawaban FROM questions WHERE id = $1 AND level = $2",
      [qId, state.level]
    );

    if (qRes.rows.length === 0) {
      return res.status(404).json({ error: "Soal tidak ditemukan." });
    }

    const { pilihan, kunci_jawaban } = qRes.rows[0];
    if (chosen < 0 || chosen >= pilihan.length) {
      return res.status(400).json({ error: "Pilihan tidak valid." });
    }

    const isCorrect = chosen === Number(kunci_jawaban);
    let nextScore = Number(state.score);
    let nextLives = Number(state.lives);
    let nextSolvedIds = [...state.solvedIds];
    let nextWrongCurrent = [...state.wrongIndicesCurrent];
    let nextStatus = "playing";
    let message = "";

    if (isCorrect) {
      // Jawab benar langsung = 20 poin; setelah pernah salah = 10 poin
      const pointsEarned = nextWrongCurrent.length === 0 ? 20 : 10;
      nextScore += pointsEarned;
      nextSolvedIds.push(qId);
      nextWrongCurrent = [];
      message = "Benar!";

      if (nextSolvedIds.length === state.questionIds.length) {
        // Bonus nyawa tersisa saat lulus level
        nextScore += nextLives * 10;
        nextStatus = "lulus";
      }
    } else {
      nextLives -= 1;
      nextWrongCurrent.push(chosen);
      if (nextLives <= 0) {
        nextLives = 0;
        nextStatus = "game_over";
        message = "Game over. Ulangi level ini untuk lanjut.";
      } else {
        message = "Belum tepat. Coba lagi!";
      }
    }

    const nextState = {
      attemptId: state.attemptId,
      userId: req.user.id,
      level: state.level,
      questionIds: state.questionIds,
      solvedIds: nextSolvedIds,
      wrongIndicesCurrent: nextWrongCurrent,
      lives: nextLives,
      score: nextScore,
      status: nextStatus,
      seq: state.seq + 1,
    };

    activeAttempts.set(state.attemptId, {
      seq: nextState.seq,
      userId: req.user.id,
      saved: false,
    });

    const nextToken = signAttemptToken(nextState);

    return res.json({
      correct: isCorrect,
      message,
      score: nextScore,
      lives: nextLives,
      solvedCount: nextSolvedIds.length,
      totalQuestions: state.questionIds.length,
      gameOver: nextStatus === "game_over",
      levelCompleted: nextStatus === "lulus",
      attemptToken: nextToken,
    });
  } catch (err) {
    console.error("[QUIZ/ANSWER]", err);
    return res.status(500).json({ error: "Gagal memeriksa jawaban." });
  }
});

// POST /api/sessions — Simpan hasil sesi (lulus / game_over) dan buka level berikutnya
router.post("/sessions", requireAuth, async (req, res) => {
  const { attemptToken } = req.body || {};
  if (!attemptToken) {
    return res.status(400).json({ error: "Token sesi tidak ada." });
  }

  let state;
  try {
    state = jwt.verify(attemptToken, JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Sesi kuis kadaluarsa." });
  }

  if (state.purpose !== "quiz_attempt" || Number(state.userId) !== req.user.id) {
    return res.status(403).json({ error: "Sesi tidak sah." });
  }

  if (state.status !== "lulus" && state.status !== "game_over") {
    return res.status(400).json({ error: "Selesaikan level dulu sebelum simpan." });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const sessionInsert = await client.query(
      `INSERT INTO sessions (user_id, attempt_id, level, skor, status)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (attempt_id) DO NOTHING
       RETURNING id, level, skor, status, waktu`,
      [req.user.id, state.attemptId, state.level, state.score, state.status]
    );

    if (state.status === "lulus") {
      await client.query(
        `INSERT INTO progress (user_id, level_lulus)
         VALUES ($1, $2)
         ON CONFLICT (user_id, level_lulus) DO NOTHING`,
        [req.user.id, state.level]
      );
    }

    const progRes = await client.query(
      "SELECT level_lulus FROM progress WHERE user_id = $1 ORDER BY level_lulus ASC",
      [req.user.id]
    );

    await client.query("COMMIT");

    activeAttempts.delete(state.attemptId);

    const passedLevels = progRes.rows.map((r) => Number(r.level_lulus));
    const unlockedLevel = getUnlockedLevel(passedLevels, LEVEL_META.length);

    return res.json({
      saved: sessionInsert.rows.length > 0,
      session: sessionInsert.rows[0] || {
        level: state.level,
        skor: state.score,
        status: state.status,
      },
      passedLevels,
      unlockedLevel,
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("[QUIZ/SESSIONS]", err);
    return res.status(500).json({ error: "Gagal menyimpan sesi." });
  } finally {
    client.release();
  }
});

module.exports = router;
