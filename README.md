# Awas Data! + Kuis Pintar (Express & PostgreSQL)

Game edukasi **Awas Data!** dengan login username saja, peta level, kuis server, pengatur volume, tombol landscape/portrait, dan leaderboard PostgreSQL.

## Struktur Folder

```text
/
├── frontend/
│   ├── index.html          # Halaman utama game & modal
│   ├── css/
│   │   └── style.css       # Gabungan gaya game, layout landscape, & modal
│   ├── js/
│   │   ├── assets.js       # Aset SVG karakter & maskot
│   │   ├── data.js         # Konten level dokumen & soal kuis kilat
│   │   ├── api.js          # Helper pemanggilan API & token JWT (/api/...)
│   │   ├── audio.js        # Musik latar & efek suara WebAudio
│   │   ├── game.js         # Logika game cerita Awas Data!
│   │   └── addon.js        # Login username, peta level, kuis server, & leaderboard
│   └── assets/
│       ├── music.mp3
│       ├── kurir-cartoon.svg
│       ├── mascot-gembok.svg
│       └── rani-cartoon.svg
├── backend/
│   ├── index.js            # Entry point Express (lokal & serverless Vercel)
│   ├── db/
│   │   └── pool.js         # Connection pool PostgreSQL (Supabase Transaction pooler)
│   ├── middleware/
│   │   ├── auth.js         # Pembuatan & verifikasi token JWT
│   │   ├── errorHandler.js # Penanganan error terpusat & asyncHandler
│   │   └── validate.js     # Validasi input request
│   └── routes/
│       ├── auth.js         # POST /api/auth/register & /api/auth/login
│       ├── quiz.js         # GET /api/progress, /api/levels/:level/questions, POST /api/quiz/answer, /api/sessions
│       └── leaderboard.js  # GET /api/leaderboard (top 10, filter level)
├── database/
│   ├── schema.sql          # Skema tabel PostgreSQL
│   └── seed.sql            # 15 soal awal (3 level x 5 soal)
├── package.json
├── vercel.json
├── .env.example
└── README.md
```

## Menjalankan Secara Lokal

1. **Siapkan database PostgreSQL / Supabase**
   Jalankan [database/schema.sql](database/schema.sql) lalu [database/seed.sql](database/seed.sql) di database tujuan.
2. **Atur file `.env`**
   Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL` dan `JWT_SECRET`.
3. **Install dependency dan jalankan server**
   ```bash
   npm install
   npm start
   ```
4. Buka `http://localhost:3000` di browser.

## Variabel Environment di Vercel

Atur environment variables berikut di **Project Settings → Environment Variables** Vercel:

- `DATABASE_URL` — Connection string **Transaction pooler** Supabase (port `6543`).
- `JWT_SECRET` — String acak yang panjang dan rahasia untuk tanda tangan JWT.

> Jangan pernah mengunggah `.env` ke repository.

## Cara Deploy Ulang ke Vercel

1. Pastikan perubahan sudah di-commit dan push ke branch repository yang terhubung dengan Vercel, atau jalankan Vercel CLI dari folder utama:
   ```bash
   npx vercel --prod
   ```
2. `vercel.json` otomatis mem-build `backend/index.js` dengan `@vercel/node`, menyertakan folder `frontend/**`, dan mengarahkan semua route ke backend.
