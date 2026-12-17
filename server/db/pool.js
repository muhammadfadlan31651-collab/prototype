// Koneksi PostgreSQL (Supabase). Ganti file ini hanya kalau koneksi masih gagal.
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on("error", (err) => console.error("[DB] Error pool:", err.message));

module.exports = pool;
