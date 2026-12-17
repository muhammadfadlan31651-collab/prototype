// ==================== AWAS DATA! — LOGIKA GAME ====================
// Urutan isi file ini (dari atas ke bawah):
//   1. Penyimpanan & status game     6. Level Bos (telepon penipu)
//   2. Fungsi bantu                  7. Layar akhir, lencana & kuis
//   3. Adegan pembuka                8. Toko Gaya
//   4. Mesin level (dokumen)         9. Tombol demo & mode landscape
//   5. Hasil & pembahasan           10. Mulai game
// Teks, level, dan soal kuis ada di data.js. Suara ada di audio.js.

// Singkatan: $("abc") = document.getElementById("abc")
const $ = (id) => document.getElementById(id);

// ---------- 1. Penyimpanan & status game ----------
const SAVE_KEY = "awasdata.v1";   // kunci penyimpanan nama & karakter di browser
const EDU_KEY = "awasdata.edu";   // kunci penyimpanan lencana

// Ambil data tersimpan (kalau ada). Kalau belum ada, pakai nilai awal.
let saved = null;
try { saved = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch {}
const store = saved || {
  owned: ["s0", "h0", "a0"],
  eq: { char: "c0", shirt: "s0", hair: "h0", acc: "a0" },
  nick: "",
  nickAsked: false,
};
store.eq.char = store.eq.char || "c0";
if (!Array.isArray(store.owned)) store.owned = ["c0", "s0", "h0", "a0"];
if (!store.owned.includes("c0")) store.owned.push("c0");
if (typeof store.nick !== "string") store.nick = "";
store.nickAsked = Boolean(store.nickAsked || store.nick);

// Lencana & progres level yang pernah dibuka
const edu = { badges: [], unlocked: 0 };
try { Object.assign(edu, JSON.parse(localStorage.getItem(EDU_KEY)) || {}); } catch {}
edu.unlocked = Number(edu.unlocked) || 0;
const isDemoMode = new URLSearchParams(location.search).has("demo");

const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ owned: store.owned, eq: store.eq, nick: store.nick, nickAsked: store.nickAsked })); } catch {} };
const saveEdu = () => { try { localStorage.setItem(EDU_KEY, JSON.stringify(edu)); } catch {} };

// Status game yang berubah selama bermain
const game = {
  shields: 4,            // jumlah perisai Skor Privasi
  lvl: 0,                // nomor level sekarang (0 = Level 1)
  tool: "ink",           // alat sensor: "ink" (spidol) atau "blur"
  wm: 0,                 // watermark: 0 = tidak ada, 1 = "COPY", 2 = lengkap
  nc: 0,                 // jumlah bagian yang disensor padahal dibutuhkan penerima
  leaked: new Set(),     // jenis data yang bocor (dipakai Level Bos)
  knows: false,          // apakah penipu tahu data pemain (Level Bos)
  busy: false,           // true = game sedang menampilkan hasil, klik diabaikan
  scene: "scene-0",      // adegan yang sedang tampil
  q: 0,                  // nomor soal kuis sekarang
  quizDone: false,       // sudah mengerjakan kuis atau belum
  timers: [],            // daftar timer yang bisa dibatalkan
  typeTimer: null,       // timer efek mengetik
  activeEl: null,        // teks yang sedang "diketik"...
  activeText: "",        // ...dan isi lengkapnya (dipakai tombol Lewati)
};

// Catatan untuk satu kali permainan (bintang, aksi yang sudah dilakukan, skor kuis)
let riwayat = { bintang: {}, sudah: {}, kuis: -1 };

// ---------- 2. Fungsi bantu ----------
// Barang toko yang sedang dipakai untuk satu jenis ("char", "shirt", "hair", "acc")
const eq = (tipe) => SHOP.find((x) => x.id === store.eq[tipe]);
// Karakter pemain (dipakai di dokumen untuk nama, jenis kelamin, dll.)
const escHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const P = () => {
  const base = eq("char");
  const nick = (store.nick || "").trim();
  if (!nick) return base;
  const safe = escHtml(nick);
  return { ...base, nama: safe, rawNama: nick, ttd: safe };
};
const displayName = () => P().rawNama || P().nama;
const kurirText = () => store.nick ? `Paket untuk ${store.nick} sampai! Apa yang kamu lakukan?` : "Paketmu sampai! Apa yang kamu lakukan?";

// Memasang gambar SVG ke sebuah elemen. Untuk karakter Rani, warna baju & rambut
// diganti sesuai pilihan di toko, dan aksesori (topi dll.) ditempel di atasnya.
function mountRig(el) {
  const asset = el.dataset.asset;
  const isRani = asset.includes("rani");
  let svg = isRani ? SVG[eq("char").file] : SVG[asset];
  if (isRani) {
    el.classList.add("rani-rig");
    svg = svg.split("#FFC93C").join(eq("shirt").nilai).split("#3D314A").join(eq("hair").nilai);
  }
  el.innerHTML = svg;
  if (isRani && eq("acc").nilai) {
    const acc = document.createElement("span");
    acc.className = "acc";
    acc.textContent = eq("acc").nilai;
    acc.style.top = eq("acc").posisiY;
    el.appendChild(acc);
  }
}
const mountAll = () => document.querySelectorAll(".svg-rig[data-asset]").forEach(mountRig);
const mountRani = () => document.querySelectorAll(".rani-rig").forEach(mountRig);

// Mengganti ekspresi karakter (class "expr-mode-happy", "expr-mode-shocked", dll.)
const setExpr = (el, mode) => { el.className = el.className.replace(/expr-mode-\w+/g, "").trim() + " expr-mode-" + mode; };

