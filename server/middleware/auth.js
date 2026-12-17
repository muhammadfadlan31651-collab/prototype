const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_ganti_di_env";

if (!process.env.JWT_SECRET) {
  console.warn("[AUTH] Peringatan: JWT_SECRET belum diatur di .env, memakai kunci bawaan dev.");
}

function signUserToken(user) {
  return jwt.sign(
    { sub: user.id, username: user.username, purpose: "auth" },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ error: "Silakan masuk dulu." });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.purpose !== "auth" || !payload.sub) {
      return res.status(401).json({ error: "Sesi tidak valid. Silakan masuk ulang." });
    }
    req.user = { id: Number(payload.sub), username: payload.username };
    return next();
  } catch {
    return res.status(401).json({ error: "Sesi habis. Silakan masuk lagi." });
  }
}

function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;
  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (payload.purpose === "auth" && payload.sub) {
        req.user = { id: Number(payload.sub), username: payload.username };
      }
    } catch {
      // Token tidak valid diabaikan untuk rute publik
    }
  }
  return next();
}

module.exports = {
  JWT_SECRET,
  signUserToken,
  requireAuth,
  optionalAuth,
};
