// ================== AWAS DATA! — logika game ==================
const $ = (id) => document.getElementById(id);
const SAVE_KEY = "awasdata.v1";

// ---------- Data toko (koin dipakai untuk desain pemain) ----------
const SHOP = [
  {
    id: "c0",
    t: "char",
    n: "Rani Ceria",
    f: "assets/rani-cartoon.svg",
    p: 0,
    nama: "Rani Aulia",
    jk: "PEREMPUAN",
    ttd: "Rani A.",
    ico: "👩‍🎓",
  },
  {
    id: "c1",
    t: "char",
    n: "Dina Lincah",
    f: "assets/rani-pendek.svg",
    p: 60,
    nama: "Dina Lestari",
    jk: "PEREMPUAN",
    ttd: "Dina L.",
    ico: "👩‍🎓",
  },
  {
    id: "c2",
    t: "char",
    n: "Sari Anggun",
    f: "assets/rani-panjang.svg",
    p: 60,
    nama: "Sari Wulandari",
    jk: "PEREMPUAN",
    ttd: "Sari W.",
    ico: "👩‍🎓",
  },
  {
    id: "c3",
    t: "char",
    n: "Bagas Tangguh",
    f: "assets/cowok.svg",
    p: 60,
    nama: "Bagas Pratama",
    jk: "LAKI-LAKI",
    ttd: "Bagas P.",
    ico: "👨‍🎓",
  },
  { id: "s0", t: "shirt", n: "Kuning", v: "#FFC93C", p: 0 },
  { id: "s1", t: "shirt", n: "Merah", v: "#FF6B6B", p: 30 },
  { id: "s2", t: "shirt", n: "Ungu", v: "#A78BFA", p: 30 },
  { id: "s3", t: "shirt", n: "Tosca", v: "#2EC4B6", p: 40 },
  { id: "h0", t: "hair", n: "Ungu tua", v: "#3D314A", p: 0 },
  { id: "h1", t: "hair", n: "Cokelat", v: "#7B4B2A", p: 20 },
  { id: "h2", t: "hair", n: "Pirang", v: "#E9B949", p: 40 },
  { id: "h3", t: "hair", n: "Pink", v: "#F472B6", p: 60 },
  { id: "a0", t: "acc", n: "Polos", v: "", p: 0 },
  { id: "a1", t: "acc", n: "Topi", v: "🧢", y: "6%", p: 50 },
  { id: "a2", t: "acc", n: "Kacamata", v: "🕶️", y: "26%", p: 50 },
  { id: "a3", t: "acc", n: "Mahkota", v: "👑", y: "5%", p: 100 },
];
const GROUP = {
  char: "Karakter",
  shirt: "Baju",
  hair: "Rambut",
  acc: "Aksesori",
};

let saved = null;
try {
  saved = JSON.parse(localStorage.getItem(SAVE_KEY));
} catch {}
const store = saved || {
  coins: 0,
  owned: ["s0", "h0", "a0"],
  eq: { char: "c0", shirt: "s0", hair: "h0", acc: "a0" },
};
store.eq.char = store.eq.char || "c0";
if (!store.owned.includes("c0")) store.owned.push("c0");
const persist = () => {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ coins: game.coins, owned: store.owned, eq: store.eq }),
    );
  } catch {}
};

const game = {
  shields: 4,
  coins: store.coins || 0,
  run: 0,
  lvl: 0,
  tool: "ink",
  leaked: new Set(),
  busy: false,
  timers: [],
  typeTimer: null,
  activeEl: null,
  activeText: "",
  scene: "scene-0",
};