// Menjalankan fungsi setelah beberapa milidetik. Timer dicatat supaya bisa dibatalkan
// saat pindah adegan (clearTimers).
function after(fn, ms) { const id = setTimeout(fn, ms); game.timers.push(id); return id; }
function clearTimers() {
  game.timers.forEach(clearTimeout);
  game.timers = [];
  if (game.typeTimer) { clearInterval(game.typeTimer); game.typeTimer = null; }
}

// Menampilkan teks huruf demi huruf (efek mengetik)
function typeLine(el, text, speed = 22) {
  if (!el) return;
  if (game.typeTimer) clearInterval(game.typeTimer);
  game.activeEl = el; game.activeText = text; el.textContent = "";
  let i = 0;
  game.typeTimer = setInterval(() => {
    el.textContent = text.slice(0, ++i);
    if (i >= text.length) { clearInterval(game.typeTimer); game.typeTimer = null; }
  }, speed);
}

// Efek BENAR: bunyi menang + hujan bintang/confetti
function winFx() {
  bunyi("win");
  const layer = $("confettiLayer"), icons = ["⭐", "✨", "🛡️", "🎉", "🌟"];
  for (let i = 0; i < 18; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.textContent = icons[i % 5];
    piece.style.left = `${10 + Math.random() * 80}%`;
    piece.style.top = `${15 + Math.random() * 25}%`;
    piece.style.animationDelay = `${Math.random() * 0.25}s`;
    layer.appendChild(piece);
    after(() => piece.remove(), 1450);
  }
}

// Efek SALAH: layar bergetar + kilatan merah + satu perisai retak
function wrongFx() {
  bunyi("wrong");
  const viewport = $("gameViewport"), flash = $("redFlash");
  viewport.classList.remove("screen-shake"); flash.classList.remove("flash"); void viewport.offsetWidth;
  viewport.classList.add("screen-shake"); flash.classList.add("flash");
  if (game.shields > 0) {
    game.shields--;
    const pip = document.querySelector(`[data-shield="${game.shields}"]`);
    if (pip) { pip.classList.remove("active"); pip.classList.add("cracking"); }
  }
}

// Menampilkan efek tulisan besar ala komik ("TOK TOK!", "SREEET!", dll.)
function ono(el, label) { el.textContent = label; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }

// Pindah adegan. Hanya satu adegan (.scene) yang punya class "active" dan terlihat.
function showScene(id) {
  clearTimers();
  document.querySelectorAll(".scene").forEach((s) => s.classList.remove("active"));
  $(id).classList.add("active");
  game.scene = id; game.busy = false;
  if (id === "scene-doc") unlockStage(game.lvl + 1);
  if (id === "scene-boss") unlockStage(LV.length + 1);
  if (id === "scene-quiz") unlockStage(LV.length + 2);
  if (id === "scene-0") startScene0();
  if (id === "scene-doc") renderLevel();
  if (id === "scene-boss") startBoss();
  syncDock();
}

function syncNickUI() {
  const nick = (store.nick || "").trim();
  $("mascot0Text").textContent = nick ? `Hai ${nick}! Yuk jaga data pribadimu!` : "Hai! Yuk jaga data pribadimu!";
  $("btnNick").textContent = nick ? `✏️ ${nick}` : "✏️ Nama Panggilan";
}

function openNickModal() {
  $("nickInput").value = store.nick || "";
  $("nickModal").classList.remove("hidden");
  after(() => $("nickInput").focus(), 40);
}

function saveNick(val) {
  store.nick = val.replace(/\s+/g, " ").trim().slice(0, 20);
  store.nickAsked = true;
  persist();
  syncNickUI();
  $("nickModal").classList.add("hidden");
  if (game.scene === "scene-0") startScene0();
}

$("btnNick").addEventListener("click", openNickModal);
$("nickForm").addEventListener("submit", (e) => {
  e.preventDefault();
  saveNick($("nickInput").value);
});
$("nickSkip").addEventListener("click", () => saveNick(""));

// ---------- 3. Adegan pembuka: kurir mengantar paket ----------
function startScene0() {
  syncNickUI();
  const kurir = $("rigKurir0"), rani = $("rigRani0"), tok = $("onoTok"), bubble = $("bubbleKurir");
  // Reset semua animasi dulu
  kurir.classList.remove("anim-walk", "anim-knock", "anim-nod"); rani.classList.remove("anim-wave");
  tok.classList.remove("pop"); bubble.classList.remove("show"); $("textKurir").textContent = "";
  void kurir.offsetWidth; kurir.classList.add("anim-walk");
  // Lalu jalankan urutan: kurir mengetuk pintu, lalu menyapa
  after(() => { kurir.classList.add("anim-knock"); ono(tok, "TOK TOK!"); }, 700);
  after(() => {
    kurir.classList.add("anim-nod"); rani.classList.add("anim-wave"); bubble.classList.add("show");
    typeLine($("textKurir"), kurirText());
  }, 1450);
}
$("btnTerimaPaket").addEventListener("click", () => {
  if (game.busy) return;
  game.busy = true;
  winFx();
  after(() => { game.lvl = 0; showScene("scene-doc"); }, 450);
});

