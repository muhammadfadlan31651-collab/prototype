// ===== Fitur edukasi tambahan: KK, Phishing, Pembahasan, Sisi Penipu, Kuis, Bintang & Lencana =====
const EDU_KEY = "awasdata.edu";
let edu = { best: {}, badges: [] };
try {
  edu = Object.assign(edu, JSON.parse(localStorage.getItem(EDU_KEY)) || {});
} catch {}
const saveEdu = () => {
  try {
    localStorage.setItem(EDU_KEY, JSON.stringify(edu));
  } catch {}
};
let run = { cur: {}, did: {}, quiz: -1 };

// ---------- Level 4: Kartu Keluarga ----------
const KK =
  () => `<div class="paper"><div style="text-align:center"><b>KARTU KELUARGA</b><br>${Z("kno", "w", "", "Nomor KK dipakai untuk mengurus dan membuka data seluruh anggota keluarga.", "No. 1271 0987 6543 0001")}</div>
  <div class="box">Kepala Keluarga: ${Z("k1", "n", "nama", "Sekolah perlu mengetahui kepala keluarga atau wali.", "BAMBANG PRATAMA")}<br>Alamat: ${Z("k2", "n", "alamat", "Alamat dibutuhkan sekolah untuk verifikasi domisili (zonasi).", "JL. MAWAR NO. 12, MEDAN BARU")}</div>
  <div class="box"><span class="lbl">Anggota keluarga</span>
    Ayah: ${Z("k3", "n", "", "Nama orang tua dicatat di data siswa.", "Bambang P.")} · NIK ${Z("k4", "w", "nik", "NIK orang tuamu dipakai mengajukan pinjol.", "1271 0211 7501 0004")}<br>
    Ibu: ${Z("k5", "n", "", "Nama orang tua dicatat di data siswa.", "Sri Wahyuni")} · NIK ${Z("k6", "w", "nik", "NIK orang tuamu dipakai mengajukan pinjol.", "1271 0545 8003 0002")}<br>
    Anak: ${Z("k7", "n", "nama", "Nama anak harus sesuai data pendaftaran.", P().nama)} · NIK ${Z("k8", "w", "nik", "NIK anak dipakai untuk akun dan pinjol palsu.", "1271 0145 0905 0003")}<br>
    Lahir: ${Z("k9", "n", "", "Sekolah memakai tanggal lahir untuk seleksi usia.", "05-09-2005")}</div>
  <div class="box">Diterbitkan: ${Z("k10", "a", "", "", "03-01-2020 · Disdukcapil Kota Medan")}</div></div>`;

// ---------- Level 5: Pesan mencurigakan (ketuk = beri bendera 🚩) ----------
const PH = () => `<div class="paper">
  <span class="lbl">Ketuk pesan yang menurutmu penipuan</span>
  ${Z("p1", "w", "", "Hadiah mendadak + link pendek (bit.ly) dari nomor asing = phishing.", "<b>SMS:</b> Selamat! Anda menang Rp50 juta. Klik bit.ly/hadiah-1x untuk klaim.")}
  ${Z("p2", "a", "", "", "<b>Marketplace:</b> Pesananmu sedang dikirim. Cek statusnya langsung di aplikasi.")}
  ${Z("p3", "w", "", "Domain palsu (.top) yang meniru nama kurir. Situs resmi tidak seperti ini.", "<b>WA:</b> Paket tertahan! Bayar ongkir Rp2.500 di paketkilat-bayar.top/cek")}
  ${Z("p4", "a", "", "", "<b>Bank:</b> Kode OTP 483920. JANGAN berikan kode ini ke siapa pun.")}
  ${Z("p5", "w", "", "Bank asli tidak pernah meminta OTP lewat chat atau telepon.", "<b>WA:</b> Halo, ini CS Bank. Mohon kirim OTP Anda untuk verifikasi akun.")}
</div>`;
LV.push(
  {
    tag: "Level 4 · Kartu Keluarga",
    say: "Sekolah minta fotokopi KK. Data anak dan orang tua perlu dijaga!",
    html: KK,
    acts: [["post", "📤", "Kirim ke Sekolah", "btn-coral"]],
    fact: "KK memuat NIK semua anggota keluarga, termasuk anak di bawah umur. Satu foto KK bocor berarti seluruh keluarga ikut berisiko.",
  },
  {
    tag: "Level 5 · Pesan Mencurigakan",
    say: "Ketuk pesan yang terasa penipuan (🚩), lalu periksa!",
    html: PH,
    flag: true,
    acts: [["post", "🛡️", "Selesai Periksa", "btn-coral"]],
    fact: "Cek 3 hal: pengirim, tautan (domain), dan permintaan mendadak seperti OTP atau transfer. Bila ragu, buka lewat aplikasi resmi.",
  },
);

