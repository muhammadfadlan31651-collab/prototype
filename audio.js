// ==================== SUARA: musik latar + efek suara ====================
// - Musik latar  : file music.mp3 (di folder yang sama dengan index.html). Ganti file itu untuk ganti lagu.
// - Efek suara   : dibuat langsung oleh browser (WebAudio), jadi tidak butuh file tambahan.
// - Cara pakai   : bunyi("win"), bunyi("wrong"), dst. dipanggil dari game.js.
// Browser hanya mengizinkan suara setelah pemain menyentuh layar, jadi suara dimulai dari klik pertama.

const MUTE_KEY = "awasdata.mute";
const VOL_KEY = "awasdata.vol";
const MUSIC_VOLUME = 0.45;   // volume musik latar (0 sampai 1)
const SFX_VOLUME = 0.5;      // volume efek suara (0 sampai 1)

let muted = false;
let masterVol = 0.75;
try {
  muted = localStorage.getItem(MUTE_KEY) === "1";
  const sv = Number(localStorage.getItem(VOL_KEY));
  if (!Number.isNaN(sv) && sv >= 0 && sv <= 1) masterVol = sv;
} catch {}

let audioCtx = null;   // "mesin suara" milik browser
let master = null;     // pengatur volume utama (dipakai untuk mute)
let noise = null;      // derau acak, bahan bunyi sobek/spidol/blur
let musik = null;      // elemen <audio> untuk music.mp3

// ---------- Alat pembuat bunyi ----------
// Nada: bunyi dengan satu tinggi nada, yang cepat naik lalu meredup
function tone(type, freq, start, dur, vol) {
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.type = type; osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(start); osc.stop(start + dur + 0.05);
}
// Nada meluncur: tinggi nada berubah dari f0 ke f1
function glide(type, f0, f1, start, dur, vol) {
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, start); osc.frequency.exponentialRampToValueAtTime(f1, start + dur);
  gain.gain.setValueAtTime(vol, start); gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(start); osc.stop(start + dur + 0.05);
}
// Desis: derau yang disaring (filter), dipakai untuk bunyi sobek, spidol, blur, whoosh
function hiss(start, dur, vol, filterType, f0, f1, q) {
  const src = audioCtx.createBufferSource(), gain = audioCtx.createGain(), filter = audioCtx.createBiquadFilter();
  src.buffer = noise; src.loop = true;
  filter.type = filterType; filter.Q.value = q || 1;
  filter.frequency.setValueAtTime(f0, start); filter.frequency.exponentialRampToValueAtTime(f1, start + dur);
  gain.gain.setValueAtTime(0.0001, start); gain.gain.exponentialRampToValueAtTime(vol, start + Math.min(0.03, dur / 3));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(start); src.stop(start + dur + 0.05);
}
// Mengubah nomor not piano (MIDI) menjadi frekuensi
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// ---------- Daftar efek suara ----------
// Tiap efek menerima waktu mulai (t) dan volume dasar (v).
const EFEK = {
  win:   (t, v) => [72, 76, 79, 84].forEach((m, i) => tone("triangle", hz(m), t + i * 0.08, 0.25, v)),   // jawaban benar
  wrong: (t, v) => { tone("sawtooth", 150, t, 0.28, v * 0.5); tone("sawtooth", 110, t + 0.12, 0.35, v * 0.5); },   // salah
  click: (t, v) => tone("square", 880, t, 0.06, v * 0.25),                                                  // klik tombol
  tool:  (t, v) => { tone("triangle", 660, t, 0.07, v * 0.5); tone("triangle", 990, t + 0.05, 0.08, v * 0.4); },   // ganti alat
  marker: (t, v) => { hiss(t, 0.28, v * 0.9, "bandpass", 1800, 3200, 3); glide("sawtooth", 2200, 1700, t, 0.22, v * 0.04); },   // spidol
  blur:  (t, v) => hiss(t, 0.4, v * 0.9, "lowpass", 400, 2400, 0.7),                                        // blur
  undo:  (t, v) => { tone("sine", 520, t, 0.08, v * 0.5); tone("sine", 390, t + 0.06, 0.1, v * 0.5); },   // buka sensor
  flag:  (t, v) => { glide("square", 500, 900, t, 0.12, v * 0.12); tone("triangle", 1200, t + 0.1, 0.1, v * 0.4); },   // tandai 🚩
  shred: (t, v) => {                                                                                        // sobek kertas "SREEET!"
    for (let i = 0; i < 4; i++) hiss(t + i * 0.11, 0.1, v * 1.2, "bandpass", 2500 + i * 300, 5500, 1.5);
    hiss(t, 0.5, v * 0.7, "highpass", 3000, 7000, 0.7);
  },
  throw: (t, v) => { hiss(t, 0.2, v * 0.9, "bandpass", 1500, 800, 2); glide("sine", 200, 70, t + 0.25, 0.2, v * 0.9); },   // buang ke tong
  post:  (t, v) => { hiss(t, 0.35, v * 0.8, "bandpass", 500, 4000, 1.2); glide("sine", 600, 1500, t, 0.25, v * 0.3); },   // kirim/posting
  stamp: (t, v) => { glide("sine", 180, 60, t, 0.18, v * 1.2); hiss(t, 0.08, v * 0.8, "lowpass", 1200, 300, 1); },   // watermark
  hint:  (t, v) => [88, 91, 95].forEach((m, i) => tone("sine", hz(m), t + i * 0.06, 0.25, v * 0.4)),       // petunjuk
  buy:   (t, v) => [76, 83, 88].forEach((m, i) => tone("triangle", hz(m), t + i * 0.07, 0.2, v * 0.6)),    // beli di toko
  ring:  (t, v) => {                                                                                        // telepon berdering
    for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) tone("square", i % 2 ? 1180 : 880, t + k + i * 0.065, 0.06, v * 0.18);
  },
  hangup: (t, v) => { tone("sine", 480, t, 0.14, v * 0.6); tone("sine", 480, t + 0.2, 0.14, v * 0.6); tone("sine", 320, t + 0.4, 0.3, v * 0.6); },   // tutup telepon
  pass:   (t, v) => [72, 76, 79, 84].forEach((m, i) => tone("triangle", hz(m), t + i * 0.09, 0.3, v * 0.9)),   // lulus level
  gameover: (t, v) => [64, 60, 55, 50].forEach((m, i) => tone("sawtooth", hz(m), t + i * 0.13, 0.3, v * 0.45)), // game over
};

