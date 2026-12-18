// UI & alur Auth (username saja), Peta Level, Kuis Server, dan Leaderboard

(() => {
  const state = {
    user: null,
    levels: [],
    bestScores: {},
    passedLevels: [],
    lbFilter: "all",
    quiz: null,
  };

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
    store.nick = username;
    persist();
    syncNickUI();
    if (game.scene === "scene-0") startScene0();
    $("btnUserOut").classList.remove("hidden");
  }

  function openAuthScreen() {
    $("mapModal").classList.add("hidden");
    $("serverQuizModal").classList.add("hidden");
    $("authPanel").classList.remove("hidden");
    $("authModal").classList.remove("hidden");
    $("btnUserOut").classList.toggle("hidden", !state.user);
    setMsg($("authMsg"), "");
  }

  async function submitAuth(endpoint, sfx) {
    const username = $("authUser").value.trim();
    const msg = $("authMsg");
    setMsg(msg, "");
    if (!username) {
      setMsg(msg, "Isi username dulu ya.");
      return;
    }

    try {
      const data = await api(endpoint, {
        method: "POST",
        body: JSON.stringify({ username }),
      });
      setToken(data.token);
      state.user = data.user;
      bunyi(sfx);
      applyUserNickname(data.user.username);
      $("authModal").classList.add("hidden");
      await openMap("peta");
    } catch (err) {
      bunyi("wrong");
      setMsg(msg, err.message);
    }
  }

  $("authForm").addEventListener("submit", (e) => {
    e.preventDefault();
    submitAuth("/api/auth/login", "win");
  });
  $("btnAuthRegister").addEventListener("click", () => submitAuth("/api/auth/register", "pass"));

  $("btnUserOut").addEventListener("click", () => {
    setToken("");
    state.user = null;
    openAuthScreen();
  });

  async function openMap(tab = "peta") {
    if (!getToken()) {
      openAuthScreen();
      return;
    }
    try {
      const prog = await api("/api/progress");
      state.user = prog.user;
      state.levels = prog.levels;
      state.passedLevels = prog.passedLevels;
      state.bestScores = prog.bestScores || {};

      applyUserNickname(prog.user.username);
      $("mapGreeting").textContent = `Halo, ${prog.user.username}!`;
      $("mapSub").textContent = `Level lulus: ${prog.passedLevels.length}/${prog.levels.length} · Pilih level kuis atau cerita`;
      $("mapWarn").classList.add("hidden");

      renderLevelGrid();
      switchMapTab(tab);
      $("mapModal").classList.remove("hidden");
      await refreshLeaderboard(state.lbFilter);
    } catch {
      setToken("");
      state.user = null;
      openAuthScreen();
    }
  }

  function renderLevelGrid() {
    const grid = $("serverLevelGrid");
    grid.innerHTML = "";

    state.levels.forEach((lvl) => {
      const card = document.createElement("div");
      const cls = lvl.passed ? "passed" : lvl.unlocked ? "unlocked" : "locked";
      card.className = `addon-lvl-card ${cls}`;

      const statusTxt = lvl.passed ? "✅ Lulus" : lvl.unlocked ? "🔓 Terbuka" : "🔒 Terkunci";
      const best = state.bestScores[lvl.level];
      const bestLine = best !== undefined ? `<small><b>Skor terbaik: ${best}</b></small>` : "";
      const btnTxt = lvl.passed ? "Main lagi" : lvl.unlocked ? "Mulai" : "Terkunci";
      const btnStyle = lvl.passed ? "btn-yellow" : lvl.unlocked ? "btn-mint" : "btn-coral";

      card.innerHTML = `
        <div>
          <div class="addon-lvl-top"><span>Level ${lvl.level}</span><span>${statusTxt}</span></div>
          <h5>${escHtml(lvl.title)}</h5>
          <small>${escHtml(lvl.subtitle)}</small><br/>
          ${bestLine}
        </div>
        <button type="button" class="btn-3d ${btnStyle} btn-sm addon-full">${btnTxt}</button>
      `;

      card.querySelector("button").addEventListener("click", () => {
        if (!lvl.unlocked) {
          bunyi("wrong");
          const warn = $("mapWarn");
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
    $("tabPeta").classList.toggle("on", isPeta);
    $("tabBoard").classList.toggle("on", !isPeta);
    $("panePeta").classList.toggle("hidden", !isPeta);
    $("paneBoard").classList.toggle("hidden", isPeta);
  }

  $("tabPeta").addEventListener("click", () => switchMapTab("peta"));
  $("tabBoard").addEventListener("click", () => {
    switchMapTab("board");
    refreshLeaderboard(state.lbFilter);
  });

  $("btnCloseMap").addEventListener("click", () => $("mapModal").classList.add("hidden"));
  $("btnPlayStory").addEventListener("click", () => $("mapModal").classList.add("hidden"));
  $("btnOpenMap").addEventListener("click", () => openMap("peta"));
  $("btnOpenBoard").addEventListener("click", () => openMap("board"));

  $("lbFilters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-lvl]");
    if (!btn) return;
    state.lbFilter = btn.dataset.lvl;
    $("lbFilters").querySelectorAll("[data-lvl]").forEach((b) => {
      b.classList.toggle("on", b.dataset.lvl === state.lbFilter);
    });
    refreshLeaderboard(state.lbFilter);
  });

  async function refreshLeaderboard(lvl) {
    const tbody = $("lbBody");
    try {
      const data = await api(`/api/leaderboard?level=${encodeURIComponent(lvl)}`);
      if (!data.entries.length) {
        tbody.innerHTML = '<tr><td colspan="4">Belum ada skor. Ayo main duluan!</td></tr>';
        return;
      }
      tbody.innerHTML = data.entries
        .map((r) => {
          const me = r.isCurrentUser ? '<span class="me-pill">Kamu</span>' : "";
          return `<tr class="${r.isCurrentUser ? "is-me" : ""}">
            <td>${r.rank}</td>
            <td>${escHtml(r.username)}${me}</td>
            <td>Lv ${r.level}</td>
            <td>${r.skor}</td>
          </tr>`;
        })
        .join("");
    } catch {
      tbody.innerHTML = '<tr><td colspan="4">Gagal memuat skor.</td></tr>';
    }
  }

  async function startServerQuiz(level) {
    try {
      const data = await api(`/api/levels/${level}/questions`);
      state.quiz = {
        level: data.level,
        maxLives: data.maxLives,
        lives: data.maxLives,
        score: 0,
        attemptToken: data.attemptToken,
        questions: data.questions,
        index: 0,
        busy: false,
      };
      $("mapModal").classList.add("hidden");
      $("sqPlaying").classList.remove("hidden");
      $("sqWin").classList.add("hidden");
      $("sqGameOver").classList.add("hidden");
      $("serverQuizModal").classList.remove("hidden");
      renderServerQuestion();
    } catch (err) {
      bunyi("wrong");
      const warn = $("mapWarn");
      warn.textContent = err.message;
      warn.classList.remove("hidden");
    }
  }

  function hearts(n, max) {
    return "❤️".repeat(Math.max(0, n)) + "🤍".repeat(Math.max(0, max - n));
  }

  function renderServerQuestion() {
    const q = state.quiz;
    const item = q.questions[q.index];
    $("sqLevelPill").textContent = `Level ${q.level}`;
    $("sqProgPill").textContent = `${q.index + 1}/${q.questions.length}`;
    $("sqLives").textContent = hearts(q.lives, q.maxLives);
    $("sqScore").textContent = `Skor: ${q.score}`;
    $("sqQuestion").textContent = item.soal;
    setMsg($("sqFeedback"), "");

    const letters = ["A", "B", "C", "D"];
    const box = $("sqOptions");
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
    const q = state.quiz;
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

      $("sqLives").textContent = hearts(q.lives, q.maxLives);
      $("sqScore").textContent = `Skor: ${q.score}`;
      setMsg($("sqFeedback"), res.message, res.correct);

      if (res.correct) {
        btnEl.classList.add("is-right");
        $("sqOptions").querySelectorAll("button").forEach((b) => (b.disabled = true));

        if (res.levelCompleted) {
          bunyi("pass");
          await api("/api/sessions", {
            method: "POST",
            body: JSON.stringify({ attemptToken: q.attemptToken }),
          });
          setTimeout(() => {
            $("sqPlaying").classList.add("hidden");
            $("sqWinTitle").textContent = `🎉 Level ${q.level} Lulus!`;
            $("sqWinScore").textContent = String(q.score);
            $("sqNextBtn").classList.toggle("hidden", q.level >= state.levels.length);
            $("sqWin").classList.remove("hidden");
          }, 650);
        } else {
          bunyi("win");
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
          $("sqOptions").querySelectorAll("button").forEach((b) => (b.disabled = true));
          bunyi("gameover");
          await api("/api/sessions", {
            method: "POST",
            body: JSON.stringify({ attemptToken: q.attemptToken }),
          });
          setTimeout(() => {
            $("sqPlaying").classList.add("hidden");
            $("sqOverScore").textContent = String(q.score);
            $("sqGameOver").classList.remove("hidden");
          }, 700);
        } else {
          bunyi("wrong");
          q.busy = false;
        }
      }
    } catch (err) {
      q.busy = false;
      setMsg($("sqFeedback"), err.message, false);
    }
  }

  function returnToMap() {
    $("serverQuizModal").classList.add("hidden");
    openMap("peta");
  }

  $("sqQuit").addEventListener("click", returnToMap);
  $("sqWinMapBtn").addEventListener("click", returnToMap);
  $("sqOverMapBtn").addEventListener("click", returnToMap);
  $("sqNextBtn").addEventListener("click", () => startServerQuiz(state.quiz.level + 1));
  $("sqReplayWinBtn").addEventListener("click", () => startServerQuiz(state.quiz.level));
  $("sqRetryBtn").addEventListener("click", () => startServerQuiz(state.quiz.level));

  if (!isDemoMode) {
    if (getToken()) openMap("peta");
    else openAuthScreen();
  }
})();