// ---------- 4. Mesin level: dokumen yang bisa disensor ----------
// Menampilkan level sesuai game.lvl (isi level ada di data.js)
function renderLevel() {
  const lv = LV[game.lvl];
  $("levelTag").textContent = lv.tag;
  game.wm = 0;
  $("docStage").innerHTML = lv.html();   // gambar dokumennya
  $("resultCard").classList.add("hidden");
  setExpr($("raniDoc"), "confused");
  typeLine($("docSay"), lv.say);
  $("raniSay").textContent = game.lvl === 0 ? "Resi ini masih nempel di dus!" : "Hmm, mana yang rahasia ya?";

  // Tombol alat (spidol, blur, watermark, petunjuk) + tombol aksi di bagian bawah
  $("docControls").innerHTML = `<div class="tool-row">
      <button class="tool ${game.tool === "ink" ? "on" : ""}" data-t="ink">⬛ Spidol</button>
      <button class="tool ${game.tool === "blur" ? "on" : ""}" data-t="blur">🌫️ Blur</button>
      ${lv.wm ? '<button class="tool" id="btnWm">🏷️ Watermark</button>' : ""}
      <button class="tool" id="btnHint">💡 Petunjuk</button></div>
    <div class="act-row">${lv.acts.map((a) => `<button class="btn-3d ${a.warna}" data-act="${a.aksi}"><span>${a.ikon}</span><span>${a.teks}</span></button>`).join("")}</div>`;

  // Level 5 (mode bendera): alat spidol/blur disembunyikan
  $("docStage").classList.toggle("flagmode", !!lv.flag);
  if (lv.flag) document.querySelectorAll(".tool[data-t]").forEach((b) => (b.style.display = "none"));

  showBrief();   // tampilkan kartu misi
}

// Ketuk bagian dokumen = tutup (sensor). Ketuk lagi = buka kembali.
$("docStage").addEventListener("click", (e) => {
  const zone = e.target.closest(".z");
  if (!zone || game.busy) return;
  zone.classList.remove("hint");
  const nowCovered = zone.classList.toggle("cv");                          // cv = covered (tertutup)
  zone.classList.toggle("blur", nowCovered && game.tool === "blur");       // blur = sensor kabur
  if (nowCovered) ono($("onoDoc"), "SREEET!");
  // Suara
  if (!nowCovered) bunyi("undo");
  else if ($("docStage").classList.contains("flagmode")) bunyi("flag");
  else bunyi(game.tool === "blur" ? "blur" : "marker");
});

// Tombol-tombol di bagian bawah (alat & aksi)
$("docControls").addEventListener("click", (e) => {
  const tool = e.target.closest(".tool"), action = e.target.closest("[data-act]");
  if (action) return act(action.dataset.act);
  if (!tool) return;
  if (tool.id === "btnHint") return hint();
  if (tool.id === "btnWm") return openWmPicker();
  // Ganti alat (spidol / blur)
  bunyi("tool");
  game.tool = tool.dataset.t;
  document.querySelectorAll(".tool[data-t]").forEach((b) => b.classList.toggle("on", b.dataset.t === game.tool));
});

// Pilih Watermark: pemain memilih teks watermark agar paham mana yang aman
function openWmPicker() {
  if (game.busy) return;
  const lv = LV[game.lvl];
  const labelWrong = (lv.wmWrong || "MILIK PRIBADI<br>JANGAN DISEBAR").replace(/<br>/g, " ");
  const labelRight = (lv.wmText || "HANYA UNTUK<br>LOMBA AKSARA<br>12-12-2026").replace(/<br>/g, " ");
  const opsi = [
    { val: 1, label: '📄 "COPY"' },
    { val: 2, label: `⚠️ "${labelWrong}"` },
    { val: 3, label: `🏷️ "${labelRight}"` },
  ].sort(() => Math.random() - 0.5);
  opsi.push({ val: 0, label: "🚫 Tanpa Watermark" });

  panel(
    `<h4>🏷️ Pilih Watermark</h4><p>Pilih watermark paling aman sebelum mengirim dokumen:</p><div class="wm-opts">${opsi
      .map((o) => `<button type="button" class="tool wm-opt ${game.wm === o.val ? "on" : ""}" data-wm-opt="${o.val}">${o.label}</button>`)
      .join("")}</div>`,
    "✖ Batal",
  );
}

function applyWm(val) {
  bunyi("stamp");
  game.wm = val;
  const stage = $("docStage"), old = stage.querySelector(".wm");
  if (old) old.remove();
  const lv = LV[game.lvl];
  if (val > 0) {
    const text = val === 1 ? "COPY" : val === 2 ? (lv.wmWrong || "MILIK PRIBADI<br>JANGAN DISEBAR") : (lv.wmText || "HANYA UNTUK<br>LOMBA AKSARA<br>12-12-2026");
    stage.insertAdjacentHTML("beforeend", `<div class="wm">${text}</div>`);
  }
  const btn = $("btnWm");
  if (btn) {
    btn.textContent = ["🏷️ Watermark", "🏷️ Watermark: COPY", "🏷️ Watermark: Umum", "🏷️ Watermark ✔"][val];
    btn.classList.toggle("on", val > 0);
  }
  $("eduPanel").classList.add("hidden");
}

$("eduBody").addEventListener("click", (e) => {
  const opt = e.target.closest("[data-wm-opt]");
  if (opt) applyWm(+opt.dataset.wmOpt);
});

// Petunjuk: membuat satu bagian berbahaya berkedip
function hint() {
  if (game.busy) return;
  const stage = $("docStage");
  // Cari bagian "wajib" yang belum ditutup; kalau tidak ada, cari bagian "sebaiknya"
  const target = stage.querySelector('.z[data-r="w"]:not(.cv)') || stage.querySelector('.z[data-r="s"]:not(.cv)');
  if (!target) {
    bunyi("hint");
    return typeLine($("docSay"), "Semua data penting sudah tertutup. Mantap!");
  }
  bunyi("hint");
  target.classList.add("hint");
  typeLine($("docSay"), "Nah, bagian yang berkedip itu berbahaya kalau terlihat!");
}
$("mascotDoc").addEventListener("click", hint);

