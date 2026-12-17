// ==================== DATA GAME: semua isi/konten ada di sini ====================
// File ini hanya berisi DATA (teks, level, kuis, barang toko) dan "cetakan" dokumen.
// Logika permainan ada di game.js. Mau ganti teks atau tambah level? Cukup ubah file ini.

// ---------- 1. Barang di Toko Gaya ----------
// tipe: char = karakter, shirt = baju, hair = rambut, acc = aksesori
// harga: jumlah koin. nilai: warna (baju/rambut) atau emoji (aksesori).
const SHOP = [
  { id: "c0", tipe: "char", label: "Rani Ceria", file: "assets/rani-cartoon.svg", harga: 0, nama: "Rani Aulia", jk: "PEREMPUAN", ttd: "Rani A.", ikon: "👩‍🎓" },
  { id: "c1", tipe: "char", label: "Dina Lincah", file: "assets/rani-pendek.svg", harga: 60, nama: "Dina Lestari", jk: "PEREMPUAN", ttd: "Dina L.", ikon: "👩‍🎓" },
  { id: "c2", tipe: "char", label: "Sari Anggun", file: "assets/rani-panjang.svg", harga: 60, nama: "Sari Wulandari", jk: "PEREMPUAN", ttd: "Sari W.", ikon: "👩‍🎓" },
  { id: "c3", tipe: "char", label: "Bagas Tangguh", file: "assets/cowok.svg", harga: 60, nama: "Bagas Pratama", jk: "LAKI-LAKI", ttd: "Bagas P.", ikon: "👨‍🎓" },
  { id: "s0", tipe: "shirt", label: "Kuning", nilai: "#FFC93C", harga: 0 },
  { id: "s1", tipe: "shirt", label: "Merah", nilai: "#FF6B6B", harga: 30 },
  { id: "s2", tipe: "shirt", label: "Ungu", nilai: "#A78BFA", harga: 30 },
  { id: "s3", tipe: "shirt", label: "Tosca", nilai: "#2EC4B6", harga: 40 },
  { id: "h0", tipe: "hair", label: "Ungu tua", nilai: "#3D314A", harga: 0 },
  { id: "h1", tipe: "hair", label: "Cokelat", nilai: "#7B4B2A", harga: 20 },
  { id: "h2", tipe: "hair", label: "Pirang", nilai: "#E9B949", harga: 40 },
  { id: "h3", tipe: "hair", label: "Pink", nilai: "#F472B6", harga: 60 },
  { id: "a0", tipe: "acc", label: "Polos", nilai: "", harga: 0 },
  { id: "a1", tipe: "acc", label: "Topi", nilai: "🧢", posisiY: "6%", harga: 50 },
  { id: "a2", tipe: "acc", label: "Kacamata", nilai: "🕶️", posisiY: "26%", harga: 50 },
  { id: "a3", tipe: "acc", label: "Mahkota", nilai: "👑", posisiY: "5%", harga: 100 },
];
// Nama kelompok barang yang tampil di toko
const GROUP = { char: "Karakter", shirt: "Baju", hair: "Rambut", acc: "Aksesori" };

// ---------- 2. Cetakan dokumen yang bisa disensor ----------
// Z() membuat satu "bagian dokumen" yang bisa diketuk pemain untuk disensor.
//   peran : w = WAJIB disensor, s = SEBAIKNYA disensor, a = aman (tak perlu), n = dibutuhkan penerima
//   jenis : jenis data (nama / alamat / telp / nik), dipakai Level Bos untuk cek apa yang bocor
//   alasan: penjelasan kenapa data itu berbahaya kalau bocor
const Z = (id, peran, jenis, alasan, isi) =>
  `<span class="z" data-id="${id}" data-r="${peran}" data-k="${jenis}" data-l="${alasan}">${isi}</span>`;
const BC = '<i class="bar"></i>';