// ---------- Hook ke game ----------
const _rl = renderLevel;
renderLevel = function () {
  _rl();
  const fl = !!LV[game.lvl].flag;
  $("docStage").classList.toggle("flagmode", fl);
  if (fl)
    document
      .querySelectorAll(".tool[data-t]")
      .forEach((b) => (b.style.display = "none"));
  showBrief();
};
const _act = act;
act = function (k) {
  game.kind = k;
  if (k === "shred") run.did.shred = 1;
  if (LV[game.lvl].wm && game.wm === 2 && k !== "shred") run.did.wm = 1;
  _act(k);
};

const _sr = showResult;
showResult = function (ok, title, lines, pct, fact) {
  const lv = LV[game.lvl];
  if (lv.flag) {
    title = title.replace("Waduh! Data Bocor 😱", "Kamu terkecoh! 😱");
    lines = lines.map((l) =>
      l.replace(
        "Semua data penting tertutup. Aman diposting atau dibuang!",
        "Semua pesan penipuan berhasil kamu kenali!",
      ),
    );
  }
  const stars = ok && pct === 0 && !game.nc ? 3 : ok ? 2 : 1;
  run.cur[game.lvl] = stars;
  edu.best[game.lvl] = Math.max(edu.best[game.lvl] || 0, stars);
  saveEdu();
  _sr(ok, title, lines, pct, fact);
  $("rcTitle").textContent =
    title + "  " + "★".repeat(stars) + "☆".repeat(3 - stars);
  if (!$("eduBtns")) {
    $("rcNext").insertAdjacentHTML(
      "beforebegin",
      '<div id="eduBtns" class="edu-btns"><button class="tool" id="btnRev">🔍 Pembahasan</button><button class="tool" id="btnSpy">🕵️ Sisi Penipu</button></div>',
    );
    $("btnRev").onclick = showReview;
    $("btnSpy").onclick = showSpy;
  }
};

// ---------- Pembahasan & Sisi Penipu ----------
function panel(html, lbl = "✖ Tutup") {
  if (!$("eduPanel"))
    $("scene-doc").insertAdjacentHTML(
      "beforeend",
      '<div id="eduPanel" class="edu-panel hidden"><div id="eduBody"></div><button class="btn-3d btn-yellow btn-sm" id="eduClose" style="margin:8px auto 0;display:flex">✖ Tutup</button></div>',
    ) || ($("eduClose").onclick = () => $("eduPanel").classList.add("hidden"));
  $("eduBody").innerHTML = html;
  $("eduClose").textContent = lbl;
  $("eduPanel").classList.remove("hidden");
}
const zt = (z) =>
  z.querySelector("svg.sig")
    ? "✍️ Tanda tangan"
    : z.textContent.replace(/\s+/g, " ").trim().slice(0, 34);