// ---------- Utilitas dasar (dari prototipe) ----------
const eq = (id) => SHOP.find((x) => x.id === store.eq[id]);
const P = () => eq("char");
function mountRig(el) {
  const a = el.dataset.asset;
  let s = a.includes("rani") ? SVG[eq("char").f] : SVG[a];
  const isRani = a.includes("rani");
  if (isRani) {
    el.classList.add("rani-rig");
    s = s
      .split("#FFC93C")
      .join(eq("shirt").v)
      .split("#3D314A")
      .join(eq("hair").v);
  }
  el.innerHTML = s;
  if (isRani && eq("acc").v) {
    const sp = document.createElement("span");
    sp.className = "acc";
    sp.textContent = eq("acc").v;
    sp.style.top = eq("acc").y;
    el.appendChild(sp);
  }
}
const mountAll = () =>
  document.querySelectorAll(".svg-rig[data-asset]").forEach(mountRig);
const mountRani = () =>
  document.querySelectorAll(".rani-rig").forEach(mountRig);
const setExpr = (el, m) => {
  el.className =
    el.className.replace(/expr-mode-\w+/g, "").trim() + " expr-mode-" + m;
};

function after(fn, ms) {
  const id = setTimeout(fn, ms);
  game.timers.push(id);
  return id;
}
function clearTimers() {
  game.timers.forEach(clearTimeout);
  game.timers = [];
  if (game.typeTimer) {
    clearInterval(game.typeTimer);
    game.typeTimer = null;
  }
}
function typeLine(el, text, speed = 22) {
  if (!el) return;
  if (game.typeTimer) clearInterval(game.typeTimer);
  game.activeEl = el;
  game.activeText = text;
  el.textContent = "";
  let i = 0;
  game.typeTimer = setInterval(() => {
    el.textContent = text.slice(0, ++i);
    if (i >= text.length) {
      clearInterval(game.typeTimer);
      game.typeTimer = null;
    }
  }, speed);
}
function setCoins(n) {
  game.coins = n;
  $("coinCount").textContent = n;
  persist();
}
function winFx(bonus) {
  game.run += bonus;
  setCoins(game.coins + bonus);
  const pill = $("coinPill");
  pill.classList.remove("jump");
  void pill.offsetWidth;
  pill.classList.add("jump");
  const layer = $("confettiLayer"),
    icons = ["⭐", "✨", "🪙", "🎉", "🌟"];
  for (let i = 0; i < 18; i++) {
    const p = document.createElement("span");
    p.className = "confetti-piece";
    p.textContent = icons[i % 5];
    p.style.left = `${10 + Math.random() * 80}%`;
    p.style.top = `${15 + Math.random() * 25}%`;
    p.style.animationDelay = `${Math.random() * 0.25}s`;
    layer.appendChild(p);
    after(() => p.remove(), 1450);
  }
}
function wrongFx() {
  const v = $("gameViewport"),
    f = $("redFlash");
  v.classList.remove("screen-shake");
  f.classList.remove("flash");
  void v.offsetWidth;
  v.classList.add("screen-shake");
  f.classList.add("flash");
  if (game.shields > 0) {
    game.shields--;
    const pip = document.querySelector(`[data-shield="${game.shields}"]`);
    if (pip) {
      pip.classList.remove("active");
      pip.classList.add("cracking");
    }
  }
}
function ono(el, label) {
  el.textContent = label;
  el.classList.remove("pop");
  void el.offsetWidth;
  el.classList.add("pop");
}

function showScene(id) {
  clearTimers();
  document
    .querySelectorAll(".scene")
    .forEach((s) => s.classList.remove("active"));
  $(id).classList.add("active");
  game.scene = id;
  game.busy = false;
  if (id === "scene-0") startScene0();
  if (id === "scene-doc") renderLevel();
  if (id === "scene-boss") startBoss();
}