const RESI = () => `<div class="paper">
  <div class="row" style="align-items:center"><div class="logo">📦 PaketKilat</div><div style="text-align:right;font-size:9px">EXPRESS</div></div>
  ${Z("bar", "w", "", "Nomor resi dipakai untuk melacak dan mengalihkan paketmu.", BC + "<small>001563523937</small>")}
  <div class="cod">${Z("cod", "s", "", "Nominal COD dipakai penipu agar modus 'paket COD' terasa meyakinkan.", "COD : Rp 241.300")}</div>
  <div class="box">Jenis layanan: ${Z("svc", "a", "", "", "<b>REGULER</b>")} &nbsp; ${Z("wt", "a", "", "", "Berat 300 gr · Qty 1 · Asuransi Rp 0")}</div>
  <div class="box"><span class="lbl">Isi paket</span>${Z("isi", "s", "", "Isi paket membuka kebiasaan belanja dan barang berharga milikmu.", "Pajangan Rumah Kita")}</div>
  <div class="row">
    <div class="box"><span class="lbl">Penerima</span>${Z("nm", "w", "nama", "Namamu dipakai penipu supaya telepon palsunya terdengar meyakinkan.", "<b>"+P().nama+"</b>")}<br>${Z("al", "w", "alamat", "Alamatmu dipakai untuk kurir palsu dan paket COD fiktif.", "Jl. Mawar No. 12, Kec. Medan Baru, Sumatera Utara")}<br>${Z("tp", "w", "telp", "Nomormu dibanjiri telepon dan SMS penipuan.", "0812-3456-7890")}</div>
    <div class="box"><span class="lbl">Pengirim</span>${Z("sn", "s", "", "Data pengirim adalah data orang lain. Minta izin sebelum membagikannya.", "Toko Hias Kita")}<br>${Z("sa", "s", "", "Alamat toko ikut tersebar tanpa izin.", "Jl. Pasar Baru No. 5, Bandung")}<br>${Z("st", "s", "", "Nomor pengirim bisa disalahgunakan.", "0857-1122-3344")}</div>
  </div>
  <div class="box"><span class="lbl">Catatan</span>${Z("ct", "a", "", "", "Jangan dibanting, paket mudah patah")}</div>
</div>`;

const TIKET = () => `<div class="paper">
  <div class="cap">📷 FOTO BARENG DI KONSER</div>
  <div class="faces"><span>🙂<small>Kamu</small></span><span>😄<small>Sari</small></span>${Z("fc", "s", "", "Wajah temanmu terpajang tanpa izin dan bisa dipakai untuk akun palsu.", "😎<small>Dimas</small>")}</div>
  <div class="cap">🎫 TIKET KONSER</div>
  <div class="ticket">
    <b>${Z("jd", "a", "", "", "🎵 KONSER AKSARA")}</b> · ${Z("tg", "a", "", "", "12 Des 2026, Medan")}<br>
    ${Z("tqr", "w", "", "Barcode/QR tiket disalin orang lain, lalu tiketmu hangus atau dipakai duluan.", BC)}
    ${Z("bk", "w", "", "Kode booking dipakai untuk mengubah atau membatalkan tiketmu.", "KODE: AKS7X92Q")}<br>
    ${Z("tn", "s", "nama", "Nama pemegang tiket ikut tersebar.", "a.n. " + P().nama.toUpperCase())}
  </div>
  <div class="cap">💬 SCREENSHOT CHAT</div>
  <div class="chat">
    <div class="chat-h">${Z("av", "s", "", "Foto profil dan nama kontak adalah data orang lain. Minta izin sebelum membagikannya.", '<span class="avatar">👩</span> <b>Dina Kampus</b>')}<small>online</small></div>
    <div class="msg">Transfer ke rekening ini ya 👇</div>
    <div class="msg">${Z("rk", "w", "", "Nomor rekening disalahgunakan untuk penipuan dan phishing.", "BCA 8830 1245 67 a.n. " + P().nama)}</div>
    <div class="msg r">${Z("ok", "a", "", "", "Oke, udah ya 👍")}</div>
  </div></div>`;

