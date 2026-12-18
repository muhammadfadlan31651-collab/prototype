const { Pool } = require("pg");

const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);

if (!process.env.DATABASE_URL && isProd) {
  console.error("[DB] DATABASE_URL kosong di produksi! Atur environment variable DATABASE_URL.");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 3,
  idleTimeoutMillis: 5000,
  connectionTimeoutMillis: 10000,
});

pool.on("error", (err) => {
  console.error("[DB] Error pool:", err.message);
});

module.exports = pool;
