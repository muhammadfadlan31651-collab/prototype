// Modul tambahan: Auth (Daftar/Masuk/Pulihkan), Peta Level, Kuis Server, & Leaderboard
// Bekerja berdampingan tanpa mengubah logika game Awas Data! yang sudah ada.

(() => {
  const TOKEN_KEY = "awasdata.jwt";
  const byId = (id) => document.getElementById(id);

  // Pastikan maskot di layar masuk ikut terpasang
  document.querySelectorAll("#authModal .svg-rig[data-asset]").forEach((el) => {
    if (typeof mountRig === "function") mountRig(el);
  });

  const addonState = {
    user: null,
    levels: [],
    bestScores: {},
    passedLevels: [],
    lbFilter: "all",
    quiz: null,
  };

  function getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || "";
    } catch {
      return "";
    }
  }

  function setToken(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {}
  }

  async function api(url, opts = {}) {
    if (location.protocol === "file:") {
      throw new Error("Jalankan server Node.js dulu ya (npm start), lalu buka http://localhost:3000.");
    }
    const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
    const t = getToken();
    if (t) headers.Authorization = `Bearer ${t}`;

    const res = await fetch(url, { ...opts, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Terjadi kesalahan.");
    }
    return data;
  }

  function setMsg(el, text, ok = false) {
    if (!text) {
      el.classList.add("hidden");
      el.textContent = "";
      return;
    }
    el.textContent = text;
    el.classList.remove("hidden", "ok");
    if (ok) el.classList.add("ok");
  }

  function applyUserNickname(username) {
    if (typeof store !== "undefined" && typeof persist === "function" && typeof syncNickUI === "function") {
      store.nick = username;
      store.nickAsked = true;
      persist();
      syncNickUI();
      if (typeof game !== "undefined" && game.scene === "scene-0" && typeof startScene0 === "function") {
        startScene0();
      }
    }
    byId("btnUserOut").classList.remove("hidden");
  }

  function openAuthScreen() {
    byId("nickModal").classList.add("hidden");
    byId("mapModal").classList.add("hidden");
    byId("serverQuizModal").classList.add("hidden");
    byId("authPanel").classList.remove("hidden");
    byId("authModal").classList.remove("hidden");
    byId("btnUserOut").classList.toggle("hidden", !addonState.user);
    setMsg(byId("authMsg"), "");
  }

  // ==================== AUTH: MASUK & DAFTAR (USERNAME SAJA) ====================
  byId("authForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = byId("authUser").value.trim();
    const msg = byId("authMsg");
    setMsg(msg, "");

    if (!username) {
      setMsg(msg, "Isi username dulu ya.");
      return;
    }

    try {
      const data = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username }),
      });
      setToken(data.token);
      addonState.user = data.user;
      if (typeof bunyi === "function") bunyi("win");
      applyUserNickname(data.user.username);
      byId("authModal").classList.add("hidden");
      await openMap("peta");
    } catch (err) {
      if (typeof bunyi === "function") bunyi("wrong");
      setMsg(msg, err.message);
    }
  });

  byId("btnAuthRegister").addEventListener("click", async () => {
    const username = byId("authUser").value.trim();
    const msg = byId("authMsg");
    setMsg(msg, "");

    if (!username) {
      setMsg(msg, "Isi username dulu ya.");
      return;
    }

    try {
      const data = await api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ username }),
      });
      setToken(data.token);
      addonState.user = data.user;
      if (typeof bunyi === "function") bunyi("pass");
      applyUserNickname(data.user.username);
      byId("authModal").classList.add("hidden");
      await openMap("peta");
    } catch (err) {
      if (typeof bunyi === "function") bunyi("wrong");
      setMsg(msg, err.message);
    }
  });

  byId("btnUserOut").addEventListener("click", () => {
    setToken("");
    addonState.user = null;
    openAuthScreen();
  });

  // ==================== PETA LEVEL & LEADERBOARD ====================
  async function openMap(tab = "peta") {
    if (!getToken()) {
      openAuthScreen();
      return;
    }

    try {
      const prog = await api("/api/progress");
      addonState.user = prog.user;
      addonState.levels = prog.levels;
      addonState.passedLevels = prog.passedLevels;
      addonState.bestScores = prog.bestScores || {};

      applyUserNickname(prog.user.username);
      byId("mapGreeting").textContent = `Halo, ${prog.user.username}!`;
      byId("mapSub").textContent = `Level lulus: ${prog.passedLevels.length}/${prog.levels.length} · Pilih level kuis atau cerita`;
      byId("mapWarn").classList.add("hidden");

      renderLevelGrid();
      switchMapTab(tab);
      byId("mapModal").classList.remove("hidden");
      await refreshLeaderboard(addonState.lbFilter);
    } catch {
      setToken("");
      addonState.user = null;
      openAuthScreen();
    }
  }

  function renderLevelGrid() {
    const grid = byId("serverLevelGrid");
    grid.innerHTML = "";

    addonState.levels.forEach((lvl) => {
      const card = document.createElement("div");
      const cls = lvl.passed ? "passed" : lvl.unlocked ? "unlocked" : "locked";
      card.className = `addon-lvl-card ${cls}`;

      const statusTxt = lvl.passed ? "✅ Lulus" : lvl.unlocked ? "🔓 Terbuka" : "🔒 Terkunci";
      const best = addonState.bestScores[lvl.level];
      const bestLine = best !== undefined ? `<small><b>Skor terbaik: ${best}</b></small>` : "";
      const btnTxt = lvl.passed ? "Main lagi" : lvl.unlocked ? "Mulai" : "Terkunci";
      const btnStyle = lvl.passed ? "btn-yellow" : lvl.unlocked ? "btn-mint" : "btn-coral";

      card.innerHTML = `
        <div>
          <div class="addon-lvl-top"><span>Level ${lvl.level}</span><span>${statusTxt}</span></div>
          <h5>${esc(lvl.title)}</h5>
          <small>${esc(lvl.subtitle)}</small><br/>
          ${bestLine}
        </div>
        <button type="button" class="btn-3d ${btnStyle} btn-sm addon-full">${btnTxt}</button>
      `;

      card.querySelector("button").addEventListener("click", () => {
        if (!lvl.unlocked) {
          if (typeof bunyi === "function") bunyi("wrong");
          const warn = byId("mapWarn");
          warn.textContent = `Selesaikan Level ${lvl.level - 1} dulu ya.`;
          warn.classList.remove("hidden");
          return;
        }
        startServerQuiz(lvl.level);
      });

      grid.appendChild(card);
    });
  }

  function switchMapTab(tab) {
    const isPeta = tab === "peta";
    byId("tabPeta").classList.toggle("on", isPeta);
    byId("tabBoard").classList.toggle("on", !isPeta);
    byId("panePeta").classList.toggle("hidden", !isPeta);
    byId("paneBoard").classList.toggle("hidden", isPeta);
  }

  byId("tabPeta").addEventListener("click", () => switchMapTab("peta"));
  byId("tabBoard").addEventListener("click", () => {
    switchMapTab("board");
    refreshLeaderboard(addonState.lbFilter);
  });

  byId("btnCloseMap").addEventListener("click", () => byId("mapModal").classList.add("hidden"));
  byId("btnPlayStory").addEventListener("click", () => byId("mapModal").classList.add("hidden"));
  byId("btnOpenMap").addEventListener("click", () => openMap("peta"));
  byId("btnOpenBoard").addEventListener("click", () => openMap("board"));

  byId("lbFilters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-lvl]");
    if (!btn) return;
    addonState.lbFilter = btn.dataset.lvl;
    byId("lbFilters").querySelectorAll("[data-lvl]").forEach((b) => {
      b.classList.toggle("on", b.dataset.lvl === addonState.lbFilter);
    });
    refreshLeaderboard(addonState.lbFilter);
  });

  async function refreshLeaderboard(lvl) {
    const tbody = byId("lbBody");
    try {
      const data = await api(`/api/leaderboard?level=${encodeURIComponent(lvl)}`);
      if (!data.entries.length) {
        tbody.innerHTML = `<tr><td colspan="4">Belum ada skor. Ayo main duluan!</td></tr>`;
        return;
      }
      tbody.innerHTML = data.entries
        .map((r) => {
          const me = r.isCurrentUser ? `<span class="me-pill">Kamu</span>` : "";
          return `<tr class="${r.isCurrentUser ? "is-me" : ""}">
            <td>${r.rank}</td>
            <td>${esc(r.username)}${me}</td>
            <td>Lv ${r.level}</td>
            <td>${r.skor}</td>
          </tr>`;
        })
        .join("");
    } catch {
      tbody.innerHTML = `<tr><td colspan="4">Gagal memuat skor.</td></tr>`;
    }
  }

  // ==================== KUIS SERVER & GAME OVER ====================
  async function startServerQuiz(level) {
    try {
      const data = await api(`/api/levels/${level}/questions`);
      addonState.quiz = {
        level: data.level,
        maxLives: data.maxLives,
        lives: data.maxLives,
        score: 0,
        attemptToken: data.attemptToken,
        questions: data.questions,
        index: 0,
        busy: false,
      };
      byId("mapModal").classList.add("hidden");
      byId("sqPlaying").classList.remove("hidden");
      byId("sqWin").classList.add("hidden");
      byId("sqGameOver").classList.add("hidden");
      byId("serverQuizModal").classList.remove("hidden");
      renderServerQuestion();
    } catch (err) {
      if (typeof bunyi === "function") bunyi("wrong");
      const warn = byId("mapWarn");
      warn.textContent = err.message;
      warn.classList.remove("hidden");
    }
  }

  function hearts(n, max) {
    return "❤️".repeat(Math.max(0, n)) + "🤍".repeat(Math.max(0, max - n));
  }

  function renderServerQuestion() {
    const q = addonState.quiz;
    const item = q.questions[q.index];
    byId("sqLevelPill").textContent = `Level ${q.level}`;
    byId("sqProgPill").textContent = `${q.index + 1}/${q.questions.length}`;
    byId("sqLives").textContent = hearts(q.lives, q.maxLives);
    byId("sqScore").textContent = `Skor: ${q.score}`;
    byId("sqQuestion").textContent = item.soal;
    setMsg(byId("sqFeedback"), "");

    const letters = ["A", "B", "C", "D"];
    const box = byId("sqOptions");
    box.innerHTML = "";
    item.pilihan.forEach((opt, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "addon-opt-btn";
      b.textContent = `${letters[idx] || idx + 1}. ${opt}`;
      b.addEventListener("click", () => submitServerAnswer(b, item.id, idx));
      box.appendChild(b);
    });
  }

  async function submitServerAnswer(btnEl, questionId, selectedIndex) {
    const q = addonState.quiz;
    if (!q || q.busy) return;
    q.busy = true;

    try {
      const res = await api("/api/quiz/answer", {
        method: "POST",
        body: JSON.stringify({
          attemptToken: q.attemptToken,
          questionId,
          selectedIndex,
        }),
      });

      q.attemptToken = res.attemptToken;
      q.score = res.score;
      q.lives = res.lives;

      byId("sqLives").textContent = hearts(q.lives, q.maxLives);
      byId("sqScore").textContent = `Skor: ${q.score}`;

      const fb = byId("sqFeedback");
      setMsg(fb, res.message, res.correct);

      if (res.correct) {
        btnEl.classList.add("is-right");
        byId("sqOptions").querySelectorAll("button").forEach((b) => (b.disabled = true));

        if (res.levelCompleted) {
          if (typeof bunyi === "function") bunyi("pass");
          await api("/api/sessions", {
            method: "POST",
            body: JSON.stringify({ attemptToken: q.attemptToken }),
          });
          setTimeout(() => {
            byId("sqPlaying").classList.add("hidden");
            byId("sqWinTitle").textContent = `🎉 Level ${q.level} Lulus!`;
            byId("sqWinScore").textContent = String(q.score);
            byId("sqNextBtn").classList.toggle("hidden", q.level >= addonState.levels.length);
            byId("sqWin").classList.remove("hidden");
          }, 650);
        } else {
          if (typeof bunyi === "function") bunyi("win");
          setTimeout(() => {
            q.index += 1;
            q.busy = false;
            renderServerQuestion();
          }, 650);
        }
      } else {
        btnEl.classList.add("is-wrong");
        btnEl.disabled = true;

        if (res.gameOver) {
          byId("sqOptions").querySelectorAll("button").forEach((b) => (b.disabled = true));
          if (typeof bunyi === "function") bunyi("gameover");
          await api("/api/sessions", {
            method: "POST",
            body: JSON.stringify({ attemptToken: q.attemptToken }),
          });
          setTimeout(() => {
            byId("sqPlaying").classList.add("hidden");
            byId("sqOverScore").textContent = String(q.score);
            byId("sqGameOver").classList.remove("hidden");
          }, 700);
        } else {
          if (typeof bunyi === "function") bunyi("wrong");
          q.busy = false;
        }
      }
    } catch (err) {
      q.busy = false;
      setMsg(byId("sqFeedback"), err.message, false);
    }
  }

  byId("sqQuit").addEventListener("click", () => {
    byId("serverQuizModal").classList.add("hidden");
    openMap("peta");
  });
  byId("sqNextBtn").addEventListener("click", () => startServerQuiz(addonState.quiz.level + 1));
  byId("sqReplayWinBtn").addEventListener("click", () => startServerQuiz(addonState.quiz.level));
  byId("sqRetryBtn").addEventListener("click", () => startServerQuiz(addonState.quiz.level));
  byId("sqWinMapBtn").addEventListener("click", () => {
    byId("serverQuizModal").classList.add("hidden");
    openMap("peta");
  });
  byId("sqOverMapBtn").addEventListener("click", () => {
    byId("serverQuizModal").classList.add("hidden");
    openMap("peta");
  });

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ==================== INISIALISASI SAAT HALAMAN DIBUKA ====================
  const isDemo = new URLSearchParams(location.search).has("demo");
  if (!isDemo) {
    if (getToken()) {
      openMap("peta");
    } else {
      openAuthScreen();
    }
  }
})();