// ---------- Adegan 0: pembuka ----------
function startScene0() {
  const k = $("rigKurir0"),
    r = $("rigRani0"),
    tok = $("onoTok"),
    b = $("bubbleKurir");
  k.classList.remove("anim-walk", "anim-knock", "anim-nod");
  r.classList.remove("anim-wave");
  tok.classList.remove("pop");
  b.classList.remove("show");
  $("textKurir").textContent = "";
  void k.offsetWidth;
  k.classList.add("anim-walk");
  after(() => {
    k.classList.add("anim-knock");
    ono(tok, "TOK TOK!");
  }, 700);
  after(() => {
    k.classList.add("anim-nod");
    r.classList.add("anim-wave");
    b.classList.add("show");
    typeLine($("textKurir"), "Paketmu sampai! Apa yang kamu lakukan?");
  }, 1450);
}
$("btnTerimaPaket").addEventListener("click", () => {
  winFx(10);
  after(() => {
    game.lvl = 0;
    showScene("scene-doc");
  }, 450);
});

// ---------- Dokumen level: Z() = bagian yang bisa disensor ----------
// r: w = wajib disensor, s = sebaiknya disensor, a = aman (tak perlu). k = jenis data untuk Level Bos.
const Z = (id, r, k, leak, html) =>
  `<span class="z" data-id="${id}" data-r="${r}" data-k="${k}" data-l="${leak}">${html}</span>`;
const BC = '<i class="bar"></i>';

