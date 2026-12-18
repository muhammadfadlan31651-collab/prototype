const jwt = require("jsonwebtoken");
const { AppError } = require("./errorHandler");

const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);

if (!process.env.JWT_SECRET && isProd) {
  console.error("[AUTH] JWT_SECRET kosong di produksi! Atur environment variable JWT_SECRET.");
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    console.error("[AUTH] JWT_SECRET belum diatur di environment.");
    throw new AppError(500, "Konfigurasi autentikasi server belum lengkap.");
  }
  return secret;
}

function signToken(payload, expiresIn) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

function verifyToken(token, expiredMessage) {
  const secret = getJwtSecret();
  try {
    return jwt.verify(token, secret);
  } catch {
    throw new AppError(401, expiredMessage);
  }
}

function signUserToken(user) {
  return signToken({ sub: user.id, username: user.username, purpose: "auth" }, "7d");
}

function extractBearerToken(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : null;
}

function requireAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return next(new AppError(401, "Silakan masuk dulu."));
  }
  try {
    const payload = verifyToken(token, "Sesi habis. Silakan masuk lagi.");
    if (payload.purpose !== "auth" || !payload.sub) {
      return next(new AppError(401, "Sesi tidak valid. Silakan masuk ulang."));
    }
    req.user = { id: Number(payload.sub), username: payload.username };
    return next();
  } catch (err) {
    return next(err);
  }
}

function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (payload.purpose === "auth" && payload.sub) {
      req.user = { id: Number(payload.sub), username: payload.username };
    }
  } catch {
    // Abaikan token tidak valid pada rute publik
  }
  return next();
}

module.exports = {
  getJwtSecret,
  signToken,
  verifyToken,
  signUserToken,
  requireAuth,
  optionalAuth,
};