const stars = "★ ".repeat(40);
const SIGN = () => `<svg class="sig" viewBox="0 0 84 36" width="78" height="34"><text x="3" y="22" font-family="'Brush Script MT','Segoe Script','Lucida Handwriting',cursive" font-size="21" font-style="italic" fill="#1f3a8a">${P().ttd.split(" ")[0]}</text><path d="M30 8C40 0 52 4 46 14S60 6 78 5" fill="none" stroke="#1f3a8a" stroke-width="1.8" stroke-linecap="round"/><path d="M2 30C18 24 32 34 48 27S70 22 82 26" fill="none" stroke="#1f3a8a" stroke-width="2" stroke-linecap="round"/></svg>`;
const KTP = () => `<div class="ktp"><div class="stars t">${stars}</div><div class="stars b">${stars}</div>
  <h4>PROVINSI SUMATERA UTARA<br>KOTA MEDAN</h4>
  <div class="nik">NIK : ${Z("n1", "w", "nik", "NIK-mu dipakai mengajukan pinjol Rp5.000.000 atas namamu!", "1271")} ${Z("n2", "w", "nik", "NIK-mu dipakai mengajukan pinjol Rp5.000.000 atas namamu!", "0145")} ${Z("n3", "w", "nik", "NIK-mu dipakai mengajukan pinjol Rp5.000.000 atas namamu!", "0905")} ${Z("n4", "a", "", "", "0003")}</div>
  <div class="ktp-body">
    <div class="ktp-f">
      Nama : ${Z("kn", "n", "nama", "Panitia perlu nama untuk mencocokkan dengan data pendaftaran lomba.", P().nama.toUpperCase())}<br>
      TTL : ${Z("tl", "s", "", "Tanggal lahir sering dipakai sebagai pertanyaan keamanan akun.", "MEDAN, 05-09-2005")}<br>
      ${Z("jk", "a", "", "", P().jk+" · Gol. Darah O")}<br>
      Alamat : ${Z("ka", "w", "alamat", "Alamat rumahmu dipakai untuk penipuan dan pengiriman fiktif.", "JL. MAWAR NO. 12, RT 03/RW 05, MEDAN BARU")}<br>
      ${Z("ag", "a", "", "", "Islam · Belum Kawin · Mahasiswa · WNI")}<br>
      Berlaku : ${Z("bl", "a", "", "", "SEUMUR HIDUP")}
    </div>
    <div>
      <div class="ktp-photo">${Z("ft", "s", "", "Foto wajah dipakai membuat akun palsu atau menembus verifikasi wajah.", P().ikon)}</div>
      <div class="signbox"><span class="lbl">✍️ Tanda tangan</span><div class="sign">${Z("ttd", "w", "", "Tanda tangan bisa dipalsukan di dokumen lain.", SIGN())}</div></div>
    </div>
  </div></div>`;

// Level 4: Kartu Keluarga
const KK = () => `<div class="paper"><div style="text-align:center"><b>KARTU KELUARGA</b><br>${Z("kno", "w", "", "Nomor KK dipakai untuk mengurus dan membuka data seluruh anggota keluarga.", "No. 1271 0987 6543 0001")}</div>
  <div class="box">Kepala Keluarga: ${Z("k1", "n", "nama", "Sekolah perlu mengetahui kepala keluarga atau wali.", "BAMBANG PRATAMA")}<br>Alamat: ${Z("k2", "n", "alamat", "Alamat dibutuhkan sekolah untuk verifikasi domisili (zonasi).", "JL. MAWAR NO. 12, MEDAN BARU")}</div>
  <div class="box"><span class="lbl">Anggota keluarga</span>
    Ayah: ${Z("k3", "n", "", "Nama orang tua dicatat di data siswa.", "Bambang P.")} · NIK ${Z("k4", "w", "nik", "NIK orang tuamu dipakai mengajukan pinjol.", "1271 0211 7501 0004")}<br>
    Ibu: ${Z("k5", "n", "", "Nama orang tua dicatat di data siswa.", "Sri Wahyuni")} · NIK ${Z("k6", "w", "nik", "NIK orang tuamu dipakai mengajukan pinjol.", "1271 0545 8003 0002")}<br>
    Anak: ${Z("k7", "n", "nama", "Nama anak harus sesuai data pendaftaran.", P().nama)} · NIK ${Z("k8", "w", "nik", "NIK anak dipakai untuk akun dan pinjol palsu.", "1271 0145 0905 0003")}<br>
    Lahir: ${Z("k9", "n", "", "Sekolah memakai tanggal lahir untuk seleksi usia.", "05-09-2005")}</div>
  <div class="box">Diterbitkan: ${Z("k10", "a", "", "", "03-01-2020 · Disdukcapil Kota Medan")}</div></div>`;