function showReview() {
  const fl = LV[game.lvl].flag,
    rows = [...$("docStage").querySelectorAll(".z")]
      .map((z) => {
        const r = z.dataset.r,
          c = z.classList.contains("cv"),
          lv = {
            w: "Wajib ditutup",
            s: "Sebaiknya ditutup",
            a: "Aman",
            n: "Dibutuhkan penerima",
          }[r];
        const st =
            r === "a" ? "➖" : r === "n" ? (c ? "⚠️" : "✅") : c ? "✅" : "❌",
          why =
            r === "a"
              ? "Aman dibiarkan, tidak bisa disalahgunakan."
              : r === "n"
                ? (c ? "Terlalu berlebihan. " : "Tepat dibiarkan. ") +
                  z.dataset.l
                : z.dataset.l;
        return `<p>${st} <b>${zt(z)}</b><br><small>${fl ? (r === "a" ? "Pesan asli" : "Pesan penipuan") : lv}: ${why}</small></p>`;
      })
      .join("");
  panel(
    `<h4>🔍 Pembahasan ${LV[game.lvl].tag}</h4><small>✅ benar · ❌ terlewat · ➖ tidak perlu</small>${rows}`,
  );
}
function showSpy() {
  run.did.spy = 1;
  const open = [...$("docStage").querySelectorAll(".z")].filter(
    (z) => !["a", "n"].includes(z.dataset.r) && !z.classList.contains("cv"),
  );
  const ks = (k) => open.filter((z) => z.dataset.k === k).map(zt)[0];
  let story = [];
  if (ks("nama") && ks("alamat"))
    story.push(
      `📞 Penipu menelepon: “Halo Kak ${ks("nama")}, paketmu ke ${ks("alamat")} gagal dikirim…” Terdengar sangat meyakinkan!`,
    );
  if (open.some((z) => z.dataset.k === "nik"))
    story.push("💸 NIK dipakai mengajukan pinjol atas namamu.");
  if (ks("telp"))
    story.push("📱 Nomormu masuk daftar spam dan telepon penipuan.");
  if (open.length && !story.length)
    story.push(
      "🧩 Potongan data kecil ini dijual atau digabung dengan data lain. Itulah social engineering.",
    );
  if (!open.length)
    story.push("🎉 Penipu pulang dengan tangan kosong. Kerja bagus!");
  panel(
    `<h4>🕵️ Sisi Penipu</h4><b>Yang berhasil dicuri:</b>${open.length ? open.map((z) => `<p>🔓 ${zt(z)}</p>`).join("") : "<p>Tidak ada.</p>"}<b>Rencana serangan:</b>${story.map((s) => `<p>${s}</p>`).join("")}`,
  );
}

// ---------- Kuis kilat ----------
const QZ = [
  [
    "Seseorang mengaku kurir dan minta kode OTP. Sebaiknya?",
    [
      "Berikan, supaya paket cepat sampai",
      "Tolak dan cek lewat aplikasi resmi",
      "Berikan setengahnya saja",
    ],
    1,
    "OTP adalah kunci akunmu. Kurir asli tidak pernah memintanya.",
  ],
  [
    "Aturan utama pelindungan data pribadi di Indonesia?",
    ["UU No. 27 Tahun 2022", "UU No. 13 Tahun 2003", "UU No. 36 Tahun 2009"],
    0,
    "UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).",
  ],
  [
    "Cara paling aman membuang resi paket?",
    [
      "Buang utuh ke tong sampah",
      "Sobek kecil atau hitamkan datanya",
      "Foto lalu posting dulu",
    ],
    1,
    "Resi utuh memuat nama, alamat, dan nomor HP.",
  ],
  [
    "Bagian NIK yang cukup ditampilkan saat mengirim foto KTP?",
    ["Seluruh 16 digit", "8 digit pertama", "4 digit terakhir"],
    2,
    "Tampilkan seperlunya dan beri watermark tujuan dan tanggal.",
  ],
  [
    "Pesan 'Anda menang Rp50 juta, klik bit.ly/…' dari nomor asing?",
    ["Klik untuk klaim", "Abaikan dan laporkan", "Teruskan ke teman"],
    1,
    "Hadiah mendadak plus link pendek adalah ciri phishing.",
  ],
];
document
  .getElementById("gameViewport")
  .insertAdjacentHTML(
    "beforeend",
    '<section class="scene" id="scene-quiz"><div class="scenery-yard"><div class="lawn-ground" style="top:620px"></div></div><div class="end-card" id="quizBox"></div></section>',
  );
