-- Skema database PostgreSQL untuk Game Kuis Edukasi (login username saja)

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(32) UNIQUE NOT NULL,
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS login_history (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  waktu_login TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS progress (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  level_lulus INTEGER NOT NULL CHECK (level_lulus >= 1),
  lulus_pada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, level_lulus)
);

CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  attempt_id VARCHAR(64) UNIQUE NOT NULL,
  level INTEGER NOT NULL CHECK (level >= 1),
  skor INTEGER NOT NULL DEFAULT 0 CHECK (skor >= 0),
  status VARCHAR(20) NOT NULL CHECK (status IN ('lulus', 'game_over')),
  waktu TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS questions (
  id SERIAL PRIMARY KEY,
  level INTEGER NOT NULL CHECK (level >= 1),
  soal TEXT NOT NULL,
  pilihan JSONB NOT NULL,
  kunci_jawaban INTEGER NOT NULL CHECK (kunci_jawaban >= 0)
);

-- Index untuk performa query user_id dan leaderboard skor
CREATE INDEX IF NOT EXISTS idx_login_history_user_id ON login_history (user_id);
CREATE INDEX IF NOT EXISTS idx_progress_user_id ON progress (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_skor ON sessions (skor DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_level_skor ON sessions (level, skor DESC);
CREATE INDEX IF NOT EXISTS idx_questions_level ON questions (level);