// Level 5: Pesan mencurigakan (ketuk = beri bendera 🚩)
const PH = () => `<div class="paper">
  <span class="lbl">Ketuk pesan yang menurutmu penipuan</span>
  ${Z("p1", "w", "", "Hadiah mendadak + link pendek (bit.ly) dari nomor asing = phishing.", "<b>SMS:</b> Selamat! Anda menang Rp50 juta. Klik bit.ly/hadiah-1x untuk klaim.")}
  ${Z("p2", "a", "", "Notifikasi resmi dari aplikasi yang memang kamu pakai tanpa link aneh.", "<b>Marketplace:</b> Pesananmu sedang dikirim. Cek statusnya langsung di aplikasi.")}
  ${Z("p3", "w", "", "Domain palsu (.top) yang meniru nama kurir. Situs resmi tidak seperti ini.", "<b>WA:</b> Paket tertahan! Bayar ongkir Rp2.500 di paketkilat-bayar.top/cek")}
  ${Z("p4", "a", "", "Peringatan keamanan resmi dari bank yang tidak meminta kode OTP.", "<b>Bank:</b> Kode OTP 483920. JANGAN berikan kode ini ke siapa pun.")}
  ${Z("p5", "w", "", "Bank asli tidak pernah meminta OTP lewat chat atau telepon.", "<b>WA:</b> Halo, ini CS Bank. Mohon kirim OTP Anda untuk verifikasi akun.")}
</div>`;

// Level 6: Jebakan file .apk palsu di WhatsApp (ketuk = beri bendera 🚩)
const APK = () => `<div class="paper">
  <span class="lbl">Ketuk pesan berisi file/tautan jebakan (.apk palsu)</span>
  ${Z("a1", "w", "", "File berakhiran .apk adalah aplikasi Android, bukan foto! Menginstalnya bisa mencuri SMS & OTP m-banking.", "<b>Nomor Asing:</b> Paket tertahan di gudang. Lihat foto resi: <u>Foto_Resi_Paket.apk</u> (2,4 MB)")}
  ${Z("a2", "a", "", "Dokumen PDF tugas dari teman yang dikenal aman dibuka (tetap pastikan pengirimnya benar).", "<b>Teman Kelas:</b> Ini file presentasi kelompok kita ya: <u>Laporan_Kelompok_2.pdf</u>")}
  ${Z("a3", "w", "", "Modus undangan pernikahan .apk adalah jebakan klasik untuk membajak HP dan menguras rekening.", "<b>Undangan Digital:</b> Kami mengundang Anda hadir. Buka undangan: <u>Undangan_Pernikahan.apk</u>")}
  ${Z("a4", "w", "", "Surat tilang elektronik resmi tidak pernah dikirim dalam bentuk file .apk lewat WhatsApp.", "<b>Info Tilang:</b> Anda melanggar lalu lintas! Cek bukti tilang: <u>Surat_Tilang_ETLE.apk</u>")}
  ${Z("a5", "a", "", "Pemberitahuan status pesanan di aplikasi resmi tanpa lampiran file berbahaya.", "<b>Marketplace Resmi:</b> Paket #PK992 sudah tiba. Konfirmasi pesanan langsung di aplikasi.")}
</div>`;

