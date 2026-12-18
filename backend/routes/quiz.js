const crypto = require("crypto");
const express = require("express");
const pool = require("../db/pool");
const { getJwtSecret, signToken, verifyToken, requireAuth } = require("../middleware/auth");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const { parseLevel, parseAnswerBody } = require("../middleware/validate");

const router = express.Router();

const MAX_LIVES = 3;
const LEVEL_META = [
  { level: 1, title: "Kenali Data Pribadi", subtitle: "Dasar menjaga info sensitif" },
  { level: 2, title: "Waspada Penipuan", subtitle: "Kenali phishing & pesan palsu" },
  { level: 3, title: "Jagoan Keamanan", subtitle: "Password kuat & Wi-Fi aman" },
];

const activeAttempts = new Map();

function signAttemptToken(state) {
  return signToken({ ...state, purpose: "quiz_attempt" }, "2h");
}

function verifyAttemptToken(token, userId, expiredMsg = "Sesi kuis kadaluarsa.") {
  if (!token) throw new AppError(400, "Token sesi tidak ada.");
  const state = verifyToken(token, expiredMsg);
  if (state.purpose !== "quiz_attempt" || Number(state.userId) !== userId) {
    throw new AppError(403, "Sesi kuis tidak sah.");
  }
  return state;
}

