// Backsound & efek suara (dibuat langsung lewat WebAudio, tanpa file audio, jalan offline)
(function () {
  const KEY = "awasdata.mute";
  let muted = false;
  try { muted = localStorage.getItem(KEY) === "1"; } catch {}

  let ctx = null, master = null, musicGain = null, started = false, timer = null;
  const BPM = 112, STEP = 60 / BPM / 2; // 1 langkah = not 1/8
  const MUSIC_VOL = 0.16, SFX_VOL = 0.5;
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // Progresi 8 bar: C - Am - F - G (x2). Tiap bar = 8 langkah not 1/8.
  const BASS = [48, 45, 41, 43, 48, 45, 41, 43];
  const CHORD = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62], [60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
  // Melodi pentatonik ceria, 8 langkah per bar (0 = jeda)
  const MEL = [
    [76, 0, 79, 0, 76, 74, 72, 0], [72, 0, 76, 0, 74, 72, 69, 0],
    [72, 0, 77, 0, 76, 74, 72, 0], [74, 0, 79, 0, 78, 74, 71, 0],
    [76, 79, 0, 76, 81, 0, 79, 76], [72, 76, 0, 72, 76, 0, 74, 72],
    [77, 0, 76, 74, 72, 0, 74, 77], [79, 0, 74, 0, 71, 0, 74, 0],
  ];

  function tone(type, freq, t, dur, vol, dest) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }

  let step = 0, nextT = 0;
  function scheduleStep(i, t) {
    const bar = Math.floor(i / 8) % 8, s = i % 8;
    if (s % 4 === 0) tone("sine", hz(BASS[bar]), t, STEP * 3.5, 0.9, musicGain);          // bass
    if (s % 2 === 0) tone("triangle", hz(CHORD[bar][(s / 2) % 3] + 12), t, STEP * 1.6, 0.35, musicGain); // arpeggio
    const m = MEL[bar][s];
    if (m) tone("triangle", hz(m), t, STEP * 1.8, 0.55, musicGain);                        // melodi
    if (s % 2 === 1) { // hi-hat lembut
      const n = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      n.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = 7000;
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      n.connect(f); f.connect(g); g.connect(musicGain); n.start(t); n.stop(t + 0.06);
    }
  }
  let noiseBuf = null;
  function pump() {
    while (nextT < ctx.currentTime + 0.3) { scheduleStep(step++, nextT); nextT += STEP; }
  }

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = MUSIC_VOL; musicGain.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function start() {
    init(); if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();
    if (started) return;
    started = true; nextT = ctx.currentTime + 0.1; step = 0;
    timer = setInterval(pump, 100); pump();
  }

  // Derau berfilter (dasar bunyi sobek, spidol, blur, dll)
  function noise(t, dur, vol, type, f0, f1, q) {
    const n = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    n.buffer = noiseBuf; n.loop = true; f.type = type; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(master); n.start(t); n.stop(t + dur + 0.05);
  }
  function glide(type, f0, f1, t, dur, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }

  // Efek suara singkat
  function sfx(kind) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + 0.01, v = SFX_VOL;
    switch (kind) {
      case "win": [72, 76, 79, 84].forEach((m, i) => tone("triangle", hz(m), t + i * 0.08, 0.25, v, master)); break;
      case "wrong": tone("sawtooth", 150, t, 0.28, v * 0.5, master); tone("sawtooth", 110, t + 0.12, 0.35, v * 0.5, master); break;
      case "click": tone("square", 880, t, 0.06, v * 0.25, master); break;
      case "tool": tone("triangle", 660, t, 0.07, v * 0.5, master); tone("triangle", 990, t + 0.05, 0.08, v * 0.4, master); break;
      case "marker": // spidol: goresan berdecit
        noise(t, 0.28, v * 0.9, "bandpass", 1800, 3200, 3);
        glide("sawtooth", 2200, 1700, t, 0.22, v * 0.04); break;
      case "blur": // blur: desir lembut
        noise(t, 0.4, v * 0.9, "lowpass", 400, 2400, 0.7); break;
      case "undo": tone("sine", 520, t, 0.08, v * 0.5, master); tone("sine", 390, t + 0.06, 0.1, v * 0.5, master); break;
      case "flag": glide("square", 500, 900, t, 0.12, v * 0.12); tone("triangle", 1200, t + 0.1, 0.1, v * 0.4, master); break;
      case "shred": // sreeet: kertas disobek
        for (let i = 0; i < 4; i++) noise(t + i * 0.11, 0.1, v * 1.2, "bandpass", 2500 + i * 300, 5500, 1.5);
        noise(t, 0.5, v * 0.7, "highpass", 3000, 7000, 0.7); break;
      case "throw": // buang: kertas diremas lalu masuk tong
        noise(t, 0.2, v * 0.9, "bandpass", 1500, 800, 2); glide("sine", 200, 70, t + 0.25, 0.2, v * 0.9); break;
      case "post": // kirim: whoosh naik
        noise(t, 0.35, v * 0.8, "bandpass", 500, 4000, 1.2); glide("sine", 600, 1500, t, 0.25, v * 0.3); break;
      case "stamp": // watermark: cap
        glide("sine", 180, 60, t, 0.18, v * 1.2); noise(t, 0.08, v * 0.8, "lowpass", 1200, 300, 1); break;
      case "hint": [88, 91, 95].forEach((m, i) => tone("sine", hz(m), t + i * 0.06, 0.25, v * 0.4, master)); break;
      case "coinspend": tone("triangle", hz(84), t, 0.07, v * 0.5, master); tone("triangle", hz(79), t + 0.06, 0.1, v * 0.5, master); break;
      case "ring": // telepon berdering
        for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) {
          const tt = t + k * 1.0 + i * 0.065;
          tone("square", i % 2 ? 1180 : 880, tt, 0.06, v * 0.18, master);
        } break;
      case "hangup": tone("sine", 480, t, 0.14, v * 0.6, master); tone("sine", 480, t + 0.2, 0.14, v * 0.6, master); tone("sine", 320, t + 0.4, 0.3, v * 0.6, master); break;
      case "buy": [76, 83, 88].forEach((m, i) => tone("triangle", hz(m), t + i * 0.07, 0.2, v * 0.6, master)); break;
    }
  }
  window.sfx = sfx;

  function setMuted(m) {
    muted = m;
    try { localStorage.setItem(KEY, m ? "1" : "0"); } catch {}
    if (master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.03);
    btn.textContent = m ? "🔇" : "🔊";
    btn.title = m ? "Nyalakan musik" : "Matikan musik";
    btn.setAttribute("aria-label", btn.title);
    btn.setAttribute("aria-pressed", String(m));
  }

  // Tombol mute di HUD
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "skip-pill"; btn.id = "btnMute";
  btn.onclick = (e) => { e.stopPropagation(); start(); setMuted(!muted); };
  document.querySelector(".hud-right").appendChild(btn);
  setMuted(muted);

  // Browser mewajibkan interaksi dulu sebelum audio boleh bunyi
  const unlock = () => { start(); removeEventListener("pointerdown", unlock, true); removeEventListener("keydown", unlock, true); };
  addEventListener("pointerdown", unlock, true);
  addEventListener("keydown", unlock, true);

  // Jeda saat tab tidak aktif
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (started) ctx.resume();
  });

  // Pasang efek suara pada fungsi game yang sudah ada
  const _win = winFx, _wrong = wrongFx;
  winFx = function () { sfx("win"); return _win.apply(this, arguments); };
  wrongFx = function () { sfx("wrong"); return _wrong.apply(this, arguments); };

  // ---- Suara per aksi (listener fase capture: baca status SEBELUM game mengubahnya) ----
  document.addEventListener("click", (e) => {
    const T = e.target, busy = typeof game !== "undefined" && game.busy;
    const z = T.closest && T.closest("#docStage .z");
    if (z && !busy) {
      if (z.classList.contains("cv")) return sfx("undo");
      if (document.getElementById("docStage").classList.contains("flagmode")) return sfx("flag");
      return sfx(game.tool === "blur" ? "blur" : "marker");
    }
    const a = T.closest("[data-act]");
    if (a && !busy) return sfx(a.dataset.act === "shred" ? "shred" : a.dataset.act === "throw" ? "throw" : "post");
    if (T.closest("#btnWm")) return sfx("stamp");
    if (T.closest("#btnHint, #mascotDoc")) return sfx(game.coins >= 5 ? "hint" : "wrong");
    const b = T.closest("[data-b]");
    if (b && !busy) return b.dataset.b === "hang" ? sfx("hangup") : null;
    if (T.closest(".tool[data-t]")) return sfx("tool");
    const si = T.closest("#shopGrid [data-id]");
    if (si) { const x = SHOP.find((i) => i.id === si.dataset.id); return sfx(store.owned.includes(x.id) ? "tool" : game.coins >= x.p ? "buy" : "wrong"); }
    if (T.closest(".qo")) { if (!document.getElementById("qfb").innerHTML) setTimeout(() => { if (!document.querySelector("#qfb b").textContent.startsWith("Benar")) sfx("wrong"); }, 0); return; }
    if (T.closest(".btn-3d, .demo-chip")) sfx("click");
  }, true);

  // Telepon berdering saat masuk level bos
  const _ss = showScene;
  showScene = function (id) { const r = _ss.apply(this, arguments); if (id === "scene-boss") setTimeout(() => sfx("ring"), 300); return r; };
})();