function startQuiz() {
  game.quizDone = true;
  game.q = 0;
  run.quiz = 0;
  showScene("scene-quiz");
  renderQ();
}
function renderQ() {
  const Q = QZ[game.q];
  $("quizBox").innerHTML =
    `<h2>🎓 Kuis Kilat ${game.q + 1}/${QZ.length}</h2><p style="margin:8px 0">${Q[0]}</p>` +
    Q[1]
      .map(
        (o, i) =>
          `<button class="btn-3d btn-yellow qo" data-i="${i}" style="margin-top:6px;font-size:13px">${o}</button>`,
      )
      .join("") +
    '<div id="qfb"></div>';
}
$("quizBox") &&
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".qo"),
      n = e.target.closest("#qNext");
    if (n) {
      if (++game.q < QZ.length) renderQ();
      else {
        game.quizDone = true;
        showEnd(false);
      }
      return;
    }
    if (!b || $("qfb").innerHTML) return;
    const Q = QZ[game.q],
      right = +b.dataset.i === Q[2];
    document
      .querySelectorAll(".qo")
      .forEach(
        (x) =>
          x.classList.replace(
            "btn-yellow",
            +x.dataset.i === Q[2] ? "btn-mint" : "btn-coral",
          ) || 0,
      );
    if (right) {
      run.quiz++;
      winFx(10);
    }
    $("qfb").innerHTML =
      `<p style="margin-top:8px"><b>${right ? "Benar! +10 koin 🎉" : "Kurang tepat 😅"}</b><br><small>${Q[3]}</small></p><button class="btn-3d btn-yellow btn-sm" id="qNext" style="margin:6px 0 0 auto;display:flex">${game.q + 1 < QZ.length ? "Lanjut ▶" : "Selesai 🏁"}</button>`;
  });

// ---------- Layar akhir: bintang & lencana ----------
const BADGES = [
  ["🛡️", "Anti Bocor", (o) => !o && game.shields === 4],
  ["✂️", "Tukang Sobek", () => run.did.shred],
  ["🏷️", "Ahli Watermark", () => run.did.wm],
  ["🕵️", "Detektif Data", () => run.did.spy],
  ["🎓", "Juara Kuis", () => run.quiz >= 4],
  ["🚩", "Pemburu Phishing", () => run.cur[4] === 3],
  ["🌟", "Perfeksionis", () => LV.every((_, i) => run.cur[i] === 3)],
];
const _se = showEnd;
showEnd = function (over) {
  if (!over && !game.quizDone) return startQuiz();
  _se(over);
  const got = BADGES.filter((b) => b[2](over)),
    fresh = got.filter((b) => !edu.badges.includes(b[1]));
  fresh.forEach((b) => edu.badges.push(b[1]));
  saveEdu();
  if (!$("eduEnd"))
    $("endTips").insertAdjacentHTML(
      "afterend",
      '<div id="eduEnd" class="edu-end"></div>',
    );
  $("eduEnd").innerHTML =
    "<b>Bintang:</b> " +
    LV.map(
      (_, i) =>
        `L${i + 1} ${"★".repeat(run.cur[i] || 0)}${"☆".repeat(3 - (run.cur[i] || 0))}`,
    ).join(" · ") +
    `<br><b>Lencana (${edu.badges.length}/${BADGES.length}):</b> ` +
    BADGES.map(
      (b) =>
        `<span class="badge ${edu.badges.includes(b[1]) ? "on" : ""}" title="${b[1]}">${b[0]}${fresh.includes(b) ? " Baru!" : ""}</span>`,
    ).join("") +
    (run.quiz >= 0 ? `<br><b>Kuis:</b> ${run.quiz}/${QZ.length} benar` : "");
};
const resetRun = () => {
  game.quizDone = false;
  run = { cur: {}, did: {}, quiz: -1 };
};
$("btnAgain").addEventListener("click", resetRun);
document.querySelector('[data-go="reset"]').addEventListener("click", resetRun);