// Acak urutan pilihan secara deterministik per attempt+soal tanpa mengirim kunci ke browser
function getOptionOrder(attemptId, questionId, count) {
  const order = Array.from({ length: count }, (_, i) => i);
  const digest = crypto
    .createHmac("sha256", getJwtSecret())
    .update(`${attemptId}:${questionId}`)
    .digest();

  for (let i = order.length - 1; i > 0; i--) {
    const j = digest[i % digest.length] % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

async function getPassedLevels(client, userId) {
  const res = await client.query(
    "SELECT level_lulus FROM progress WHERE user_id = $1 ORDER BY level_lulus ASC",
    [userId]
  );
  return res.rows.map((r) => Number(r.level_lulus));
}

function getUnlockedLevel(passedLevels) {
  const maxPassed = passedLevels.length > 0 ? Math.max(...passedLevels) : 0;
  return Math.min(LEVEL_META.length, maxPassed + 1);
}

router.get(
  "/progress",
  requireAuth,
  asyncHandler(async (req, res) => {
    const passedLevels = await getPassedLevels(pool, req.user.id);
    const bestRes = await pool.query(
      "SELECT level, MAX(skor) AS best_score FROM sessions WHERE user_id = $1 GROUP BY level",
      [req.user.id]
    );

    const bestScores = {};
    for (const row of bestRes.rows) {
      bestScores[row.level] = Number(row.best_score);
    }

    const unlockedLevel = getUnlockedLevel(passedLevels);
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
  })
);

router.get(
  "/levels/:level/questions",
  requireAuth,
  asyncHandler(async (req, res) => {
    const level = parseLevel(req.params.level, LEVEL_META.length);
    const passedLevels = await getPassedLevels(pool, req.user.id);
    if (level > 1 && !passedLevels.includes(level - 1)) {
      throw new AppError(403, `Selesaikan Level ${level - 1} dulu ya.`);
    }

    const qRes = await pool.query(
      "SELECT id, level, soal, pilihan FROM questions WHERE level = $1 ORDER BY id ASC",
      [level]
    );
    if (qRes.rows.length === 0) {
      throw new AppError(404, "Soal untuk level ini belum tersedia.");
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
    activeAttempts.set(attemptId, { seq: 0 });

    const meta = LEVEL_META.find((m) => m.level === level);
    const questions = qRes.rows.map((q) => {
      const id = Number(q.id);
      const order = getOptionOrder(attemptId, id, q.pilihan.length);
      return {
        id,
        level: Number(q.level),
        soal: q.soal,
        pilihan: order.map((idx) => q.pilihan[idx]),
      };
    });

    return res.json({
      level,
      title: meta ? meta.title : `Level ${level}`,
      maxLives: MAX_LIVES,
      totalQuestions: questions.length,
      attemptToken: signAttemptToken(initialState),
      questions,
    });
  })
);

router.post(
  "/quiz/answer",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { attemptToken, questionId, selectedIndex } = parseAnswerBody(req.body);
    const state = verifyAttemptToken(
      attemptToken,
      req.user.id,
      "Sesi kuis kadaluarsa. Ulangi level ya."
    );

    const tracked = activeAttempts.get(state.attemptId);
    if (tracked && tracked.seq !== state.seq) {
      throw new AppError(409, "Permintaan ganda terdeteksi. Coba lagi.");
    }
    if (state.status !== "playing") {
      throw new AppError(400, "Sesi kuis ini sudah selesai.");
    }
    if (!state.questionIds.includes(questionId)) {
      throw new AppError(400, "Soal tidak sesuai level ini.");
    }
    if (state.solvedIds.includes(questionId)) {
      throw new AppError(400, "Soal ini sudah dijawab benar.");
    }
    if (questionId !== state.questionIds[state.solvedIds.length]) {
      throw new AppError(400, "Jawab soal sesuai urutan ya.");
    }
    if (state.wrongIndicesCurrent.includes(selectedIndex)) {
      throw new AppError(400, "Pilihan ini sudah dicoba. Pilih yang lain!");
    }

    const qRes = await pool.query(
      "SELECT pilihan, kunci_jawaban FROM questions WHERE id = $1 AND level = $2",
      [questionId, state.level]
    );
    if (qRes.rows.length === 0) {
      throw new AppError(404, "Soal tidak ditemukan.");
    }

    const { pilihan, kunci_jawaban } = qRes.rows[0];
    if (selectedIndex < 0 || selectedIndex >= pilihan.length) {
      throw new AppError(400, "Pilihan tidak valid.");
    }

    const order = getOptionOrder(state.attemptId, questionId, pilihan.length);
    const isCorrect = order[selectedIndex] === Number(kunci_jawaban);

    let nextScore = Number(state.score);
    let nextLives = Number(state.lives);
    const nextSolvedIds = [...state.solvedIds];
    let nextWrongCurrent = [...state.wrongIndicesCurrent];
    let nextStatus = "playing";
    let message = "";

    if (isCorrect) {
      nextScore += nextWrongCurrent.length === 0 ? 20 : 10;
      nextSolvedIds.push(questionId);
      nextWrongCurrent = [];
      message = "Benar!";
      if (nextSolvedIds.length === state.questionIds.length) {
        nextScore += nextLives * 10;
        nextStatus = "lulus";
      }
    } else {
      nextLives = Math.max(0, nextLives - 1);
      nextWrongCurrent.push(selectedIndex);
      if (nextLives === 0) {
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

    activeAttempts.set(state.attemptId, { seq: nextState.seq });

    return res.json({
      correct: isCorrect,
      message,
      score: nextScore,
      lives: nextLives,
      solvedCount: nextSolvedIds.length,
      totalQuestions: state.questionIds.length,
      gameOver: nextStatus === "game_over",
      levelCompleted: nextStatus === "lulus",
      attemptToken: signAttemptToken(nextState),
    });
  })
);

router.post(
  "/sessions",
  requireAuth,
  asyncHandler(async (req, res) => {
    const state = verifyAttemptToken(req.body?.attemptToken, req.user.id);
    if (state.status !== "lulus" && state.status !== "game_over") {
      throw new AppError(400, "Selesaikan level dulu sebelum simpan.");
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

      const passedLevels = await getPassedLevels(client, req.user.id);
      await client.query("COMMIT");

      activeAttempts.delete(state.attemptId);

      return res.json({
        saved: sessionInsert.rows.length > 0,
        session: sessionInsert.rows[0] || {
          level: state.level,
          skor: state.score,
          status: state.status,
        },
        passedLevels,
        unlockedLevel: getUnlockedLevel(passedLevels),
      });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  })
);

module.exports = router;
