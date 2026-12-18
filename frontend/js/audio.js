// Musik latar (/assets/music.mp3) dan efek suara WebAudio

const MUTE_KEY = "awasdata.mute";
const VOL_KEY = "awasdata.vol";
const MUSIC_VOLUME = 0.45;
const SFX_VOLUME = 0.5;

let muted = false;
let masterVol = 0.75;
try {
  muted = localStorage.getItem(MUTE_KEY) === "1";
  const savedVol = Number(localStorage.getItem(VOL_KEY));
  if (!Number.isNaN(savedVol) && savedVol >= 0 && savedVol <= 1) masterVol = savedVol;
} catch {}

let audioCtx = null;
let master = null;
let noise = null;
let musik = null;

function tone(type, freq, start, dur, vol) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

function glide(type, f0, f1, start, dur, vol) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, start);
  osc.frequency.exponentialRampToValueAtTime(f1, start + dur);
  gain.gain.setValueAtTime(vol, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

function hiss(start, dur, vol, filterType, f0, f1, q = 1) {
  const src = audioCtx.createBufferSource();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  src.buffer = noise;
  src.loop = true;
  filter.type = filterType;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(f0, start);
  filter.frequency.exponentialRampToValueAtTime(f1, start + dur);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + Math.min(0.03, dur / 3));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(start);
  src.stop(start + dur + 0.05);
}

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

const EFEK = {
  win: (t, v) => [72, 76, 79, 84].forEach((m, i) => tone("triangle", hz(m), t + i * 0.08, 0.25, v)),
  wrong: (t, v) => { tone("sawtooth", 150, t, 0.28, v * 0.5); tone("sawtooth", 110, t + 0.12, 0.35, v * 0.5); },
  click: (t, v) => tone("square", 880, t, 0.06, v * 0.25),
  tool: (t, v) => { tone("triangle", 660, t, 0.07, v * 0.5); tone("triangle", 990, t + 0.05, 0.08, v * 0.4); },
  marker: (t, v) => { hiss(t, 0.28, v * 0.9, "bandpass", 1800, 3200, 3); glide("sawtooth", 2200, 1700, t, 0.22, v * 0.04); },
  blur: (t, v) => hiss(t, 0.4, v * 0.9, "lowpass", 400, 2400, 0.7),
  undo: (t, v) => { tone("sine", 520, t, 0.08, v * 0.5); tone("sine", 390, t + 0.06, 0.1, v * 0.5); },
  flag: (t, v) => { glide("square", 500, 900, t, 0.12, v * 0.12); tone("triangle", 1200, t + 0.1, 0.1, v * 0.4); },
  shred: (t, v) => {
    for (let i = 0; i < 4; i++) hiss(t + i * 0.11, 0.1, v * 1.2, "bandpass", 2500 + i * 300, 5500, 1.5);
    hiss(t, 0.5, v * 0.7, "highpass", 3000, 7000, 0.7);
  },
  throw: (t, v) => { hiss(t, 0.2, v * 0.9, "bandpass", 1500, 800, 2); glide("sine", 200, 70, t + 0.25, 0.2, v * 0.9); },
  post: (t, v) => { hiss(t, 0.35, v * 0.8, "bandpass", 500, 4000, 1.2); glide("sine", 600, 1500, t, 0.25, v * 0.3); },
  stamp: (t, v) => { glide("sine", 180, 60, t, 0.18, v * 1.2); hiss(t, 0.08, v * 0.8, "lowpass", 1200, 300, 1); },
  hint: (t, v) => [88, 91, 95].forEach((m, i) => tone("sine", hz(m), t + i * 0.06, 0.25, v * 0.4)),
  ring: (t, v) => {
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 6; i++) tone("square", i % 2 ? 1180 : 880, t + k + i * 0.065, 0.06, v * 0.18);
    }
  },
  hangup: (t, v) => { tone("sine", 480, t, 0.14, v * 0.6); tone("sine", 480, t + 0.2, 0.14, v * 0.6); tone("sine", 320, t + 0.4, 0.3, v * 0.6); },
  pass: (t, v) => [72, 76, 79, 84].forEach((m, i) => tone("triangle", hz(m), t + i * 0.09, 0.3, v * 0.9)),
  gameover: (t, v) => [64, 60, 55, 50].forEach((m, i) => tone("sawtooth", hz(m), t + i * 0.13, 0.3, v * 0.45)),
};

function bunyi(nama) {
  if (!audioCtx || muted || !EFEK[nama]) return;
  EFEK[nama](audioCtx.currentTime + 0.01, SFX_VOLUME);
}

function mulaiAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audioCtx = new AudioContext();
    master = audioCtx.createGain();
    master.gain.value = muted ? 0 : masterVol;
    master.connect(audioCtx.destination);
    noise = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.1, audioCtx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (audioCtx.state === "suspended") audioCtx.resume();

  if (!musik) {
    musik = new Audio("/assets/music.mp3");
    musik.loop = true;
    musik.volume = MUSIC_VOLUME * masterVol;
    musik.muted = muted;
    musik.play().catch(() => {});
  }
}

function pertamaKali() {
  mulaiAudio();
  removeEventListener("pointerdown", pertamaKali, true);
  removeEventListener("keydown", pertamaKali, true);
}
addEventListener("pointerdown", pertamaKali, true);
addEventListener("keydown", pertamaKali, true);

function setMuted(nilai) {
  muted = nilai;
  try { localStorage.setItem(MUTE_KEY, nilai ? "1" : "0"); } catch {}
  if (musik) musik.muted = nilai;
  if (master && audioCtx) master.gain.setTargetAtTime(nilai ? 0 : masterVol, audioCtx.currentTime, 0.03);
  const tombol = document.getElementById("btnMute");
  tombol.textContent = nilai || masterVol === 0 ? "🔇" : "🔊";
  tombol.title = nilai ? "Nyalakan musik" : "Matikan musik";
  tombol.setAttribute("aria-label", tombol.title);
  tombol.setAttribute("aria-pressed", String(nilai));
}

function setMasterVolume(nilai) {
  masterVol = Math.max(0, Math.min(1, nilai));
  try { localStorage.setItem(VOL_KEY, String(masterVol)); } catch {}
  if (masterVol > 0 && muted) muted = false;
  if (musik) {
    musik.volume = MUSIC_VOLUME * masterVol;
    musik.muted = muted;
  }
  if (master && audioCtx) master.gain.setTargetAtTime(muted ? 0 : masterVol, audioCtx.currentTime, 0.03);
  setMuted(muted);
}

const volSlider = document.getElementById("volSlider");
if (volSlider) {
  volSlider.value = String(Math.round(masterVol * 100));
  volSlider.addEventListener("input", (e) => {
    mulaiAudio();
    setMasterVolume(Number(e.target.value) / 100);
  });
}
document.getElementById("btnMute").onclick = () => {
  mulaiAudio();
  setMuted(!muted);
};
setMuted(muted);

document.addEventListener("visibilitychange", () => {
  if (!audioCtx) return;
  if (document.hidden) {
    audioCtx.suspend();
    if (musik) musik.pause();
  } else {
    audioCtx.resume();
    if (musik) musik.play().catch(() => {});
  }
});

document.addEventListener("click", (e) => {
  if (e.target.closest(".btn-3d:not([data-act]):not([data-b]):not(.qo), .demo-chip:not(.locked)")) {
    bunyi("click");
  }
}, true);
