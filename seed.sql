-- Soal contoh: 3 level, masing-masing 5 soal.
-- kunci_jawaban adalah indeks array pilihan (mulai dari 0: A=0, B=1, C=2, D=3).
-- Cukup ubah teks soal, pilihan, dan kunci_jawaban di sini untuk mengganti isi kuis.

BEGIN;

TRUNCATE TABLE questions RESTART IDENTITY;

-- ================= LEVEL 1: Kenali Data Pribadi =================
INSERT INTO questions (level, soal, pilihan, kunci_jawaban) VALUES
(
  1,
  'Foto paket mau diposting ke story. Bagian mana yang wajib ditutup dulu?',
  '["Warna kardus", "Nama, alamat, dan nomor HP", "Stiker fragile", "Jam paket datang"]',
  1
),
(
  1,
  'Mana data yang paling bahaya kalau tersebar ke orang asing?',
  '["Warna kesukaan", "Nomor NIK di KTP", "Makanan favorit", "Judul lagu favorit"]',
  1
),
(
  1,
  'Teman minta foto KTP-mu lewat chat buat syarat hadiah. Apa sikapmu?',
  '["Langsung kirim", "Tolak dan jangan kirim", "Kirim yang agak buram", "Minta izin ke tetangga"]',
  1
),
(
  1,
  'Mau pamer tiket konser di media sosial. Bagian apa yang harus disensor?',
  '["Kode QR dan kode booking", "Nama penyanyinya", "Tanggal konser", "Warna panggung"]',
  0
),
(
  1,
  'Saat foto bareng teman, apa yang perlu dilakukan sebelum unggah ke publik?',
  '["Langsung tag semua orang", "Minta izin ke teman dulu", "Tambahkan nomor HP teman", "Bagikan lokasi rumah teman"]',
  1
);

-- ================= LEVEL 2: Waspada Penipuan Online =================
INSERT INTO questions (level, soal, pilihan, kunci_jawaban) VALUES
(
  2,
  'Ada SMS bilang kamu menang undian dan minta klik link aneh. Langkah terbaik?',
  '["Klik link sekarang juga", "Hapus dan abaikan pesannya", "Balas pakai nama lengkap", "Sebarkan ke grup keluarga"]',
  1
),
(
  2,
  'Seseorang mengaku CS bank lalu minta kode OTP yang masuk ke HP-mu. Harus bagaimana?',
  '["Kasih kode OTP-nya", "Tolak, OTP itu rahasia pribadi", "Baca pelan-pelan ke penelepon", "Kirim screenshot SMS OTP"]',
  1
),
(
  2,
  'Kurir kirim file APK bernama "Foto_Paket.apk" lewat WhatsApp. Apa itu?',
  '["Foto asli paketmu", "Modus penipuan pencuri data", "Aplikasi resmi kantor pos", "Kupon diskon ongkir"]',
  1
),
(
  2,
  'Alamat website login mirip bank, tapi tulisannya "bannk-resmi.xyz". Tanda apa itu?',
  '["Promo terbaru bank", "Situs palsu atau phishing", "Website sedang hemat kuota", "Layanan khusus malam hari"]',
  1
),
(
  2,
  'Ada telepon panik mengaku keluargamu butuh transfer cepat. Apa yang harus dilakukan?',
  '["Langsung transfer uang", "Hubungi nomor asli keluargamu dulu", "Minta nomor PIN penelpon", "Kirim foto kartu ATM"]',
  1
);

-- ================= LEVEL 3: Jagoan Keamanan Digital =================
INSERT INTO questions (level, soal, pilihan, kunci_jawaban) VALUES
(
  3,
  'Mana contoh PIN atau kata sandi yang paling kuat?',
  '["123456", "tanggal0101", "KopiPagi!89#", "password123"]',
  2
),
(
  3,
  'Kenapa tidak boleh pakai password yang sama untuk semua akun?',
  '["Biar HP tidak cepat panas", "Kalau satu bocor, akun lain ikut terancam", "Karena memori HP penuh", "Supaya kuota internet awet"]',
  1
),
(
  3,
  'Apa fungsi verifikasi dua langkah (2FA) pada akun?',
  '["Mempercepat sinyal Wi-Fi", "Menambah gembok pengaman setelah password", "Mengubah warna tema aplikasi", "Menghapus riwayat chat otomatis"]',
  1
),
(
  3,
  'Saat pakai Wi-Fi gratis di kafe, aktivitas apa yang sebaiknya dihindari?',
  '["Baca berita harian", "Login mobile banking atau transaksi", "Lihat ramalan cuaca", "Cari rute jalan di peta"]',
  1
),
(
  3,
  'Setelah selesai pakai komputer umum di warnet atau kampus, apa yang wajib dilakukan?',
  '["Biarkan akun tetap login", "Logout akun dan hapus riwayat browser", "Matikan layar monitor saja", "Simpan password di browser"]',
  1
);

COMMIT;
