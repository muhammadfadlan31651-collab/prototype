# Awas Data! + Kuis Pintar (Express & PostgreSQL)

Game edukasi **Awas Data!** dengan tambahan login username saja, peta level, kuis server, pengatur volume, tombol landscape/portrait di atas, dan leaderboard PostgreSQL, tanpa sistem koin maupun toko gaya.

## Cara Menjalankan

1. **Buat database PostgreSQL**
   ```sql
   CREATE DATABASE kuis_edukasi;
   ```
2. **Jalankan `schema.sql` dan `seed.sql`**
   ```bash
   psql -U postgres -d kuis_edukasi -f schema.sql
   psql -U postgres -d kuis_edukasi -f seed.sql
   ```
3. **Atur file `.env`**
   Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL` dan `JWT_SECRET`.
4. **Install dependency dan jalankan server**
   ```bash
   npm install
   npm start
   ```
5. Buka `http://localhost:3000` di browser.

## Penjelasan File

- **Frontend:**
  - `index.html`, `style.css`, `assets.js`, `data.js`, `game.js`, `audio.js`, `music.mp3`, `assets/` — Game utama Awas Data! (tanpa koin & toko gaya, tombol landscape/portrait di atas, pengatur volume).
  - `addon.css`, `addon.js` — Layar Masuk/Daftar (username saja), Peta Level, Kuis Server, dan Leaderboard Top 10.
- **Backend & Database:**
  - `schema.sql` — Tabel `users` (username unik), `login_history`, `progress`, `sessions`, `questions`, foreign key, dan index (`user_id`, `skor`).
  - `seed.sql` — 15 soal contoh (5 soal × 3 level) yang mudah diganti.
  - `.env.example` — Contoh `PORT`, `DATABASE_URL`, dan `JWT_SECRET`.
  - `server/index.js` — Server Express yang menyajikan game dan API.
  - `server/db/pool.js` — Connection pool PostgreSQL (`pg`).
  - `server/middleware/auth.js` — Verifikasi token JWT.
  - `server/routes/auth.js` — Endpoint daftar dan masuk pakai username saja.
  - `server/routes/quiz.js` — Endpoint progres, soal tanpa kunci, pemeriksaan jawaban & skor di server, serta simpan sesi.
  - `server/routes/leaderboard.js` — Endpoint top 10 skor tertinggi dengan filter per level.