// Menghitung hasil sensor pemain: bagian mana yang terlewat, berlebihan, dll.
function judge() {
  const isFlag = !!LV[game.lvl].flag;
  const hasil = {
    wajib: [],        // bagian "wajib" yang belum ditutup
    sebaiknya: [],    // bagian "sebaiknya" yang belum ditutup
    berlebihan: [],   // bagian yang dibutuhkan penerima tapi ikut ditutup
    salahTandai: [],  // (khusus mode bendera) pesan/izin aman yang keliru ditandai 🚩
    benar: 0,         // jumlah bagian wajib/sebaiknya yang sudah ditutup
    amanTertutup: 0   // jumlah bagian aman yang ikut ditutup (mode sensor dokumen)
  };
  $("docStage").querySelectorAll(".z").forEach((zone) => {
    const peran = zone.dataset.r, tertutup = zone.classList.contains("cv");
    if (peran === "n") { if (tertutup) hasil.berlebihan.push(zone); return; }
    if (peran === "a") {
      if (tertutup) {
        if (isFlag) hasil.salahTandai.push(zone);
        else hasil.amanTertutup++;
      }
      return;
    }
    if (tertutup) hasil.benar++;
    else if (peran === "w") hasil.wajib.push(zone);
    else hasil.sebaiknya.push(zone);
  });
  return hasil;
}

// ---------- 5. Hasil & pembahasan ----------
// Dipanggil saat pemain menekan tombol aksi (sobek, buang, posting, kirim, dll.)
function act(kind) {
  if (game.busy) return;
  game.busy = true;
  bunyi(kind === "shred" ? "shred" : kind === "throw" ? "throw" : "post");

  // Catat aksi untuk lencana
  if (kind === "shred") riwayat.sudah.shred = 1;
  if (LV[game.lvl].wm && game.wm === 3 && kind !== "shred") riwayat.sudah.wm = 1;

  const lv = LV[game.lvl], isFlag = !!lv.flag, hasil = judge();
  let ok = true, title, lines = [], pct = 0;

  // Beri tanda pada dokumen: merah = salah/terlewat, hijau = benar
  $("docStage").querySelectorAll(".z").forEach((zone) => {
    const peran = zone.dataset.r, tertutup = zone.classList.contains("cv");
    const salah = isFlag
      ? (peran === "a" ? tertutup : !tertutup)
      : (peran === "n" ? tertutup : peran !== "a" && !tertutup);
    const betul = isFlag
      ? (peran === "a" ? !tertutup : tertutup)
      : (peran === "n" ? !tertutup : peran !== "a" && tertutup);
    zone.classList.toggle("rv-bad", kind !== "shred" && salah);
    zone.classList.toggle("rv-good", betul);
  });

  // Penilaian watermark (khusus level yang punya tombol Watermark)
  if (lv.wm && kind !== "shred") {
    if (game.wm === 3) { lines.push("🏷️ Watermark tepat (tujuan spesifik + tanggal)."); }
    else if (game.wm === 2) { lines.push("🏷️ Watermark kurang spesifik (belum ada tujuan penerima & tanggal)."); }
    else if (game.wm === 1) { lines.push("🏷️ Watermark 'COPY' terlalu lemah. Tambahkan tujuan spesifik dan tanggal."); }
    else lines.push("🏷️ Belum ada watermark, jadi fotonya bisa dipakai ulang untuk hal lain.");
  }

  if (kind === "shred") {
    // Resi disobek = pilihan paling aman
    $("docStage").insertAdjacentHTML("beforeend", '<div class="resi-torn-fx"><span class="torn-l">RESI</span><span class="torn-r">SOBEK!</span></div>');
    ono($("onoDoc"), "SREEET!");
    title = "Benar! 🎉";
    lines.push("Resi disobek kecil-kecil, jadi penipu gagal membaca datamu.");
    if (hasil.wajib.length) lines.push("Tips: kalau resi mau difoto atau dibagikan, sensor dulu bagian wajibnya.");
  } else {
    // Catat jenis data yang bocor (dipakai Level Bos)
    [...hasil.wajib, ...hasil.sebaiknya].forEach((zone) => zone.dataset.k && game.leaked.add(zone.dataset.k));
    pct = Math.min(100, hasil.wajib.length * 30 + hasil.sebaiknya.length * 10 + hasil.salahTandai.length * 15);   // "profil penipu"

    if (hasil.wajib.length || hasil.salahTandai.length >= 2) {
      // Ada data wajib lolos, atau salah menandai >= 2 pesan aman di mode bendera
      ok = false;
      title = hasil.wajib.length ? "Waduh! Data Bocor 😱" : "Terlalu Banyak Salah Tandai! 😅";
      hasil.wajib.slice(0, 2).forEach((zone) => lines.push("• " + zone.dataset.l));
      if (hasil.wajib.length > 2) lines.push(`• …dan ${hasil.wajib.length - 2} data wajib lain ikut lolos.`);
      hasil.sebaiknya.slice(0, 1).forEach((zone) => lines.push("• (Sebaiknya ditutup) " + zone.dataset.l));
      hasil.salahTandai.slice(0, 2).forEach((zone) => lines.push("• (Keliru ditandai) " + (zone.dataset.l || "Pesan ini sebenarnya aman/resmi.")));
    } else if (hasil.sebaiknya.length || hasil.berlebihan.length || hasil.salahTandai.length) {
      title = "Hampir aman! ⭐";
      hasil.sebaiknya.slice(0, 2).forEach((zone) => lines.push("• " + zone.dataset.l));
      hasil.salahTandai.slice(0, 1).forEach((zone) => lines.push("• (Keliru ditandai) " + (zone.dataset.l || "Pesan ini sebenarnya aman/resmi.")));
    } else {
      title = "Sempurna! 🌟";
      lines.push("Semua data penting tertutup. Aman diposting atau dibuang!");
    }
    if (hasil.wajib.length || hasil.sebaiknya.length || hasil.salahTandai.length) lines.push("🔴 Bagian yang terlewat atau keliru ditandai merah di dokumen.");
    if (kind === "throw" && !ok) lines.push("Orang lewat memotret resi utuh di tong sampah.");
  }

  // Bagian yang dibutuhkan penerima tapi ikut ditutup = berlebihan
  game.nc = kind === "shred" ? 0 : (hasil.berlebihan.length + hasil.salahTandai.length);
  if (hasil.berlebihan.length) hasil.berlebihan.slice(0, 2).forEach((zone) => lines.push("• Terlalu berlebihan: " + zone.dataset.l));
  if (hasil.amanTertutup > 2) lines.push(`Catatan: ${hasil.amanTertutup} bagian aman ikut ditutup. Tak masalah, tapi fokuskan pada data sensitif.`);

  // Reaksi Rani + efek
  setExpr($("raniDoc"), ok ? "happy" : "shocked");
  $("raniSay").textContent = ok
    ? (isFlag ? "Mantap, jebakannya ketahuan!" : "Mantap, datanya aman!")
    : (isFlag ? "Waduh, hati-hati memeriksa pesan!" : "Gawat, datanya bocor!");
  ono($("onoDoc"), ok ? "TING!" : "AWAS!");
  if (!ok) wrongFx();
  else winFx();

  after(() => showResult(ok, title, lines, pct, lv.fact), 650);
}