// ---------- Tombol demo tambahan ----------
const dock = document.querySelector(".demo-dock"),
  boss = dock.querySelector('[data-go="boss"]');
[
  [
    "Lv 4",
    () => {
      game.lvl = 3;
      showScene("scene-doc");
    },
  ],
  [
    "Lv 5",
    () => {
      game.lvl = 4;
      showScene("scene-doc");
    },
  ],
  ["Kuis", startQuiz],
].forEach(([t, f], i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "demo-chip";
  b.textContent = t;
  b.onclick = f;
  dock.insertBefore(b, boss);
});

// ---------- Konteks / briefing tiap level ----------
const CTX = [
  [
    "Paket belanjaanmu sampai. Resi masih menempel di dus dan akan kamu buang atau foto untuk dibagikan.",
    "Siapa pun yang lewat, atau semua orang yang melihat unggahanmu (publik).",
    "Tidak ada. Orang asing tidak perlu satu pun data di resi.",
    "Sensor semua data pribadi, lalu pilih: sobek & buang, buang utuh, atau posting.",
  ],
  [
    "Kamu mau memposting story konser: foto bareng teman, tiket, dan screenshot chat transfer.",
    "Semua pengikutmu dan publik.",
    "Tidak ada. Tidak ada yang perlu melihat barcode, kode booking, rekening, atau identitas temanmu.",
    "Cari semua data tersembunyi di foto, tiket, dan chat, lalu tutup sebelum posting.",
  ],
  [
    "Panitia lomba kampus meminta foto KTP lewat WhatsApp untuk mencocokkan namamu dengan data pendaftaran.",
    "Panitia (pihak terbatas), tetapi foto bisa diteruskan atau bocor.",
    "Hanya NAMA. Mereka tidak perlu NIK lengkap, alamat, foto, atau tanda tangan.",
    "Biarkan nama tampil. Tutup data lain (NIK cukup 4 digit akhir) dan beri watermark tujuan + tanggal.",
  ],
  [
    "Sekolah meminta fotokopi KK untuk verifikasi pendaftaran siswa baru.",
    "Panitia sekolah, pihak resmi yang memang perlu memverifikasi.",
    "Nama anak dan orang tua, tanggal lahir anak, dan alamat (zonasi). Bagian ini TIDAK perlu ditutup.",
    "Tutup yang tidak dibutuhkan: nomor KK dan semua NIK (NIK diisi lewat formulir resmi, bukan foto yang beredar). Beri watermark.",
  ],
  [
    "Hari ini masuk 5 pesan ke HP-mu dari berbagai pengirim.",
    "Pengirim yang belum tentu asli.",
    "Tidak ada yang perlu kamu balas atau klik sebelum yakin asli.",
    "Tandai 🚩 pesan yang penipuan, dan biarkan pesan yang asli.",
  ],
];
CTX.forEach((c, i) => (LV[i].ctx = c));
LV[3].wm = true;
LV[3].wmText = "HANYA UNTUK<br>PENDAFTARAN SEKOLAH<br>12-12-2026";
function showBrief() {
  const c = LV[game.lvl].ctx;
  if (!c) return;
  panel(
    `<h4>📋 Misi: ${LV[game.lvl].tag}</h4><p>📍 <b>Situasi</b><br>${c[0]}</p><p>👀 <b>Siapa yang melihat</b><br>${c[1]}</p><p>✅ <b>Yang mereka butuhkan</b><br>${c[2]}</p><p>🎯 <b>Tugasmu</b><br>${c[3]}</p>`,
    "Mulai ▶",
  );
}
$("levelTag").onclick = showBrief;
$("levelTag").style.cursor = "pointer";
