// State permainan untuk Adegan 0 dan Adegan 1
const game = {
  shields: 4, // 4 ikon perisai (berkurang 1 tiap salah)
  coins: 0,
  currentScene: "scene-0",
  resiCensored: false,
  scene1Resolved: false,
  timers: [],
  typeTimer: null,
  activeEl: null,
  activeText: "",
};

const svgCache = {};

// Memuat karakter kartun SVG dari folder assets/ agar tiap bagian bisa dianimasikan
async function mountSvgRig(el) {
  const path = el.dataset.asset;
  if (!path) return;
  if (!svgCache[path]) {
    try {
      const res = await fetch(path);
      if (res.ok) svgCache[path] = await res.text();
    } catch {
      svgCache[path] = "";
    }
  }
  if (svgCache[path]) el.innerHTML = svgCache[path];
}

async function initRigs() {
  const rigs = document.querySelectorAll(".svg-rig[data-asset]");
  await Promise.all([...rigs].map(mountSvgRig));
}

// Manajemen timer agar bisa dibatalkan saat pindah adegan atau tekan Lewati
function after(fn, ms) {
  const id = setTimeout(fn, ms);
  game.timers.push(id);
  return id;
}

function clearTimers() {
  game.timers.forEach((id) => clearTimeout(id));
  game.timers = [];
  if (game.typeTimer) {
    clearInterval(game.typeTimer);
    game.typeTimer = null;
  }
}

// Efek dialog mengetik singkat ala komik
function typeLine(el, text, speed = 24) {
  if (!el) return;
  if (game.typeTimer) clearInterval(game.typeTimer);
  game.activeEl = el;
  game.activeText = text;
  el.textContent = "";

  let i = 0;
  game.typeTimer = setInterval(() => {
    i += 1;
    el.textContent = text.slice(0, i);
    if (i >= text.length) {
      clearInterval(game.typeTimer);
      game.typeTimer = null;
    }
  }, speed);
}

// Efek visual benar: confetti, bintang, dan koin melompat
function playWinFeedback(bonusCoins) {
  game.coins += bonusCoins;
  document.getElementById("coinCount").textContent = game.coins;

  const coinPill = document.getElementById("coinPill");
  coinPill.classList.remove("jump");
  void coinPill.offsetWidth;
  coinPill.classList.add("jump");

  const layer = document.getElementById("confettiLayer");
  const icons = ["⭐", "✨", "🪙", "🎉", "🌟"];
  for (let i = 0; i < 18; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.textContent = icons[i % icons.length];
    piece.style.left = `${10 + Math.random() * 80}%`;
    piece.style.top = `${15 + Math.random() * 25}%`;
    piece.style.animationDelay = `${Math.random() * 0.25}s`;
    layer.appendChild(piece);
    after(() => piece.remove(), 1450);
  }
}

// Efek visual salah: layar bergetar, kilatan merah, karakter kaget, 1 perisai pecah
function playWrongFeedback() {
  const viewport = document.getElementById("gameViewport");
  const flash = document.getElementById("redFlash");

  viewport.classList.remove("screen-shake");
  flash.classList.remove("flash");
  void viewport.offsetWidth;
  viewport.classList.add("screen-shake");
  flash.classList.add("flash");

  if (game.shields > 0) {
    game.shields -= 1;
    const pip = document.querySelector(`[data-shield="${game.shields}"]`);
    if (pip) {
      pip.classList.remove("active");
      pip.classList.add("cracking");
    }
  }
}

// Memunculkan teks onomatope komik besar ("TOK TOK!", "SREEET!", "TING!", "CEKREK!")
function popOnomatopoeia(el, label) {
  el.textContent = label;
  el.classList.remove("pop");
  void el.offsetWidth;
  el.classList.add("pop");
}

// Berpindah adegan
function showScene(sceneId) {
  clearTimers();
  document.querySelectorAll(".scene").forEach((s) => s.classList.remove("active"));
  document.getElementById(sceneId).classList.add("active");
  game.currentScene = sceneId;

  if (sceneId === "scene-0") startScene0();
  if (sceneId === "scene-1") startScene1();
}