// Kartu hasil di akhir tiap level
function showResult(ok, title, lines, pct, fact) {
  const lv = LV[game.lvl];

  // Level 5+ memakai kata-kata yang berbeda
  if (lv.flag) {
    title = title.replace("Waduh! Data Bocor 😱", "Kamu terkecoh! 😱");
    lines = lines.map((l) => l.replace("Semua data penting tertutup. Aman diposting atau dibuang!", "Semua pesan jebakan berhasil kamu kenali!"));
  }

  // Bintang: 3 = sempurna, 2 = aman tapi kurang rapi, 1 = data bocor
  const stars = ok && pct === 0 && !game.nc ? 3 : ok ? 2 : 1;
  riwayat.bintang[game.lvl] = stars;

  const card = $("resultCard");
  card.className = "result-card " + (ok ? "is-right" : "is-wrong");
  $("rcTitle").textContent = title + "  " + "★".repeat(stars) + "☆".repeat(3 - stars);
  $("rcLines").innerHTML = lines.map((l) => `<p>${l}</p>`).join("");
  $("rcFact").textContent = "💡 " + fact;
  $("meterFill").style.width = "0";
  $("meterPct").textContent = pct + "%";
  after(() => ($("meterFill").style.width = pct + "%"), 60);

  // Tombol Lanjut: level berikutnya, atau Level Bos kalau level terakhir
  $("rcNext").onclick = () => {
    if (game.shields <= 0) return showEnd(true);
    if (game.lvl < LV.length - 1) { game.lvl++; showScene("scene-doc"); }
    else showScene("scene-boss");
  };
}
$("btnRev").onclick = showReview;
$("btnSpy").onclick = showSpy;

// ----- Panel (jendela kecil) untuk kartu misi, Pembahasan, dan Sisi Penipu -----
function panel(html, tombol = "✖ Tutup") {
  $("eduBody").innerHTML = html;
  $("eduClose").textContent = tombol;
  $("eduPanel").classList.remove("hidden");
}
$("eduClose").onclick = () => $("eduPanel").classList.add("hidden");

// Kartu misi di awal level
function showBrief() {
  const lv = LV[game.lvl], b = lv.brief;
  panel(`<h4>📋 Misi: ${lv.tag}</h4><p>📍 <b>Situasi</b><br>${b.situasi}</p><p>👀 <b>Siapa yang melihat</b><br>${b.penonton}</p><p>✅ <b>Yang mereka butuhkan</b><br>${b.dibutuhkan}</p><p>🎯 <b>Tugasmu</b><br>${b.tugas}</p>`, "Mulai ▶");
}
$("levelTag").onclick = showBrief;   // klik judul level = lihat misi lagi

// Teks singkat sebuah bagian dokumen (untuk daftar pembahasan)
const zoneText = (zone) => zone.querySelector("svg.sig") ? "✍️ Tanda tangan" : zone.textContent.replace(/\s+/g, " ").trim().slice(0, 34);

// Pembahasan: daftar semua bagian dokumen, benar atau terlewat
function showReview() {
  const isFlag = !!LV[game.lvl].flag;
  const namaPeran = { w: "Wajib ditutup", s: "Sebaiknya ditutup", a: "Aman", n: "Dibutuhkan penerima" };
  const rows = [...$("docStage").querySelectorAll(".z")].map((zone) => {
    const peran = zone.dataset.r, tertutup = zone.classList.contains("cv");
    const tanda = peran === "a" ? (isFlag ? (tertutup ? "❌" : "✅") : "➖") : peran === "n" ? (tertutup ? "⚠️" : "✅") : tertutup ? "✅" : "❌";
    const alasan = peran === "a"
      ? (isFlag ? ((tertutup ? "Keliru ditandai. " : "Tepat dibiarkan. ") + (zone.dataset.l || "Pesan ini aman/resmi.")) : "Aman dibiarkan, tidak bisa disalahgunakan.")
      : peran === "n" ? (tertutup ? "Terlalu berlebihan. " : "Tepat dibiarkan. ") + zone.dataset.l
      : zone.dataset.l;
    const label = isFlag ? (peran === "a" ? "Aman / Asli" : "Jebakan / Berbahaya") : namaPeran[peran];
    return `<p>${tanda} <b>${zoneText(zone)}</b><br><small>${label}: ${alasan}</small></p>`;
  }).join("");
  panel(`<h4>🔍 Pembahasan ${LV[game.lvl].tag}</h4><small>✅ benar · ❌ terlewat / keliru · ➖ tidak perlu</small>${rows}`);
}