// Memutar satu efek suara. Contoh: bunyi("win")
function bunyi(nama) {
  if (!audioCtx || muted) return;
  EFEK[nama](audioCtx.currentTime + 0.01, SFX_VOLUME);
}

// ---------- Memulai audio (setelah pemain menyentuh layar pertama kali) ----------
function mulaiAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audioCtx = new AudioContext();
    master = audioCtx.createGain();
    master.gain.value = muted ? 0 : masterVol;
    master.connect(audioCtx.destination);
    // Siapkan derau acak sepanjang 0,1 detik
    noise = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.1, audioCtx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (audioCtx.state === "suspended") audioCtx.resume();

  if (!musik) {
    musik = new Audio("music.mp3");
    musik.loop = true;
    musik.volume = MUSIC_VOLUME * masterVol;
    musik.muted = muted;
    musik.play().catch(() => {});   // kalau music.mp3 tidak ada, game tetap jalan tanpa musik
  }
}
// Mulai pada sentuhan/tombol pertama saja
function pertamaKali() {
  mulaiAudio();
  removeEventListener("pointerdown", pertamaKali, true);
  removeEventListener("keydown", pertamaKali, true);
}
addEventListener("pointerdown", pertamaKali, true);
addEventListener("keydown", pertamaKali, true);

// ---------- Tombol mute 🔊/🔇 ----------
function setMuted(nilai) {
  muted = nilai;
  try { localStorage.setItem(MUTE_KEY, nilai ? "1" : "0"); } catch {}
  if (musik) musik.muted = nilai;
  if (master) master.gain.setTargetAtTime(nilai ? 0 : masterVol, audioCtx.currentTime, 0.03);
  const tombol = $("btnMute");
  tombol.textContent = nilai || masterVol === 0 ? "🔇" : "🔊";
  tombol.title = nilai ? "Nyalakan musik" : "Matikan musik";
  tombol.setAttribute("aria-label", tombol.title);
  tombol.setAttribute("aria-pressed", String(nilai));
}
function setMasterVolume(nilai) {
  masterVol = Math.max(0, Math.min(1, nilai));
  try { localStorage.setItem(VOL_KEY, String(masterVol)); } catch {}
  if (masterVol > 0 && muted) muted = false;
  if (musik) { musik.volume = MUSIC_VOLUME * masterVol; musik.muted = muted; }
  if (master) master.gain.setTargetAtTime(muted ? 0 : masterVol, audioCtx.currentTime, 0.03);
  setMuted(muted);
}
const volSlider = $("volSlider");
if (volSlider) {
  volSlider.value = String(Math.round(masterVol * 100));
  volSlider.addEventListener("input", (e) => { mulaiAudio(); setMasterVolume(Number(e.target.value) / 100); });
}
$("btnMute").onclick = () => { mulaiAudio(); setMuted(!muted); };
setMuted(muted);

// Musik berhenti saat tab ditinggalkan, lanjut saat kembali
document.addEventListener("visibilitychange", () => {
  if (!audioCtx) return;
  if (document.hidden) { audioCtx.suspend(); if (musik) musik.pause(); }
  else { audioCtx.resume(); if (musik) musik.play().catch(() => {}); }
});

// Bunyi "klik" untuk semua tombol, kecuali yang sudah punya suara sendiri
// (tombol aksi, pilihan Level Bos, dan pilihan kuis).
document.addEventListener("click", (e) => {
  if (e.target.closest(".btn-3d:not([data-act]):not([data-b]):not(.qo), .demo-chip:not(.locked)")) bunyi("click");
}, true);