// Level 7: Izin aplikasi berlebihan & kuis pencuri data (ketuk = beri bendera 🚩)
const IZIN = () => `<div class="paper">
  <span class="lbl">Ketuk permintaan izin aplikasi atau kuis yang mencurigakan</span>
  ${Z("i1", "w", "", "Aplikasi senter tidak butuh akses Kontak atau SMS! Izin ini bisa dipakai mencuri kode OTP.", "<b>Aplikasi Senter Pro</b> meminta izin: <u>Akses Kontak, SMS & Galeri Foto</u>")}
  ${Z("i2", "a", "", "Aplikasi peta/transportasi memang wajar meminta lokasi saat sedang digunakan.", "<b>Aplikasi Peta & Ojek</b> meminta izin: <u>Lokasi (Hanya Saat Aplikasi Digunakan)</u>")}
  ${Z("i3", "w", "", "Ciri pinjol ilegal: menyedot seluruh kontak dan riwayat telepon untuk meneror jika telat bayar.", "<b>Pinjaman Cepat DanaKilat</b> meminta izin: <u>Semua Kontak, Log Panggilan & Penyimpanan</u>")}
  ${Z("i4", "w", "", "Jangan pernah masukkan password akun atau tanggal lahir ke situs kuis/filter tidak jelas.", "<b>Kuis 'Mirip Artis Siapa?'</b> meminta: <u>Login Email + Password & Tanggal Lahir</u>")}
  ${Z("i5", "a", "", "Wajar: aplikasi kamera membutuhkan izin kamera saat digunakan.", "<b>Aplikasi Kamera</b> meminta izin: <u>Kamera (Saat Aplikasi Digunakan)</u>")}
</div>`;