// ================= ADEGAN 0: PAKET DATANG =================
function startScene0() {
  const kurir = document.getElementById("rigKurir0");
  const rani = document.getElementById("rigRani0");
  const onoTok = document.getElementById("onoTok");
  const bubble = document.getElementById("bubbleKurir");
  const textEl = document.getElementById("textKurir");

  kurir.classList.remove("anim-walk", "anim-knock", "anim-nod");
  rani.classList.remove("anim-wave");
  onoTok.classList.remove("pop");
  bubble.classList.remove("show");
  textEl.textContent = "";

  // Kurir jalan masuk dari kiri
  void kurir.offsetWidth;
  kurir.classList.add("anim-walk");

  // Mengetuk pintu + efek "TOK TOK!"
  after(() => {
    kurir.classList.add("anim-knock");
    popOnomatopoeia(onoTok, "TOK TOK!");
  }, 700);

  // Kurir mengangguk, Rani melambai, gelembung komik 2 baris muncul
  after(() => {
    kurir.classList.add("anim-nod");
    rani.classList.add("anim-wave");
    bubble.classList.add("show");
    typeLine(textEl, "Permisi Rani! Paketmu sampai nih!");
  }, 1450);
}

document.getElementById("btnTerimaPaket").addEventListener("click", () => {
  playWinFeedback(10);
  after(() => showScene("scene-1"), 450);
});

// ================= ADEGAN 1: RESI PAKET =================
function startScene1() {
  game.resiCensored = false;
  game.scene1Resolved = false;

  const rani = document.getElementById("rigRani1");
  const figuran = document.getElementById("rigFiguran1");
  const parcel = document.getElementById("parcelBox1");
  const resi = document.getElementById("tappableResi");
  const marker = document.getElementById("markerCensor");
  const torn = document.getElementById("resiTornFx");
  const sparkle = document.getElementById("tapSparkle");

  rani.className = "svg-rig actor-rani-big expr-mode-confused";
  figuran.classList.add("hidden");
  parcel.classList.remove("toss-to-trash");
  resi.classList.add("pulsing");
  marker.classList.add("hidden");
  torn.classList.add("hidden");
  sparkle.classList.remove("hidden");

  document.getElementById("cartoonTrash").classList.remove("wobble");
  document.getElementById("scene1Controls").classList.remove("hidden");
  document.getElementById("feedbackBanner1").classList.add("hidden");

  typeLine(document.getElementById("textRani1"), "Resi ini masih nempel di dus!");
}

// Interaksi ketuk langsung pada resi: coretan spidol hitam & stiker RAHASIA
document.getElementById("tappableResi").addEventListener("click", () => {
  if (game.resiCensored || game.scene1Resolved) return;
  game.resiCensored = true;

  document.getElementById("tappableResi").classList.remove("pulsing");
  document.getElementById("markerCensor").classList.remove("hidden");
  document.getElementById("tapSparkle").classList.add("hidden");
  document.getElementById("rigRani1").className = "svg-rig actor-rani-big expr-mode-happy";

  popOnomatopoeia(document.getElementById("onoAction1"), "SREEET!");
  typeLine(document.getElementById("textRani1"), "Asyik! Datanya udah disensor!");
  playWinFeedback(15);

  after(() => {
    popOnomatopoeia(document.getElementById("onoAction1"), "TING!");
  }, 550);
});

// Menampilkan banner feedback singkat di Adegan 1
function showScene1Feedback(isRight, title, desc) {
  game.scene1Resolved = true;
  document.getElementById("scene1Controls").classList.add("hidden");
  const banner = document.getElementById("feedbackBanner1");
  banner.classList.remove("hidden", "is-right", "is-wrong");
  banner.classList.add(isRight ? "is-right" : "is-wrong");
  document.getElementById("fbTitle1").textContent = title;
  document.getElementById("fbDesc1").textContent = desc;
}