// Sisi Penipu: apa yang berhasil dicuri penipu dari bagian yang belum ditutup
function showSpy() {
  riwayat.sudah.spy = 1;
  const terbuka = [...$("docStage").querySelectorAll(".z")].filter((zone) => !["a", "n"].includes(zone.dataset.r) && !zone.classList.contains("cv"));
  const cari = (jenis) => terbuka.filter((zone) => zone.dataset.k === jenis).map(zoneText)[0];

  const cerita = [];
  if (cari("nama") && cari("alamat")) cerita.push(`📞 Penipu menelepon: “Halo Kak ${cari("nama")}, paketmu ke ${cari("alamat")} gagal dikirim…” Terdengar sangat meyakinkan!`);
  if (terbuka.some((zone) => zone.dataset.k === "nik")) cerita.push("💸 NIK dipakai mengajukan pinjol atas namamu.");
  if (cari("telp")) cerita.push("📱 Nomormu masuk daftar spam dan telepon penipuan.");
  if (terbuka.length && !cerita.length) cerita.push("🧩 Potongan data kecil ini dijual atau digabung dengan data lain. Itulah social engineering.");
  if (!terbuka.length) cerita.push("🎉 Penipu pulang dengan tangan kosong. Kerja bagus!");

  panel(`<h4>🕵️ Sisi Penipu</h4><b>Yang berhasil dicuri:</b>${terbuka.length ? terbuka.map((zone) => `<p>🔓 ${zoneText(zone)}</p>`).join("") : "<p>Tidak ada.</p>"}<b>Rencana serangan:</b>${cerita.map((c) => `<p>${c}</p>`).join("")}`);
}

// ---------- 6. Level Bos: telepon penipu ----------
function startBoss() {
  const hasNama = game.leaked.has("nama");
  const hasAlamat = game.leaked.has("alamat");
  const hasTelp = game.leaked.has("telp");
  const hasNik = game.leaked.has("nik");
  const bocorLabel = [
    hasNama && "nama",
    hasAlamat && "alamat",
    hasTelp && "no. HP",
    hasNik && "NIK",
  ].filter(Boolean);
  const knows = bocorLabel.length >= 2 || hasNik || (hasNama && hasAlamat);
  game.knows = knows;
  setTimeout(() => bunyi("ring"), 300);   // telepon berdering

  $("bossFb").classList.add("hidden");
  const sapaan = hasNama ? `Halo Kak ${displayName()}!` : "Halo Kak!";
  const infoAlamat = hasAlamat
    ? " Paket COD Rp241.300 ke Jl. Mawar No. 12 gagal dikirim."
    : " Ada paket COD Rp241.300 atas nama Anda.";
  const infoNik = hasNik ? " Data NIK 1271****0003 Anda juga terdata untuk verifikasi." : "";
  $("bossSay").textContent = `“${sapaan}${infoAlamat}${infoNik} Sebutkan kode OTP sekarang untuk konfirmasi!”`;

  const know = $("bossKnow");
  know.className = "know" + (knows ? " bad" : "");
  know.textContent = knows
    ? `⚠️ Penipu mengantongi data (${bocorLabel.join(", ")}) karena bocor di level sebelumnya. Dia jadi terdengar meyakinkan!`
    : bocorLabel.length
      ? `ℹ️ Penipu baru tahu sedikit (${bocorLabel.join(", ")}), belum cukup untuk menyamar penuh.`
      : "✅ Penipu hanya menebak-nebak karena datamu tadi aman.";
  setExpr($("raniBoss"), knows ? "shocked" : "confused");

  $("bossOpts").classList.remove("hidden");
  $("bossOpts").innerHTML = [
    ["otp", "🔢", "Kirim kode OTP-nya", "btn-coral"],
    ["ask", "❓", "Sebutkan dulu nama & alamat saya", "btn-yellow"],
    ["hang", "📵", "Tutup telepon, cek di aplikasi resmi", "btn-mint"],
  ].map((a) => `<button class="btn-3d ${a[3]}" data-b="${a[0]}"><span>${a[1]}</span><span>${a[2]}</span></button>`).join("");
}

$("bossOpts").addEventListener("click", (e) => {
  const button = e.target.closest("[data-b]");
  if (!button || game.busy) return;
  game.busy = true;
  let ok, title, desc;

  if (button.dataset.b === "hang") {            // pilihan terbaik
    bunyi("hangup");
    ok = true; title = "Hebat! 🛡️"; desc = "Kurir asli tidak pernah meminta OTP. Selalu cek lewat aplikasi resmi.";
    winFx();
  } else if (button.dataset.b === "ask") {      // menguji penipu
    if (game.leaked.has("nama") && game.leaked.has("alamat")) {
      ok = false; title = "Jebakan! 😱"; desc = "Dia menjawab benar karena nama & alamatmu bocor tadi, lalu kamu jadi percaya. Rugi!";
    } else if (game.knows) {
      ok = false; title = "Tetap Berbahaya! ⚠️"; desc = "Dia menyebut sebagian datamu yang bocor untuk menekanmu agar percaya. Jangan ladeni—langsung tutup telepon!";
    } else {
      ok = true; title = "Lumayan! 👍"; desc = "Dia gagal menebak lengkap. Tapi cara teraman tetap langsung menutup telepon."; winFx();
    }
  } else {                                      // memberikan OTP = salah
    ok = false; title = "OTP bocor! 🚨"; desc = "OTP dipakai untuk membobol akunmu. Jangan pernah membagikan OTP ke siapa pun.";
  }
  if (!ok) wrongFx();

  $("bossOpts").classList.add("hidden");
  const feedback = $("bossFb");
  feedback.classList.remove("hidden", "is-right", "is-wrong");
  feedback.classList.add(ok ? "is-right" : "is-wrong");
  $("bossFbT").textContent = title;
  $("bossFbD").textContent = desc;
  setExpr($("raniBoss"), ok ? "happy" : "shocked");
});
$("bossNext").addEventListener("click", () => showEnd(game.shields <= 0));

