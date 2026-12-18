const { AppError } = require("./errorHandler");

function validateUsername(raw, emptyMessage) {
  const clean = String(raw || "").trim();
  if (!clean && emptyMessage) {
    throw new AppError(400, emptyMessage);
  }
  if (clean.length < 3 || clean.length > 32) {
    throw new AppError(400, emptyMessage || "Nama panggilan harus 3–32 huruf atau angka.");
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(clean)) {
    throw new AppError(400, emptyMessage || "Nama hanya boleh huruf, angka, titik, garis bawah, atau strip.");
  }
  return clean;
}

function parseLevel(raw, maxLevel) {
  const level = Number(raw);
  if (!Number.isInteger(level) || level < 1 || level > maxLevel) {
    throw new AppError(400, "Level tidak ditemukan.");
  }
  return level;
}

function parseLeaderboardLevel(raw) {
  if (!raw || raw === "all") return null;
  const level = Number(raw);
  if (!Number.isInteger(level) || level < 1) {
    throw new AppError(400, "Filter level tidak valid.");
  }
  return level;
}

function parseAnswerBody(body) {
  const { attemptToken, questionId, selectedIndex } = body || {};
  const qId = Number(questionId);
  const chosen = Number(selectedIndex);
  if (!attemptToken || !Number.isInteger(qId) || !Number.isInteger(chosen)) {
    throw new AppError(400, "Data jawaban tidak lengkap.");
  }
  return { attemptToken, questionId: qId, selectedIndex: chosen };
}

module.exports = {
  validateUsername,
  parseLevel,
  parseLeaderboardLevel,
  parseAnswerBody,
};