// 3 Pilihan tombol aksi di Adegan 1
document.querySelectorAll("[data-action]").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (game.scene1Resolved) return;
    const action = btn.dataset.action;
    const rani = document.getElementById("rigRani1");
    const ono = document.getElementById("onoAction1");
    const parcel = document.getElementById("parcelBox1");
    const trash = document.getElementById("cartoonTrash");

    if (action === "shred") {
      // Pilihan benar: resi robek lalu masuk tong sampah
      document.getElementById("tappableResi").classList.remove("pulsing");
      document.getElementById("tapSparkle").classList.add("hidden");
      document.getElementById("resiTornFx").classList.remove("hidden");
      popOnomatopoeia(ono, "SREEET!");

      after(() => {
        parcel.classList.add("toss-to-trash");
        trash.classList.add("wobble");
        rani.className = "svg-rig actor-rani-big expr-mode-happy";
        typeLine(document.getElementById("textRani1"), "Mantap! Resi aman di tong sampah!");
        popOnomatopoeia(ono, "TING!");
        playWinFeedback(30);
        showScene1Feedback(true, "Benar! +30 Koin 🎉", "Sobek resi bikin penipu gagal baca datamu.");
      }, 650);
      return;
    }

    if (action === "throw") {
      parcel.classList.add("toss-to-trash");
      trash.classList.add("wobble");

      if (game.resiCensored) {
        rani.className = "svg-rig actor-rani-big expr-mode-happy";
        popOnomatopoeia(ono, "TING!");
        playWinFeedback(20);
        showScene1Feedback(true, "Aman! +20 Koin ⭐", "Karena resi sudah disensor, aman dibuang!");
      } else {
        // Pilihan salah: orang lewat memotret resi
        after(() => {
          document.getElementById("rigFiguran1").classList.remove("hidden");
          popOnomatopoeia(ono, "CEKREK!");
          rani.className = "svg-rig actor-rani-big expr-mode-shocked anim-shock";
          typeLine(document.getElementById("textRani1"), "Aduh! Resiku difoto orang lewat!");
          playWrongFeedback();
          showScene1Feedback(false, "Waduh! Data Bocor 😱", "Orang lewat memotret resi utuh di tong sampah.");
        }, 550);
      }
      return;
    }

    if (action === "post") {
      if (game.resiCensored) {
        rani.className = "svg-rig actor-rani-big expr-mode-happy";
        popOnomatopoeia(ono, "TING!");
        playWinFeedback(20);
        showScene1Feedback(true, "Keren! +20 Koin ⭐", "Foto aman diposting karena data sudah disensor!");
      } else {
        rani.className = "svg-rig actor-rani-big expr-mode-shocked anim-shock";
        popOnomatopoeia(ono, "AWAS!");
        typeLine(document.getElementById("textRani1"), "Gawat! Alamat & HP-ku tersebar!");
        playWrongFeedback();
        showScene1Feedback(false, "Bahaya! Data Tersebar 🚨", "Penipu bisa mencatat nama, alamat & HP dari foto.");
      }
    }
  });
});

// Tombol Lewati animasi
document.getElementById("btnSkip").addEventListener("click", () => {
  clearTimers();
  if (game.activeEl && game.activeText) {
    game.activeEl.textContent = game.activeText;
  }
  if (game.currentScene === "scene-0") {
    document.getElementById("bubbleKurir").classList.add("show");
    document.getElementById("textKurir").textContent = "Permisi Rani! Paketmu sampai nih!";
  }
});

// Reset & tombol demo navigasi
function resetAll() {
  game.shields = 4;
  game.coins = 0;
  document.getElementById("coinCount").textContent = "0";
  document.querySelectorAll(".shield-pip").forEach((pip) => {
    pip.classList.remove("broken", "cracking");
    pip.classList.add("active");
  });
  showScene("scene-0");
}

document.getElementById("btnRetryScene1").addEventListener("click", () => showScene("scene-1"));
document.getElementById("jump0").addEventListener("click", () => showScene("scene-0"));
document.getElementById("jump1").addEventListener("click", () => showScene("scene-1"));
document.getElementById("resetAll").addEventListener("click", resetAll);

// Mulai dengan Adegan 0 setelah karakter SVG dimuat
initRigs().then(() => {
  showScene("scene-0");
});