// ---------- 7. Layar akhir, lencana & kuis ----------
// Lencana: dapat = fungsi yang mengembalikan true kalau lencana itu didapat
const BADGES = [
  { ikon: "🛡️", nama: "Anti Bocor", dapat: (over) => !over && game.shields === 4 },
  { ikon: "✂️", nama: "Tukang Sobek", dapat: () => riwayat.sudah.shred },
  { ikon: "🏷️", nama: "Ahli Watermark", dapat: () => riwayat.sudah.wm },
  { ikon: "🕵️", nama: "Detektif Data", dapat: () => riwayat.sudah.spy },
  { ikon: "🎓", nama: "Juara Kuis", dapat: () => riwayat.kuis >= QZ.length - 1 },
  { ikon: "🚩", nama: "Pemburu Phishing", dapat: () => riwayat.bintang[4] === 3 },
  { ikon: "📲", nama: "Anti APK & Izin Jahat", dapat: () => riwayat.bintang[5] === 3 && riwayat.bintang[6] === 3 },
  { ikon: "🌟", nama: "Perfeksionis", dapat: () => LV.every((_, i) => riwayat.bintang[i] === 3) },
];

// over = true kalau game over (perisai habis)
function showEnd(over) {
  // Setelah Level Bos, pemain mengerjakan kuis dulu sebelum layar akhir
  if (!over && !game.quizDone) return startQuiz();

  showScene("scene-end");
  const s = game.shields;
  const rank = over ? "Perlu belajar lagi 📚" : s === 4 ? "Penjaga Data Emas 🥇" : s >= 2 ? "Penjaga Data Perak 🥈" : "Penjaga Data Pemula 🥉";
  const namaAkhir = (store.nick || "").trim();
  $("endTitle").textContent = over
    ? (namaAkhir ? `Game Over, ${namaAkhir}! Skor Privasi habis` : "Game Over! Skor Privasi habis")
    : (namaAkhir ? `Misi Selesai, ${namaAkhir}!` : "Misi Selesai!");
  setExpr($("raniEnd"), over ? "shocked" : "happy");
  $("endStats").textContent = `${rank} · Perisai ${s}/4 · Data bocor: ${game.leaked.size} jenis`;
  $("endTips").innerHTML = [
    "Blur atau hitamkan data sebelum posting.",
    "Sobek resi kecil-kecil sebelum dibuang.",
    "Minta izin sebelum membagikan data atau wajah orang lain.",
    "Tampilkan KTP seperlunya (4 digit akhir NIK) dan beri watermark tujuan & tanggal.",
    "Jangan instal file .apk dari chat dan tolak izin aplikasi yang tidak masuk akal.",
    "Jangan pernah membagikan OTP, meski si penelepon tahu namamu.",
  ].map((t) => `<li>${t}</li>`).join("");

  // Simpan lencana baru
  const baru = BADGES.filter((b) => b.dapat(over) && !edu.badges.includes(b.nama));
  baru.forEach((b) => edu.badges.push(b.nama));
  saveEdu();

  // Tampilkan bintang, lencana, dan skor kuis
  const bintangPerLevel = LV.map((_, i) => `L${i + 1} ${"★".repeat(riwayat.bintang[i] || 0)}${"☆".repeat(3 - (riwayat.bintang[i] || 0))}`).join(" · ");
  const lencana = BADGES.map((b) => `<span class="badge ${edu.badges.includes(b.nama) ? "on" : ""}" title="${b.nama}">${b.ikon}${baru.includes(b) ? " Baru!" : ""}</span>`).join("");
  $("eduEnd").innerHTML = `<b>Bintang:</b> ${bintangPerLevel}<br><b>Lencana (${edu.badges.length}/${BADGES.length}):</b> ${lencana}` +
    (riwayat.kuis >= 0 ? `<br><b>Kuis:</b> ${riwayat.kuis}/${QZ.length} benar` : "");
}

// Main lagi: kembalikan semuanya ke awal
function resetAll() {
  game.shields = 4; game.lvl = 0; game.leaked = new Set();
  game.quizDone = false;
  riwayat = { bintang: {}, sudah: {}, kuis: -1 };
  document.querySelectorAll(".shield-pip").forEach((p) => { p.classList.remove("broken", "cracking"); p.classList.add("active"); });
  showScene("scene-0");
}