const RESI = () => `<div class="paper">
  <div class="row" style="align-items:center"><div class="logo">📦 PaketKilat</div><div style="text-align:right;font-size:9px">EXPRESS</div></div>
  ${Z("bar", "w", "", "Nomor resi dipakai untuk melacak dan mengalihkan paketmu.", BC + "<small>001563523937</small>")}
  <div class="cod">${Z("cod", "s", "", "Nominal COD dipakai penipu agar modus 'paket COD' terasa meyakinkan.", "COD : Rp 241.300")}</div>
  <div class="box">Jenis layanan: ${Z("svc", "a", "", "", "<b>REGULER</b>")} &nbsp; ${Z("wt", "a", "", "", "Berat 300 gr · Qty 1 · Asuransi Rp 0")}</div>
  <div class="box"><span class="lbl">Isi paket</span>${Z("isi", "s", "", "Isi paket membuka kebiasaan belanja dan barang berharga milikmu.", "Pajangan Rumah Kita")}</div>
  <div class="row">
    <div class="box"><span class="lbl">Penerima</span>${Z("nm", "w", "nama", "Namamu dipakai penipu supaya telepon palsunya terdengar meyakinkan.", "<b>" + P().nama + "</b>")}<br>${Z("al", "w", "alamat", "Alamatmu dipakai untuk kurir palsu dan paket COD fiktif.", "Jl. Mawar No. 12, Kec. Medan Baru, Sumatera Utara")}<br>${Z("tp", "w", "telp", "Nomormu dibanjiri telepon dan SMS penipuan.", "0812-3456-7890")}</div>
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
const SIGN = () =>
  `<svg class="sig" viewBox="0 0 84 36" width="78" height="34"><text x="3" y="22" font-family="'Brush Script MT','Segoe Script','Lucida Handwriting',cursive" font-size="21" font-style="italic" fill="#1f3a8a">${P().ttd.split(" ")[0]}</text><path d="M30 8C40 0 52 4 46 14S60 6 78 5" fill="none" stroke="#1f3a8a" stroke-width="1.8" stroke-linecap="round"/><path d="M2 30C18 24 32 34 48 27S70 22 82 26" fill="none" stroke="#1f3a8a" stroke-width="2" stroke-linecap="round"/></svg>`;
const KTP =
  () => `<div class="ktp"><div class="stars t">${stars}</div><div class="stars b">${stars}</div>
  <h4>PROVINSI SUMATERA UTARA<br>KOTA MEDAN</h4>
  <div class="nik">NIK : ${Z("n1", "w", "nik", "NIK-mu dipakai mengajukan pinjol Rp5.000.000 atas namamu!", "1271")} ${Z("n2", "w", "nik", "NIK-mu dipakai mengajukan pinjol Rp5.000.000 atas namamu!", "0145")} ${Z("n3", "w", "nik", "NIK-mu dipakai mengajukan pinjol Rp5.000.000 atas namamu!", "0905")} ${Z("n4", "a", "", "", "0003")}</div>
  <div class="ktp-body">
    <div class="ktp-f">
      Nama : ${Z("kn", "n", "nama", "Panitia perlu nama untuk mencocokkan dengan data pendaftaran lomba.", P().nama.toUpperCase())}<br>
      TTL : ${Z("tl", "s", "", "Tanggal lahir sering dipakai sebagai pertanyaan keamanan akun.", "MEDAN, 05-09-2005")}<br>
      ${Z("jk", "a", "", "", P().jk + " · Gol. Darah O")}<br>
      Alamat : ${Z("ka", "w", "alamat", "Alamat rumahmu dipakai untuk penipuan dan pengiriman fiktif.", "JL. MAWAR NO. 12, RT 03/RW 05, MEDAN BARU")}<br>
      ${Z("ag", "a", "", "", "Islam · Belum Kawin · Mahasiswa · WNI")}<br>
      Berlaku : ${Z("bl", "a", "", "", "SEUMUR HIDUP")}
    </div>
    <div>
      <div class="ktp-photo">${Z("ft", "s", "", "Foto wajah dipakai membuat akun palsu atau menembus verifikasi wajah.", P().ico)}</div>
      <div class="signbox"><span class="lbl">✍️ Tanda tangan</span><div class="sign">${Z("ttd", "w", "", "Tanda tangan bisa dipalsukan di dokumen lain.", SIGN())}</div></div>
    </div>
  </div></div>`;

const LV = [
  {
    tag: "Level 1 · Resi Paket",
    say: "Sensor dulu data di resi (ketuk bagiannya), lalu pilih aksimu!",
    html: RESI,
    acts: [
      ["shred", "✂️", "Sobek & Buang", "btn-mint"],
      ["throw", "🗑️", "Buang Utuh", "btn-yellow"],
      ["post", "📸", "Posting Foto", "btn-coral"],
    ],
    fact: "UU No. 27 Tahun 2022 melindungi data pribadi, termasuk data kecil yang bila digabung bisa mengenali seseorang.",
  },
  {
    tag: "Level 2 · Tiket & Chat",
    say: "Mau posting story konser! Cari data tersembunyi dulu, ya!",
    html: TIKET,
    acts: [["post", "📸", "Posting Story!", "btn-coral"]],
    fact: "Minta izin dulu sebelum memposting wajah atau data orang lain. Data yang sudah tersebar tidak bisa ditarik kembali.",
  },
  {
    tag: "Level 3 · Dokumen KTP",
    say: "Panitia lomba minta foto KTP. Tampilkan seperlunya saja!",
    html: KTP,
    wm: true,
    acts: [["post", "📤", "Kirim ke Panitia", "btn-coral"]],
    fact: "Cukup tampilkan 4 digit terakhir NIK, dan beri watermark tujuan (misal 'Hanya untuk lomba X') sebelum mengirim.",
  },
];

// ---------- Mesin level ----------
function renderLevel() {
  const lv = LV[game.lvl];
  $("levelTag").textContent = lv.tag;
  game.wm = 0;
  $("docStage").innerHTML = lv.html();
  $("resultCard").classList.add("hidden");
  setExpr($("raniDoc"), "confused");
  typeLine($("docSay"), lv.say);
  $("raniSay").textContent =
    game.lvl === 0
      ? "Resi ini masih nempel di dus!"
      : "Hmm, mana yang rahasia ya?";
  $("docControls").innerHTML = `<div class="tool-row">
      <button class="tool ${game.tool === "ink" ? "on" : ""}" data-t="ink">⬛ Spidol</button>
      <button class="tool ${game.tool === "blur" ? "on" : ""}" data-t="blur">🌫️ Blur</button>
      ${lv.wm ? '<button class="tool" id="btnWm">🏷️ Watermark</button>' : ""}
      <button class="tool" id="btnHint">💡 5🪙</button></div>
    <div class="act-row">${lv.acts.map((a) => `<button class="btn-3d ${a[3]}" data-act="${a[0]}"><span>${a[1]}</span><span>${a[2]}</span></button>`).join("")}</div>`;
}
$("docStage").addEventListener("click", (e) => {
  const z = e.target.closest(".z");
  if (!z || game.busy) return;
  z.classList.remove("hint");
  const on = z.classList.toggle("cv");
  z.classList.toggle("blur", on && game.tool === "blur");
  if (on) ono($("onoDoc"), "SREEET!");
});
$("docControls").addEventListener("click", (e) => {
  const t = e.target.closest(".tool"),
    a = e.target.closest("[data-act]");
  if (a) return act(a.dataset.act);
  if (!t) return;
  if (t.id === "btnHint") return hint();
  if (t.id === "btnWm") return cycleWm(t);
  game.tool = t.dataset.t;
  document
    .querySelectorAll(".tool[data-t]")
    .forEach((b) => b.classList.toggle("on", b.dataset.t === game.tool));
});
function cycleWm(btn) {
  game.wm = (game.wm + 1) % 3;
  const st = $("docStage");
  const old = st.querySelector(".wm");
  if (old) old.remove();
  if (game.wm)
    st.insertAdjacentHTML(
      "beforeend",
      `<div class="wm">${game.wm === 1 ? "COPY" : LV[game.lvl].wmText || "HANYA UNTUK<br>LOMBA AKSARA<br>12-12-2026"}</div>`,
    );
  btn.textContent = ["🏷️ Watermark", "🏷️ Watermark: COPY", "🏷️ Watermark ✔"][
    game.wm
  ];
  btn.classList.toggle("on", game.wm > 0);
}
function hint() {
  if (game.busy) return;
  const z =
    [...$("docStage").querySelectorAll('.z[data-r="w"]:not(.cv)')][0] ||
    [...$("docStage").querySelectorAll('.z[data-r="s"]:not(.cv)')][0];
  if (game.coins < 5)
    return typeLine(
      $("docSay"),
      "Koinmu belum cukup untuk petunjuk. Kumpulkan dulu, ya!",
    );
  if (!z)
    return typeLine($("docSay"), "Semua data penting sudah tertutup. Mantap!");
  setCoins(game.coins - 5);
  z.classList.add("hint");
  typeLine(
    $("docSay"),
    "Nah, bagian yang berkedip itu berbahaya kalau terlihat!",
  );
}
$("mascotDoc").addEventListener("click", hint);

function judge() {
  const o = { w: [], s: [], nc: [], good: 0, over: 0 };
  $("docStage")
    .querySelectorAll(".z")
    .forEach((z) => {
      const r = z.dataset.r,
        c = z.classList.contains("cv");
      if (r === "n") {
        if (c) o.nc.push(z);
        return;
      }
      if (r === "a") {
        if (c) o.over++;
        return;
      }
      if (c) o.good++;
      else o[r].push(z);
    });
  return o;
}
function act(kind) {
  if (game.busy) return;
  game.busy = true;
  const lv = LV[game.lvl],
    rani = $("raniDoc"),
    o = judge();
  let ok = true,
    title,
    lines = [],
    gain = o.good * 5,
    pct = 0;
  $("docStage")
    .querySelectorAll(".z")
    .forEach((z) => {
      const r = z.dataset.r,
        c = z.classList.contains("cv");
      z.classList.toggle(
        "rv-bad",
        kind !== "shred" && (r === "n" ? c : r !== "a" && !c),
      );
      z.classList.toggle("rv-good", r === "n" ? !c : r !== "a" && c);
    });
  if (lv.wm && kind !== "shred") {
    if (game.wm === 2) {
      gain += 15;
      lines.push("🏷️ Watermark tepat (tujuan + tanggal): +15 koin.");
    } else if (game.wm === 1) {
      gain += 3;
      lines.push(
        "🏷️ Watermark 'COPY' terlalu lemah. Tambahkan tujuan dan tanggal.",
      );
    } else
      lines.push(
        "🏷️ Belum ada watermark, jadi fotonya bisa dipakai ulang untuk hal lain.",
      );
  }

  if (kind === "shred") {
    $("docStage").insertAdjacentHTML(
      "beforeend",
      '<div class="resi-torn-fx"><span class="torn-l">RESI</span><span class="torn-r">SOBEK!</span></div>',
    );
    ono($("onoDoc"), "SREEET!");
    gain += 20;
    title = `Benar! +${gain} Koin 🎉`;
    lines.push("Resi disobek kecil-kecil, jadi penipu gagal membaca datamu.");
    if (o.w.length)
      lines.push(
        "Tips: kalau resi mau difoto atau dibagikan, sensor dulu bagian wajibnya.",
      );
  } else {
    [...o.w, ...o.s].forEach(
      (z) => z.dataset.k && game.leaked.add(z.dataset.k),
    );
    pct = Math.min(100, o.w.length * 30 + o.s.length * 10);
    if (o.w.length) {
      ok = false;
      title = "Waduh! Data Bocor 😱";
      o.w.slice(0, 2).forEach((z) => lines.push("• " + z.dataset.l));
      if (o.w.length > 2)
        lines.push(`• …dan ${o.w.length - 2} data wajib lain ikut lolos.`);
      o.s
        .slice(0, 1)
        .forEach((z) => lines.push("• (Sebaiknya ditutup) " + z.dataset.l));
      gain = Math.floor(gain / 2);
    } else if (o.s.length || o.nc.length) {
      title = `Hampir aman! +${gain} Koin ⭐`;
      o.s.slice(0, 2).forEach((z) => lines.push("• " + z.dataset.l));
    } else {
      gain += 20;
      title = `Sempurna! +${gain} Koin 🌟`;
      lines.push("Semua data penting tertutup. Aman diposting atau dibuang!");
    }
    if (kind !== "shred" && (o.w.length || o.s.length))
      lines.push("🔴 Bagian yang terlewat ditandai merah di dokumen.");
    if (kind === "throw" && !ok)
      lines.push("Orang lewat memotret resi utuh di tong sampah.");
  }
  game.nc = kind === "shred" ? 0 : o.nc.length;
  if (game.nc)
    o.nc
      .slice(0, 2)
      .forEach((z) => lines.push("• Terlalu berlebihan: " + z.dataset.l));
  if (o.over > 2)
    lines.push(
      `Catatan: ${o.over} bagian aman ikut ditutup. Tak masalah, tapi fokuskan pada data sensitif.`,
    );

  setExpr(rani, ok ? "happy" : "shocked");
  $("raniSay").textContent = ok
    ? "Mantap, datanya aman!"
    : "Gawat, datanya bocor!";
  if (ok) {
    ono($("onoDoc"), kind === "shred" ? "TING!" : "TING!");
    if (gain) winFx(gain);
  } else {
    ono($("onoDoc"), "AWAS!");
    wrongFx();
    if (gain) winFx(gain);
  }
  after(() => showResult(ok, title, lines, pct, lv.fact), 650);
}
function showResult(ok, title, lines, pct, fact) {
  const c = $("resultCard");
  c.className = "result-card " + (ok ? "is-right" : "is-wrong");
  $("rcTitle").textContent = title;
  $("rcLines").innerHTML = lines.map((l) => `<p>${l}</p>`).join("");
  $("rcFact").textContent = "💡 " + fact;
  $("meterFill").style.width = "0";
  $("meterPct").textContent = pct + "%";
  after(() => ($("meterFill").style.width = pct + "%"), 60);
  $("rcNext").onclick = () => {
    if (game.shields <= 0) return showEnd(true);
    if (game.lvl < LV.length - 1) {
      game.lvl++;
      showScene("scene-doc");
    } else showScene("scene-boss");
  };
}

// ---------- Level Bos: telepon penipu ----------
function startBoss() {
  const knows =
    ["nama", "alamat", "telp"].filter((k) => game.leaked.has(k)).length >= 2 ||
    game.leaked.has("nik");
  game.knows = knows;
  $("bossFb").classList.add("hidden");
  $("bossSay").textContent = knows
    ? `“Halo Kak ${P().nama}! Paket COD Rp241.300 ke Jl. Mawar No. 12 gagal dikirim. Sebutkan kode OTP sekarang untuk konfirmasi!”`
    : "“Halo Kak! Ada paket COD Rp241.300 atas nama Anda. Sebutkan kode OTP supaya paket dikirim!”";
  const kn = $("bossKnow");
  kn.className = "know" + (knows ? " bad" : "");
  kn.textContent = knows
    ? "⚠️ Penipu tahu namamu dan alamatmu karena data tadi bocor. Dia jadi terdengar meyakinkan!"
    : "✅ Penipu hanya menebak-nebak karena datamu tadi aman.";
  setExpr($("raniBoss"), knows ? "shocked" : "confused");
  $("bossOpts").classList.remove("hidden");
  $("bossOpts").innerHTML = [
    ["otp", "🔢", "Kirim kode OTP-nya", "btn-coral"],
    ["ask", "❓", "Sebutkan dulu nama & alamat saya", "btn-yellow"],
    ["hang", "📵", "Tutup telepon, cek di aplikasi resmi", "btn-mint"],
  ]
    .map(
      (a) =>
        `<button class="btn-3d ${a[3]}" data-b="${a[0]}"><span>${a[1]}</span><span>${a[2]}</span></button>`,
    )
    .join("");
}
$("bossOpts").addEventListener("click", (e) => {
  const b = e.target.closest("[data-b]");
  if (!b || game.busy) return;
  game.busy = true;
  const k = game.knows;
  let ok, t, d;
  if (b.dataset.b === "hang") {
    ok = true;
    t = "Hebat! +40 Koin 🛡️";
    d = "Kurir asli tidak pernah meminta OTP. Selalu cek lewat aplikasi resmi.";
    winFx(40);
  } else if (b.dataset.b === "ask") {
    if (k) {
      ok = false;
      t = "Jebakan! 😱";
      d =
        "Dia menjawab benar karena datamu bocor, lalu kamu jadi percaya. Rugi!";
    } else {
      ok = true;
      t = "Lumayan! +10 Koin";
      d =
        "Dia salah menjawab. Tapi cara teraman tetap langsung menutup telepon.";
      winFx(10);
    }
  } else {
    ok = false;
    t = "OTP bocor! 🚨";
    d =
      "OTP dipakai untuk membobol akunmu. Jangan pernah membagikan OTP ke siapa pun.";
  }
  if (!ok) wrongFx();
  $("bossOpts").classList.add("hidden");
  const fb = $("bossFb");
  fb.classList.remove("hidden", "is-right", "is-wrong");
  fb.classList.add(ok ? "is-right" : "is-wrong");
  $("bossFbT").textContent = t;
  $("bossFbD").textContent = d;
  setExpr($("raniBoss"), ok ? "happy" : "shocked");
});
$("bossNext").addEventListener("click", () => showEnd(game.shields <= 0));

// ---------- Layar akhir ----------
function showEnd(over) {
  showScene("scene-end");
  const s = game.shields,
    rank = over
      ? "Perlu belajar lagi 📚"
      : s === 4
        ? "Penjaga Data Emas 🥇"
        : s >= 2
          ? "Penjaga Data Perak 🥈"
          : "Penjaga Data Pemula 🥉";
  $("endTitle").textContent = over
    ? "Game Over! Skor Privasi habis"
    : "Misi Selesai!";
  setExpr($("raniEnd"), over ? "shocked" : "happy");
  $("endStats").textContent =
    `${rank} · Perisai ${s}/4 · +${game.run} koin · Data bocor: ${game.leaked.size} jenis`;
  $("endTips").innerHTML = [
    "Blur atau hitamkan data sebelum posting.",
    "Sobek resi kecil-kecil sebelum dibuang.",
    "Minta izin sebelum membagikan data atau wajah orang lain.",
    "Tampilkan KTP seperlunya (4 digit akhir NIK) dan beri watermark.",
    "Jangan pernah membagikan OTP, meski si penelepon tahu namamu.",
  ]
    .map((t) => `<li>${t}</li>`)
    .join("");
}
function resetAll() {
  game.shields = 4;
  game.run = 0;
  game.lvl = 0;
  game.leaked = new Set();
  document.querySelectorAll(".shield-pip").forEach((p) => {
    p.classList.remove("broken", "cracking");
    p.classList.add("active");
  });
  showScene("scene-0");
}

// ---------- Toko gaya ----------
function openShop() {
  $("shop").classList.remove("hidden");
  renderShop();
}
function renderShop() {
  $("shopCoins").textContent = game.coins;
  let h = "";
  Object.keys(GROUP).forEach((g) => {
    h += `<h5>${GROUP[g]}</h5>`;
    SHOP.filter((x) => x.t === g).forEach((x) => {
      const own = store.owned.includes(x.id),
        on = store.eq[g] === x.id;
      const sw = g === "acc" ? x.v || "∅" : g === "char" ? x.ico : "";
      h += `<button class="shop-item ${on ? "on" : ""}" data-id="${x.id}"><span class="sw" style="${g === "shirt" || g === "hair" ? "background:" + x.v : ""}">${sw}</span>${x.n}<br>${on ? "Dipakai" : own ? "Pakai" : "🪙 " + x.p}</button>`;
    });
  });
  $("shopGrid").innerHTML = h;
  mountRig($("raniShop"));
}
$("shopGrid").addEventListener("click", (e) => {
  const b = e.target.closest("[data-id]");
  if (!b) return;
  const x = SHOP.find((i) => i.id === b.dataset.id);
  if (!store.owned.includes(x.id)) {
    if (game.coins < x.p) {
      b.classList.add("wiggle");
      b.textContent = "Koin kurang!";
      return after(renderShop, 700);
    }
    setCoins(game.coins - x.p);
    store.owned.push(x.id);
  }
  store.eq[x.t] = x.id;
  persist();
  renderShop();
  mountRani();
});
$("shopClose").addEventListener("click", () => {
  $("shop").classList.add("hidden");
  mountRani();
});
$("btnShop").addEventListener("click", openShop);
$("btnShopEnd").addEventListener("click", openShop);
$("coinPill").addEventListener("click", openShop);
$("btnAgain").addEventListener("click", resetAll);

// ---------- Tombol lewati & navigasi demo ----------
$("btnSkip").addEventListener("click", () => {
  clearTimers();
  if (game.activeEl && game.activeText)
    game.activeEl.textContent = game.activeText;
  if (game.scene === "scene-0") {
    $("bubbleKurir").classList.add("show");
    $("textKurir").textContent = "Paketmu sampai! Apa yang kamu lakukan?";
  }
});
document.querySelectorAll("[data-go]").forEach((b) =>
  b.addEventListener("click", () => {
    const g = b.dataset.go;
    if (g === "reset") return resetAll();
    if (g === "0") return showScene("scene-0");
    if (g === "boss") return showScene("scene-boss");
    game.lvl = +g - 1;
    showScene("scene-doc");
  }),
);

// ---------- Mulai ----------
mountAll();
setCoins(game.coins);
showScene("scene-0");

// Skala otomatis agar seluruh game muat di layar laptop
function fit() {
  const v = $("gameViewport");
  v.style.zoom = innerWidth <= 440 ? "" : Math.min(1, (innerHeight - 90) / 852);
}
addEventListener("resize", fit);
fit();
