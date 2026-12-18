class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err && err.code === "23505") {
    return res.status(409).json({ error: "Nama itu sudah dipakai. Coba nama lain ya." });
  }
  console.error("[SERVER]", err);
  return res.status(500).json({ error: "Server lagi sibuk. Coba sebentar lagi ya." });
}

module.exports = {
  AppError,
  asyncHandler,
  errorHandler,
};