// ----- Kuis kilat -----
function startQuiz() {
  game.quizDone = true; game.q = 0; riwayat.kuis = 0;
  showScene("scene-quiz");
  renderQ();
}
function renderQ() {
  const soal = QZ[game.q];
  $("quizBox").innerHTML = `<h2>🎓 Kuis Kilat ${game.q + 1}/${QZ.length}</h2><p style="margin:8px 0">${soal.tanya}</p>` +
    soal.pilihan.map((p, i) => `<button class="btn-3d btn-yellow qo" data-i="${i}" style="margin-top:6px;font-size:13px">${p}</button>`).join("") +
    '<div id="qfb"></div>';
}
$("quizBox").addEventListener("click", (e) => {
  const pilihan = e.target.closest(".qo"), lanjut = e.target.closest("#qNext");

  // Tombol Lanjut / Selesai
  if (lanjut) {
    if (++game.q < QZ.length) renderQ();
    else { game.quizDone = true; showEnd(false); }
    return;
  }
  if (!pilihan || $("qfb").innerHTML) return;   // abaikan kalau soal ini sudah dijawab

  const soal = QZ[game.q], benar = +pilihan.dataset.i === soal.benar;
  // Warnai pilihan: hijau = jawaban benar, merah = lainnya
  document.querySelectorAll(".qo").forEach((p) => p.classList.replace("btn-yellow", +p.dataset.i === soal.benar ? "btn-mint" : "btn-coral"));
  if (benar) { riwayat.kuis++; winFx(); } else bunyi("wrong");
  $("qfb").innerHTML = `<p style="margin-top:8px"><b>${benar ? "Benar! 🎉" : "Kurang tepat 😅"}</b><br><small>${soal.penjelasan}</small></p><button class="btn-3d btn-yellow btn-sm" id="qNext" style="margin:6px 0 0 auto;display:flex">${game.q + 1 < QZ.length ? "Lanjut ▶" : "Selesai 🏁"}</button>`;
});

// ---------- 8. Main lagi ----------
$("btnAgain").addEventListener("click", resetAll);

// ---------- 9. Tombol demo & mode landscape ----------
// Tombol Lewati (⏭): langsung selesaikan animasi/teks yang sedang berjalan
$("btnSkip").addEventListener("click", () => {
  clearTimers();
  if (game.activeEl && game.activeText) game.activeEl.textContent = game.activeText;
  if (game.scene === "scene-0") { $("bubbleKurir").classList.add("show"); $("textKurir").textContent = kurirText(); }
});

// Kunci / buka tahap secara bertahap di navigasi bawah
function stageOf(tujuan) {
  if (tujuan === "0" || tujuan === "reset") return 0;
  if (tujuan === "boss") return LV.length + 1;
  if (tujuan === "quiz") return LV.length + 2;
  return +tujuan;
}
function unlockStage(stage) {
  if (stage > edu.unlocked) { edu.unlocked = stage; saveEdu(); }
}
function syncDock() {
  document.querySelectorAll("[data-go]").forEach((b) => {
    const tujuan = b.dataset.go;
    if (!b.dataset.label) b.dataset.label = b.textContent;
    const stage = stageOf(tujuan);
    const locked = !isDemoMode && tujuan !== "reset" && stage > edu.unlocked;
    const active =
      (game.scene === "scene-0" && tujuan === "0") ||
      (game.scene === "scene-doc" && +tujuan === game.lvl + 1) ||
      (game.scene === "scene-boss" && tujuan === "boss") ||
      (game.scene === "scene-quiz" && tujuan === "quiz");
    b.classList.toggle("locked", locked);
    b.classList.toggle("active", active);
    b.setAttribute("aria-disabled", String(locked));
    b.title = locked ? "Selesaikan tahap sebelumnya untuk membuka" : "";
    b.textContent = locked ? "🔒 " + b.dataset.label : b.dataset.label;
  });
}

// Tombol pilih adegan di bawah game (Pembuka, Lv 1-7, Kuis, Bos, Reset)
document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => {
  const tujuan = b.dataset.go;
  if (tujuan === "reset") return resetAll();
  if (!isDemoMode && stageOf(tujuan) > edu.unlocked) {
    bunyi("wrong");
    b.classList.remove("wiggle"); void b.offsetWidth; b.classList.add("wiggle");
    return;
  }
  if (tujuan === "0") return showScene("scene-0");
  if (tujuan === "boss") return showScene("scene-boss");
  if (tujuan === "quiz") return startQuiz();
  game.lvl = +tujuan - 1;   // "1" -> Level 1 (nomor 0), dst.
  showScene("scene-doc");
}));

// Mode landscape: otomatis di layar lebar (laptop), bisa diganti lewat tombol.
// Tampilan landscape diatur oleh class "land" di style.css.
const LAND_KEY = "awasdata.land";
const landPref = () => { try { return localStorage.getItem(LAND_KEY); } catch { return null; } };
const isLand = () => innerWidth > 440 && (landPref() === "1" || (landPref() === null && innerWidth >= 900 && innerWidth > innerHeight));

function applyLayout() {
  const land = isLand(), width = land ? 960 : 390, height = land ? 540 : 844;
  $("gameViewport").classList.toggle("land", land);
  // zoom = perkecil game kalau layar tidak cukup besar (di HP tidak di-zoom)
  $("gameViewport").style.zoom = innerWidth <= 440 ? "" : Math.min(1, (innerHeight - 90) / (height + 8), (innerWidth - 24) / (width + 8));
  $("btnLand").textContent = land ? "📱 Portrait" : "🖥️ Landscape";
}
$("btnLand").onclick = () => {
  try { localStorage.setItem(LAND_KEY, isLand() ? "0" : "1"); } catch {}
  applyLayout();
};
addEventListener("resize", applyLayout);

// ---------- 10. Mulai game ----------
mountAll();                  // pasang semua gambar karakter
syncNickUI();
showScene("scene-0");        // mulai dari adegan pembuka
applyLayout();               // atur portrait / landscape
if (!store.nickAsked && !isDemoMode) openNickModal();