// ---------- 3. Daftar level ----------
// Tiap level punya: judul (tag), kalimat maskot (say), cetakan dokumen (html),
// tombol aksi (acts), fakta edukasi (fact), dan kartu misi (brief).
const LV = [
  {
    tag: "Level 1 · Resi Paket",
    say: "Sensor dulu data di resi (ketuk bagiannya), lalu pilih aksimu!",
    html: RESI,
    acts: [
      { aksi: "shred", ikon: "✂️", teks: "Sobek & Buang", warna: "btn-mint" },
      { aksi: "throw", ikon: "🗑️", teks: "Buang Utuh", warna: "btn-yellow" },
      { aksi: "post", ikon: "📸", teks: "Posting Foto", warna: "btn-coral" },
    ],
    fact: "UU No. 27 Tahun 2022 melindungi data pribadi, termasuk data kecil yang bila digabung bisa mengenali seseorang.",
    // Kartu misi yang muncul di awal level
    brief: {
      situasi: "Paket belanjaanmu sampai. Resi masih menempel di dus dan akan kamu buang atau foto untuk dibagikan.",
      penonton: "Siapa pun yang lewat, atau semua orang yang melihat unggahanmu (publik).",
      dibutuhkan: "Tidak ada. Orang asing tidak perlu satu pun data di resi.",
      tugas: "Sensor semua data pribadi, lalu pilih: sobek & buang, buang utuh, atau posting.",
    },
  },
  {
    tag: "Level 2 · Tiket & Chat",
    say: "Mau posting story konser! Cari data tersembunyi dulu, ya!",
    html: TIKET,
    acts: [
      { aksi: "post", ikon: "📸", teks: "Posting Story!", warna: "btn-coral" },
    ],
    fact: "Minta izin dulu sebelum memposting wajah atau data orang lain. Data yang sudah tersebar tidak bisa ditarik kembali.",
    // Kartu misi yang muncul di awal level
    brief: {
      situasi: "Kamu mau memposting story konser: foto bareng teman, tiket, dan screenshot chat transfer.",
      penonton: "Semua pengikutmu dan publik.",
      dibutuhkan: "Tidak ada. Tidak ada yang perlu melihat barcode, kode booking, rekening, atau identitas temanmu.",
      tugas: "Cari semua data tersembunyi di foto, tiket, dan chat, lalu tutup sebelum posting.",
    },
  },
  {
    tag: "Level 3 · Dokumen KTP",
    say: "Panitia lomba minta foto KTP. Tampilkan seperlunya saja!",
    html: KTP,
    wm: true,  // ada tombol Watermark
    wmText: "HANYA UNTUK<br>LOMBA AKSARA<br>12-12-2026",
    wmWrong: "HANYA UNTUK<br>VERIFIKASI AKUN<br>(tanpa tanggal)",
    acts: [
      { aksi: "post", ikon: "📤", teks: "Kirim ke Panitia", warna: "btn-coral" },
    ],
    fact: "Cukup tampilkan 4 digit terakhir NIK, dan beri watermark tujuan (misal 'Hanya untuk lomba X') sebelum mengirim.",
    // Kartu misi yang muncul di awal level
    brief: {
      situasi: "Panitia lomba kampus meminta foto KTP lewat WhatsApp untuk mencocokkan namamu dengan data pendaftaran.",
      penonton: "Panitia (pihak terbatas), tetapi foto bisa diteruskan atau bocor.",
      dibutuhkan: "Hanya NAMA. Mereka tidak perlu NIK lengkap, alamat, foto, atau tanda tangan.",
      tugas: "Biarkan nama tampil. Tutup data lain (NIK cukup 4 digit akhir) dan beri watermark tujuan + tanggal.",
    },
  },
  {
    tag: "Level 4 · Kartu Keluarga",
    say: "Sekolah minta fotokopi KK. Data anak dan orang tua perlu dijaga!",
    html: KK,
    wm: true,  // ada tombol Watermark
    wmText: "HANYA UNTUK<br>PENDAFTARAN SEKOLAH<br>12-12-2026",
    wmWrong: "MILIK PRIBADI<br>JANGAN DISEBAR",
    acts: [
      { aksi: "post", ikon: "📤", teks: "Kirim ke Sekolah", warna: "btn-coral" },
    ],
    fact: "KK memuat NIK semua anggota keluarga, termasuk anak di bawah umur. Satu foto KK bocor berarti seluruh keluarga ikut berisiko.",
    // Kartu misi yang muncul di awal level
    brief: {
      situasi: "Sekolah meminta fotokopi KK untuk verifikasi pendaftaran siswa baru.",
      penonton: "Panitia sekolah, pihak resmi yang memang perlu memverifikasi.",
      dibutuhkan: "Nama anak dan orang tua, tanggal lahir anak, dan alamat (zonasi). Bagian ini TIDAK perlu ditutup.",
      tugas: "Tutup yang tidak dibutuhkan: nomor KK dan semua NIK (NIK diisi lewat formulir resmi, bukan foto yang beredar). Beri watermark.",
    },
  },
  {
    tag: "Level 5 · Pesan Mencurigakan",
    say: "Ketuk pesan yang terasa penipuan (🚩), lalu periksa!",
    html: PH,
    flag: true,  // mode tandai pesan penipuan 🚩
    acts: [
      { aksi: "post", ikon: "🛡️", teks: "Selesai Periksa", warna: "btn-coral" },
    ],
    fact: "Cek 3 hal: pengirim, tautan (domain), dan permintaan mendadak seperti OTP atau transfer. Bila ragu, buka lewat aplikasi resmi.",
    // Kartu misi yang muncul di awal level
    brief: {
      situasi: "Hari ini masuk 5 pesan ke HP-mu dari berbagai pengirim.",
      penonton: "Pengirim yang belum tentu asli.",
      dibutuhkan: "Tidak ada yang perlu kamu balas atau klik sebelum yakin asli.",
      tugas: "Tandai 🚩 pesan yang penipuan, dan biarkan pesan yang asli.",
    },
  },
  {
    tag: "Level 6 · Jebakan File .APK",
    say: "Hati-hati kiriman file di WhatsApp! Tandai yang jebakan (🚩), ya!",
    html: APK,
    flag: true,  // mode tandai pesan jebakan 🚩
    acts: [
      { aksi: "post", ikon: "🛡️", teks: "Selesai Periksa", warna: "btn-coral" },
    ],
    fact: "Jangan pernah instal file berakhiran .apk dari chat (misal undangan pernikahan, foto resi, atau surat tilang). Itu aplikasi berbahaya pencuri OTP.",
    brief: {
      situasi: "Kamu menerima 5 pesan dengan lampiran file dan informasi di WhatsApp.",
      penonton: "Pengirim pesan tidak dikenal maupun teman.",
      dibutuhkan: "Hanya buka dokumen wajar dari pengirim terpercaya, dan JANGAN pasang file aplikasi (.apk).",
      tugas: "Tandai 🚩 pesan berisi file/jebakan .apk palsu, dan biarkan pesan yang aman.",
    },
  },
  {
    tag: "Level 7 · Izin Aplikasi",
    say: "Banyak aplikasi minta izin aneh-aneh! Tandai yang mencurigakan (🚩)!",
    html: IZIN,
    flag: true,  // mode tandai izin mencurigakan 🚩
    acts: [
      { aksi: "post", ikon: "🛡️", teks: "Selesai Periksa", warna: "btn-coral" },
    ],
    fact: "Terapkan prinsip minimisasi data: tolak izin aplikasi yang tidak sesuai fungsinya (misal senter minta akses Kontak/SMS) dan jangan login ke kuis abal-abal.",
    brief: {
      situasi: "Beberapa aplikasi dan kuis online di HP-mu meminta izin akses data.",
      penonton: "Pembuat aplikasi atau situs pihak ketiga.",
      dibutuhkan: "Hanya izin yang masuk akal dengan fungsi aplikasinya.",
      tugas: "Tandai 🚩 permintaan izin yang berlebihan atau kuis pencuri data, dan biarkan yang wajar.",
    },
  },
];

// ---------- 4. Soal kuis kilat ----------
const QZ = [
  {
    tanya: "Seseorang mengaku kurir dan minta kode OTP. Sebaiknya?",
    pilihan: ["Berikan, supaya paket cepat sampai", "Tolak dan cek lewat aplikasi resmi", "Berikan setengahnya saja"],
    benar: 1, // nomor jawaban benar (mulai dari 0)
    penjelasan: "OTP adalah kunci akunmu. Kurir asli tidak pernah memintanya.",
  },
  {
    tanya: "Aturan utama pelindungan data pribadi di Indonesia?",
    pilihan: ["UU No. 27 Tahun 2022", "UU No. 13 Tahun 2003", "UU No. 36 Tahun 2009"],
    benar: 0, // nomor jawaban benar (mulai dari 0)
    penjelasan: "UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).",
  },
  {
    tanya: "Cara paling aman membuang resi paket?",
    pilihan: ["Buang utuh ke tong sampah", "Sobek kecil atau hitamkan datanya", "Foto lalu posting dulu"],
    benar: 1, // nomor jawaban benar (mulai dari 0)
    penjelasan: "Resi utuh memuat nama, alamat, dan nomor HP.",
  },
  {
    tanya: "Bagian NIK yang cukup ditampilkan saat mengirim foto KTP?",
    pilihan: ["Seluruh 16 digit", "8 digit pertama", "4 digit terakhir"],
    benar: 2, // nomor jawaban benar (mulai dari 0)
    penjelasan: "Tampilkan seperlunya dan beri watermark tujuan dan tanggal.",
  },
  {
    tanya: "Pesan 'Anda menang Rp50 juta, klik bit.ly/…' dari nomor asing?",
    pilihan: ["Klik untuk klaim", "Abaikan dan laporkan", "Teruskan ke teman"],
    benar: 1, // nomor jawaban benar (mulai dari 0)
    penjelasan: "Hadiah mendadak plus link pendek adalah ciri phishing.",
  },
  {
    tanya: "Ada chat WA mengirim 'Undangan_Pernikahan.apk' atau 'Foto_Resi.apk'. Tindakanmu?",
    pilihan: ["Unduh dan instal untuk melihat isinya", "Hapus, jangan pernah instal file .apk dari chat", "Teruskan ke grup keluarga"],
    benar: 1,
    penjelasan: "File .apk adalah aplikasi Android berbahaya yang bisa mencuri SMS OTP dan menguras rekening.",
  },
  {
    tanya: "Aplikasi senter atau kalkulator gratis meminta izin akses Kontak & SMS. Sebaiknya?",
    pilihan: ["Izinkan saja biar cepat", "Tolak dan hapus aplikasinya", "Izinkan lalu matikan nanti"],
    benar: 1,
    penjelasan: "Izin harus sesuai fungsi aplikasi. Senter/kalkulator tidak butuh akses Kontak atau SMS OTP.",
  },
];
