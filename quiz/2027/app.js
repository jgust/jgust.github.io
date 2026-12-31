/**
 * NYE 2027 Music Quiz — Main Application
 *
 * Supports all 7 planned quiz parts:
 *   1. '80s–'20s (audio)
 *   2. Guess the Decade (audio, 1pt decade / 3pts exact year)
 *   3. Guess the Connection (3 audio clips per question, 5pts)
 *   4. Guess the Language (foreign cover audio, 1–3pts)
 *   5. Lost in Translation (Icelandic lyrics card, 3pts)
 *   6. Consonants Only (15-second disappearing puzzle, 1pt)
 *   7. Fill in the Blank (highlighted blank quote, 1pt)
 *
 * Flow:
 *   Lobby → Play all questions (Q1 → QN, no scores shown)
 *         → Answer Reveal & Scoring walkthrough (Q1 → QN)
 *         → Final Results Podium!
 */

(function () {
  const STORAGE_KEY = "nye_2027_music_quiz_state_v1";
  const channel = "BroadcastChannel" in window ? new BroadcastChannel("nye_2027_quiz") : null;

  function createInitialState() {
    const scores = {};
    window.QUIZ_CONFIG.defaultTeams.forEach((t) => {
      scores[t.id] = 0;
    });
    return {
      phase: "lobby", // "lobby" | "question" | "reveal" | "finale"
      questionIndex: 0,
      teams: window.QUIZ_CONFIG.defaultTeams.map((t) => ({ ...t, joined: false })),
      scores,
      answers: {},
      updatedAt: Date.now()
    };
  }

  const LocalStore = {
    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return createInitialState();
        return JSON.parse(raw);
      } catch {
        return createInitialState();
      }
    },
    save(nextState) {
      nextState.updatedAt = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      if (channel) channel.postMessage({ type: "STATE_UPDATE", state: nextState });
      state = nextState;
      render();
    },
    reset() {
      this.save(createInitialState());
    }
  };

  let state = LocalStore.load();
  let useSupabase = false;
  let supabaseError = null;
  let hostSession = null;
  let teamTokens = {};
  let localAudioCount = 0;
  let cloudAudioCount = 0;
  let audioUI = { playing: false, progress: 0, currentTime: 0, duration: 8 };
  let activeClipIndex = 0; // for Part 3 multi-clip questions
  let toastMessage = null;
  let toastTimer = null;
  let teamDraft = {};
  let editingQuestionId = null;
  let teamVerified = false;
  let showInviteSheet = false;
  let showJumpSheet = false;

  // Part 6 (Consonants 15s disappearing timer — Host-controlled)
  let consonantTimer = {
    questionId: null,
    status: "ready", // "ready" | "running" | "expired"
    remaining: 15,
    total: 15,
    intervalId: null
  };

  const TEAM_COLORS = ["#f5d07a", "#38bdf8", "#f472b6", "#34d399", "#a78bfa", "#fb923c"];
  const TEAM_EMOJIS = ["✨", "🥂", "🎉", "🎵", "🎸", "🪩", "🔥", "🌟"];

  function showToast(msg) {
    toastMessage = msg;
    clearTimeout(toastTimer);
    render();
    toastTimer = setTimeout(() => {
      toastMessage = null;
      render();
    }, 2800);
  }

  function resetConsonantTimer(q) {
    if (consonantTimer.intervalId) {
      clearInterval(consonantTimer.intervalId);
      consonantTimer.intervalId = null;
    }
    const secs = q?.timerSeconds || 15;
    consonantTimer = {
      questionId: q?.id || null,
      status: "ready",
      remaining: secs,
      total: secs,
      intervalId: null
    };
  }

  function startConsonantTimer(q, shouldBroadcast = true) {
    resetConsonantTimer(q);
    consonantTimer.status = "running";
    if (shouldBroadcast && useSupabase && window.quizBackend) {
      window.quizBackend.broadcastConsonantTimer(q.id, consonantTimer.total);
    }
    const startMs = Date.now();
    const totalMs = consonantTimer.total * 1000;
    render();

    consonantTimer.intervalId = setInterval(() => {
      const elapsed = Date.now() - startMs;
      const left = Math.max(0, (totalMs - elapsed) / 1000);
      consonantTimer.remaining = left;

      const label = document.getElementById("consonant-timer-label");
      const fill = document.getElementById("consonant-timer-fill");
      if (label) label.textContent = `${Math.ceil(left)}s remaining`;
      if (fill) fill.style.width = `${Math.round((left / consonantTimer.total) * 100)}%`;

      if (left <= 0) {
        clearInterval(consonantTimer.intervalId);
        consonantTimer.intervalId = null;
        consonantTimer.status = "expired";
        render();
      }
    }, 100);
  }

  // ---------- Initialize Supabase Connection ----------
  async function initBackend() {
    if (!window.quizBackend || !window.quizBackend.ready) {
      supabaseError = "Supabase JS SDK did not load (check network or ad-blocker for cdn.jsdelivr.net).";
      render();
      return;
    }

    try {
      state = await window.quizBackend.fetchAllState();
      useSupabase = true;
      supabaseError = null;

      hostSession = await window.quizBackend.getSession();
      if (hostSession) {
        await loadHostPrivilegedData();
      }

      window.quizBackend.subscribe(
        async () => {
          try {
            state = await window.quizBackend.fetchAllState();
            render();
          } catch {
            // ignore transient refresh error
          }
        },
        (payload) => {
          if (payload?.questionId) {
            const targetQ = window.QUIZ_QUESTIONS.find((x) => x.id === payload.questionId);
            if (targetQ) startConsonantTimer(targetQ, false);
          }
        }
      );
    } catch (err) {
      console.error("[Supabase init failed]", err);
      useSupabase = false;
      supabaseError = err?.message || err?.error_description || JSON.stringify(err) || "Unknown Supabase error";
    }

    render();
  }

  async function loadHostPrivilegedData() {
    if (!useSupabase || !hostSession) return;
    const [secrets, clips] = await Promise.all([
      window.quizBackend.fetchTeamSecrets(),
      window.quizBackend.listAudioClips()
    ]);
    teamTokens = secrets;
    cloudAudioCount = clips.length;
    window.quizAudio.setCloudFiles(clips);
  }

  if (channel) {
    channel.onmessage = (ev) => {
      if (!useSupabase && ev.data && ev.data.type === "STATE_UPDATE") {
        state = ev.data.state;
        render();
      }
    };
  }

  window.addEventListener("storage", (ev) => {
    if (!useSupabase && ev.key === STORAGE_KEY && ev.newValue) {
      state = JSON.parse(ev.newValue);
      render();
    }
  });

  window.quizAudio.onStateChange = (nextAudio) => {
    audioUI = nextAudio;
    const fill = document.getElementById("audio-progress-fill");
    const eq = document.getElementById("audio-eq");
    const btn = document.getElementById("audio-toggle-btn");
    if (fill) fill.style.width = `${Math.round((audioUI.progress || 0) * 100)}%`;
    if (eq) eq.classList.toggle("playing", !!audioUI.playing);
    if (btn) btn.textContent = audioUI.playing ? "⏸ Pause" : "▶ Play Snippet";
  };

  // ---------- URL Routing ----------
  function getParams() {
    const p = new URLSearchParams(window.location.search);
    return {
      view: p.get("view") || "landing", // "landing" | "host" | "tv" | "team"
      team: p.get("team") || "",
      token: p.get("token") || p.get("code") || ""
    };
  }

  function buildUrl(params) {
    const url = new URL(window.location.href);
    url.search = "";
    Object.entries(params).forEach(([k, v]) => {
      if (v) url.searchParams.set(k, v);
    });
    return url.toString();
  }

  function navigate(params) {
    window.quizAudio.stop();
    window.history.pushState({}, "", buildUrl(params));
    render();
  }

  window.addEventListener("popstate", () => {
    window.quizAudio.stop();
    render();
  });

  // ---------- Helpers ----------
  function currentQuestion() {
    const safeIdx = Math.min(Math.max(0, state.questionIndex), window.QUIZ_QUESTIONS.length - 1);
    return window.QUIZ_QUESTIONS[safeIdx] || window.QUIZ_QUESTIONS[0];
  }

  function currentPartInfo(q) {
    return (window.QUIZ_PARTS || []).find((p) => p.part === q.part) || null;
  }

  function getQuestionAnswers(qId) {
    return state.answers[qId] || {};
  }

  function sortedLeaderboard() {
    return [...state.teams].sort((a, b) => (state.scores[b.id] || 0) - (state.scores[a.id] || 0));
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatAnswerText(val) {
    if (val === null || val === undefined) return "";
    if (typeof val === "string") return val;
    if (typeof val === "object") return Object.values(val).filter(Boolean).join(" • ");
    return String(val);
  }

  function isHostUnlocked() {
    const pinOk = sessionStorage.getItem("nye27_host_unlocked") === "1";
    if (useSupabase) return Boolean(hostSession) && pinOk;
    return pinOk;
  }

  function isTvUnlocked() {
    return sessionStorage.getItem("nye27_tv_unlocked") === "1";
  }

  // ---------- Host Actions ----------
  async function goToState(phase, questionIndex = state.questionIndex) {
    window.quizAudio.stop();
    activeClipIndex = 0;
    const targetQ = window.QUIZ_QUESTIONS[questionIndex];
    if (targetQ?.format === "consonants") {
      resetConsonantTimer(targetQ);
    } else if (consonantTimer.intervalId) {
      resetConsonantTimer(null);
    }

    if (useSupabase) {
      try {
        await window.quizBackend.updateQuizState(phase, questionIndex);
        state = await window.quizBackend.fetchAllState();
        render();
      } catch (err) {
        showToast("Sync error: " + err.message);
      }
    } else {
      LocalStore.save({ ...state, phase, questionIndex });
    }
  }

  async function awardManualPoints(teamId, pts) {
    const q = currentQuestion();
    const existing = getQuestionAnswers(q.id)[teamId];
    const prevPts = existing?.awardedPoints || 0;
    const newTotal = (state.scores[teamId] || 0) - prevPts + pts;

    if (useSupabase) {
      try {
        await window.quizBackend.awardPoints(
          q.id,
          teamId,
          pts,
          newTotal,
          existing ? existing.value : "(No answer)"
        );
        state = await window.quizBackend.fetchAllState();
        render();
      } catch (err) {
        showToast("Scoring error: " + err.message);
      }
    } else {
      const next = structuredClone(state);
      if (!next.answers[q.id]) next.answers[q.id] = {};
      if (!next.answers[q.id][teamId]) {
        next.answers[q.id][teamId] = { value: "(No answer)", submittedAt: Date.now() };
      }
      next.answers[q.id][teamId].awardedPoints = pts;
      next.scores[teamId] = newTotal;
      LocalStore.save(next);
    }
  }

  async function hostStepForward() {
    const total = window.QUIZ_QUESTIONS.length;
    if (state.phase === "lobby") {
      await goToState("question", 0);
    } else if (state.phase === "question") {
      if (state.questionIndex + 1 < total) {
        await goToState("question", state.questionIndex + 1);
      } else {
        await goToState("reveal", 0);
      }
    } else if (state.phase === "reveal") {
      if (state.questionIndex + 1 < total) {
        await goToState("reveal", state.questionIndex + 1);
      } else {
        await goToState("finale", total - 1);
      }
    }
  }

  async function hostStepBack() {
    const total = window.QUIZ_QUESTIONS.length;
    if (state.phase === "question") {
      if (state.questionIndex > 0) await goToState("question", state.questionIndex - 1);
      else await goToState("lobby", 0);
    } else if (state.phase === "reveal") {
      if (state.questionIndex > 0) await goToState("reveal", state.questionIndex - 1);
      else await goToState("question", total - 1);
    } else if (state.phase === "finale") {
      await goToState("reveal", total - 1);
    }
  }

  async function resetQuiz() {
    window.quizAudio.stop();
    if (useSupabase) {
      try {
        await window.quizBackend.resetQuiz();
        state = await window.quizBackend.fetchAllState();
        showToast("Quiz reset to Lobby!");
        render();
      } catch (err) {
        showToast("Reset failed: " + err.message);
      }
    } else {
      LocalStore.reset();
      showToast("Demo state reset!");
    }
  }

  function makeTeamId(name) {
    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 18) || "team";
    const suffix = Math.random().toString(36).slice(2, 6);
    return `${base}-${suffix}`;
  }

  function makeTeamToken() {
    return `${Math.random().toString(36).slice(2, 6)}-2027`;
  }

  async function addTeam(name, emoji) {
    const cleanName = name.trim();
    if (!cleanName) return;

    const id = makeTeamId(cleanName);
    const token = makeTeamToken();
    const color = TEAM_COLORS[state.teams.length % TEAM_COLORS.length];
    const teamObj = {
      id,
      name: cleanName,
      emoji: emoji || TEAM_EMOJIS[state.teams.length % TEAM_EMOJIS.length],
      color,
      joined: false,
      sortOrder: state.teams.length + 1
    };

    if (useSupabase) {
      try {
        await window.quizBackend.addTeam(teamObj, token);
        teamTokens[id] = token;
        state = await window.quizBackend.fetchAllState();
        showToast(`Added "${cleanName}"!`);
        render();
      } catch (err) {
        showToast("Could not add team: " + err.message);
      }
    } else {
      const next = structuredClone(state);
      next.teams.push(teamObj);
      next.scores[id] = 0;
      teamTokens[id] = token;
      LocalStore.save(next);
      showToast(`Added "${cleanName}"!`);
    }
  }

  async function removeTeam(teamId) {
    const target = state.teams.find((t) => t.id === teamId);
    if (!target) return;

    if (useSupabase) {
      try {
        await window.quizBackend.removeTeam(teamId);
        delete teamTokens[teamId];
        state = await window.quizBackend.fetchAllState();
        showToast(`Removed "${target.name}"`);
        render();
      } catch (err) {
        showToast("Could not remove team: " + err.message);
      }
    } else {
      const next = structuredClone(state);
      next.teams = next.teams.filter((t) => t.id !== teamId);
      delete next.scores[teamId];
      Object.values(next.answers).forEach((qMap) => {
        delete qMap[teamId];
      });
      delete teamTokens[teamId];
      LocalStore.save(next);
      showToast(`Removed "${target.name}"`);
    }
  }

  // ---------- Team Actions ----------
  async function verifyAndJoinTeam(teamId, token) {
    if (useSupabase) {
      try {
        const ok = await window.quizBackend.joinTeam(teamId, token);
        teamVerified = ok;
        if (ok) {
          state = await window.quizBackend.fetchAllState();
        } else {
          showToast("Invalid team link or code.");
        }
        render();
        return ok;
      } catch (err) {
        showToast("Could not join: " + err.message);
        return false;
      }
    } else {
      const next = structuredClone(state);
      const t = next.teams.find((x) => x.id === teamId);
      if (t) t.joined = true;
      teamVerified = true;
      LocalStore.save(next);
      return true;
    }
  }

  async function submitTeamAnswer(teamId, token, rawText) {
    const q = currentQuestion();
    const cleanText = String(rawText ?? "").trim().slice(0, 500);
    if (!cleanText) return;

    if (useSupabase) {
      try {
        const ok = await window.quizBackend.submitAnswer(teamId, token, q.id, cleanText);
        if (!ok) {
          showToast("Invalid team token — please reopen your invite link.");
          return;
        }
        editingQuestionId = null;
        teamDraft[q.id] = cleanText;
        state = await window.quizBackend.fetchAllState();
        showToast("Answer saved!");
        render();
      } catch (err) {
        showToast("Submit error: " + err.message);
      }
    } else {
      const next = structuredClone(state);
      if (!next.answers[q.id]) next.answers[q.id] = {};
      next.answers[q.id][teamId] = { value: cleanText, submittedAt: Date.now() };
      editingQuestionId = null;
      teamDraft[q.id] = cleanText;
      LocalStore.save(next);
      showToast("Answer saved!");
    }
  }

  // ---------- Keyboard Shortcuts ----------
  document.addEventListener("keydown", (e) => {
    const { view } = getParams();
    if (view !== "host" || !isHostUnlocked()) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;

    const q = currentQuestion();
    if (e.code === "Space" && (state.phase === "question" || state.phase === "reveal")) {
      if (q.audioFile || q.audioClips) {
        e.preventDefault();
        const clip = q.audioClips ? q.audioClips[activeClipIndex] : null;
        window.quizAudio.toggle(q, clip);
      }
    } else if (e.code === "ArrowRight") {
      hostStepForward();
    } else if (e.code === "ArrowLeft") {
      hostStepBack();
    }
  });

  // =========================================================
  //  VIEWS
  // =========================================================

  function renderStatusPill() {
    if (useSupabase) {
      return `<span class="pill green">● Live Supabase Sync Connected</span>`;
    }
    return `<span class="pill pink">● Local Demo Mode</span>`;
  }

  function renderLanding() {
    const cfg = window.QUIZ_CONFIG;
    return `
      <div class="container">
        <div class="hero">
          ${renderStatusPill()}
          <h1 class="title-xl">${escapeHtml(cfg.title)}</h1>
          <p class="subtitle" style="max-width: 640px;">
            7 unique music quiz rounds operated straight from your phone (mirrored to your TV)
            while family teams answer from their phones. Points stay hidden until the grand reveal!
          </p>
        </div>

        ${supabaseError ? `
          <div class="card" style="margin-bottom: 20px; border-color: rgba(244, 114, 182, 0.4);">
            <span class="eyebrow" style="color: var(--accent-pink);">Supabase Connection Issue</span>
            <p class="subtitle" style="margin-top: 6px;">
              Could not connect to Supabase live tables — running in local demo mode.
            </p>
            <p class="mono" style="margin-top: 8px; font-size: 0.82rem; color: var(--accent-red); word-break: break-word;">
              Error: ${escapeHtml(supabaseError)}
            </p>
          </div>
        ` : ""}

        <div class="mode-grid">
          <div class="card mode-card">
            <div class="stack">
              <div class="mode-icon">📱</div>
              <span class="eyebrow">Host Phone (Mirror to TV)</span>
              <h2 class="title-lg">Host + TV Screen</h2>
              <p class="subtitle">
                Create teams, share unique links, play private audio clips, run 15s consonant
                timers, and score answers during the grand reveal.
              </p>
            </div>
            <div class="row" style="margin-top: 16px;">
              <button class="btn-primary btn-lg" style="width:100%;" data-nav="host">
                Open Host View
              </button>
            </div>
          </div>

          <div class="card mode-card">
            <div class="stack">
              <div class="mode-icon">📺</div>
              <span class="eyebrow">Optional Separate TV Screen</span>
              <h2 class="title-lg">Clean TV Display</h2>
              <p class="subtitle">
                Open on a Smart TV or iPad connected to the TV for a clean display with zero host
                controls while operating privately from your phone.
              </p>
            </div>
            <div class="row" style="margin-top: 16px;">
              <button class="btn-secondary btn-lg" style="width:100%;" data-nav="tv">
                Open Clean TV Display
              </button>
            </div>
          </div>

          <div class="card mode-card">
            <div class="stack">
              <div class="mode-icon">🎉</div>
              <span class="eyebrow">For Family Phones</span>
              <h2 class="title-lg">Team Answer Pad</h2>
              <p class="subtitle">
                Family members tap their unique invite link (or enter their team code) to type
                freeform answers for all 7 parts.
              </p>
            </div>
            <div class="row" style="margin-top: 16px;">
              <button class="btn-secondary btn-lg" style="width:100%;" data-nav="team">
                Join as a Team
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderTvPinGate() {
    return `
      <div class="container container-narrow" style="margin-top: 8vh;">
        <div class="card stack text-center">
          <div class="mode-icon">📺</div>
          <span class="eyebrow">TV Display Lock</span>
          <h1 class="title-lg">Enter TV PIN</h1>
          <p class="subtitle">Enter the 4-digit TV PIN to open the live quiz display.</p>
          <form id="tv-pin-form" class="stack" style="margin-top: 8px;">
            <input type="password" inputmode="numeric" id="tv-pin-input" placeholder="Enter TV PIN" autocomplete="off" autofocus required />
            <button type="submit" class="btn-primary btn-lg">Unlock TV Display</button>
          </form>
          <button class="btn-ghost" data-nav="landing">← Back to Home</button>
        </div>
      </div>
    `;
  }

  function renderHostLoginGate() {
    if (useSupabase) {
      return `
        <div class="container container-narrow" style="margin-top: 6vh;">
          <div class="card stack text-center">
            <div class="mode-icon">🔐</div>
            <span class="eyebrow">Host Login</span>
            <h1 class="title-lg">Unlock Host Controls</h1>
            <p class="subtitle">
              Enter the Host PIN and sign in with your Supabase Host account to control the quiz
              and play private audio clips.
            </p>
            <form id="host-supabase-login" class="stack" style="margin-top: 8px; text-align:left;">
              <div>
                <label for="host-pin-input">Host PIN</label>
                <input type="password" inputmode="numeric" id="host-pin-input" placeholder="Enter Host PIN" autocomplete="off" required />
              </div>
              ${!hostSession ? `
                <div>
                  <label for="host-email">Email</label>
                  <input type="text" id="host-email" placeholder="you@example.com" autocomplete="username" required />
                </div>
                <div>
                  <label for="host-password">Password</label>
                  <input type="password" id="host-password" placeholder="••••••••" autocomplete="current-password" required />
                </div>
              ` : ""}
              <button type="submit" class="btn-primary btn-lg" style="margin-top:4px;">Unlock Host View</button>
            </form>
            <button class="btn-ghost" data-nav="landing">← Back to Home</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="container container-narrow" style="margin-top: 8vh;">
        <div class="card stack text-center">
          <div class="mode-icon">🔐</div>
          <span class="eyebrow">Host Lock</span>
          <h1 class="title-lg">Enter Host PIN</h1>
          <form id="host-pin-form" class="stack" style="margin-top: 8px;">
            <input type="password" inputmode="numeric" id="host-pin-input" placeholder="Enter Host PIN" autocomplete="off" autofocus required />
            <button type="submit" class="btn-primary btn-lg">Unlock Host Screen</button>
          </form>
          <button class="btn-ghost" data-nav="landing">← Back to Home</button>
        </div>
      </div>
    `;
  }

  function renderAudioPlayer(q, isHost) {
    // Part 3: Multi-clip player (Song 1 / Song 2 / Song 3)
    if (q.audioClips && q.audioClips.length > 0) {
      const clip = q.audioClips[activeClipIndex] || q.audioClips[0];
      const srcType = window.quizAudio.getSourceType(clip.file);
      const sourceLabel =
        srcType === "local"
          ? `Local: ${clip.file}`
          : srcType === "cloud"
            ? `Supabase: ${clip.file}`
            : `Demo synth (${clip.file})`;

      return `
        <div class="stack" style="gap: 10px;">
          <div class="clip-picker">
            ${q.audioClips.map((c, idx) => `
              <button
                class="${idx === activeClipIndex ? "btn-primary" : "btn-secondary"} btn-sm"
                data-select-clip="${idx}"
              >🎵 ${escapeHtml(c.label)}</button>
            `).join("")}
          </div>
          <div class="audio-bar">
            ${isHost ? `
              <button class="btn-primary btn-lg" id="audio-toggle-btn">
                ${audioUI.playing ? "⏸ Pause" : `▶ Play ${escapeHtml(clip.label)}`}
              </button>
            ` : `<span class="pill cyan">🔊 Audio playing on Host</span>`}
            <div class="eq-bars ${audioUI.playing ? "playing" : ""}" id="audio-eq">
              <span></span><span></span><span></span><span></span><span></span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" id="audio-progress-fill" style="width:${Math.round((audioUI.progress || 0) * 100)}%"></div>
            </div>
            <span class="muted" style="font-size: 0.8rem;">${escapeHtml(sourceLabel)}</span>
          </div>
        </div>
      `;
    }

    if (!q.audioFile) return "";

    const srcType = window.quizAudio.getSourceType(q.audioFile);
    const sourceLabel =
      srcType === "local"
        ? `Local clip: ${q.audioFile}`
        : srcType === "cloud"
          ? `Private Supabase clip: ${q.audioFile}`
          : `Demo synth (upload "${q.audioFile}" to Supabase quiz-audio)`;

    return `
      <div class="audio-bar">
        ${isHost ? `
          <button class="btn-primary btn-lg" id="audio-toggle-btn">
            ${audioUI.playing ? "⏸ Pause" : "▶ Play Snippet"}
          </button>
        ` : `<span class="pill cyan">🔊 Audio playing on Host</span>`}
        <div class="eq-bars ${audioUI.playing ? "playing" : ""}" id="audio-eq">
          <span></span><span></span><span></span><span></span><span></span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" id="audio-progress-fill" style="width:${Math.round((audioUI.progress || 0) * 100)}%"></div>
        </div>
        <span class="muted" style="font-size: 0.8rem;">${escapeHtml(sourceLabel)}</span>
      </div>
    `;
  }

  function renderQuestionFormatContent(q, isHost, isReveal) {
    // Part 5: Icelandic Google-translated lyrics
    if (q.format === "lyrics") {
      return `
        <div class="lyrics-card">${escapeHtml(q.lyrics || "")}</div>
        ${isReveal && q.audioFile ? renderAudioPlayer(q, isHost) : ""}
      `;
    }

    // Part 6: Consonants-only with 15-second disappearing timer
    if (q.format === "consonants") {
      if (isReveal) {
        return `
          <div class="consonants-box">
            <span class="eyebrow">The Consonants Clue</span>
            <div class="consonants-letters">${escapeHtml(q.consonants || "")}</div>
          </div>
        `;
      }

      if (consonantTimer.questionId !== q.id) {
        resetConsonantTimer(q);
      }

      if (consonantTimer.status === "ready") {
        return `
          <div class="consonants-box">
            <span class="eyebrow">Eyes on the TV!</span>
            <p class="subtitle">The consonants will appear for <strong>${q.timerSeconds || 15} seconds</strong> and then vanish.</p>
            ${isHost ? `
              <button class="btn-primary btn-lg" id="start-consonant-timer-btn">
                ⏱ Show Consonants (${q.timerSeconds || 15}s)
              </button>
            ` : `<span class="pill">Waiting for Host to start timer...</span>`}
          </div>
        `;
      }

      if (consonantTimer.status === "running") {
        const pct = Math.round((consonantTimer.remaining / consonantTimer.total) * 100);
        return `
          <div class="consonants-box">
            <div class="consonants-letters">${escapeHtml(q.consonants || "")}</div>
            <div class="timer-bar-track">
              <div class="timer-bar-fill" id="consonant-timer-fill" style="width:${pct}%"></div>
            </div>
            <span class="pill pink" id="consonant-timer-label">${Math.ceil(consonantTimer.remaining)}s remaining</span>
          </div>
        `;
      }

      return `
        <div class="consonants-box">
          <div style="font-size: 2.2rem;">💨</div>
          <h3 class="title-lg">Time's Up!</h3>
          <p class="subtitle">The title has vanished — lock in your best guess on your phones!</p>
          ${isHost ? `
            <button class="btn-secondary btn-sm" id="start-consonant-timer-btn">↺ Show Again (${q.timerSeconds || 15}s)</button>
          ` : ""}
        </div>
      `;
    }

    // Part 7: Fill in the Blank
    if (q.format === "blank") {
      return `
        <div class="blank-card">
          ${escapeHtml(q.blankBefore || "")}<span class="blank-slot">${isReveal ? escapeHtml(q.answerDisplay) : "________"}</span>${escapeHtml(q.blankAfter || "")}
        </div>
      `;
    }

    // Parts 1, 2, 3, 4: Audio player
    return renderAudioPlayer(q, isHost);
  }

  function renderInviteSheet() {
    if (!showInviteSheet) return "";
    return `
      <div class="card" style="margin-bottom: 18px; border-color: var(--border-strong);">
        <div class="row-between">
          <div>
            <span class="eyebrow">Manage Teams & Invite Links</span>
            <h3 style="margin-top: 4px;">Teams (${state.teams.length})</h3>
          </div>
          <button class="btn-ghost btn-sm" id="close-invites-btn">✕ Close</button>
        </div>

        <form id="add-team-form" class="row" style="margin-top: 14px; align-items: stretch;">
          <select id="new-team-emoji" aria-label="Team emoji" style="padding: 10px 12px; border-radius: var(--radius-sm); border: 1px solid var(--border-subtle); background: rgba(7, 11, 24, 0.75); color: var(--text-main); font-size: 1.15rem;">
            ${TEAM_EMOJIS.map((e) => `<option value="${e}">${e}</option>`).join("")}
          </select>
          <input type="text" id="new-team-name" placeholder="New team name (e.g. Team Champagne)" style="flex: 1; min-width: 180px;" required />
          <button type="submit" class="btn-primary">+ Add Team</button>
        </form>

        <div class="team-link-list">
          ${state.teams.length === 0 ? `
            <p class="subtitle">No teams yet — add 2, 3, or 4+ teams above to generate their invite links.</p>
          ` : state.teams.map((t) => {
      const token = teamTokens[t.id] || window.QUIZ_CONFIG.roomCode;
      const link = buildUrl({ view: "team", team: t.id, token });
      return `
              <div class="team-link-item">
                <div class="row-between">
                  <strong>${t.emoji} ${escapeHtml(t.name)}</strong>
                  <div class="row" style="gap: 6px;">
                    <span class="pill ${t.joined ? "green" : ""}">${t.joined ? "Joined" : "Ready"}</span>
                    <button class="btn-ghost btn-sm" style="padding: 4px 8px; color: var(--accent-red);" data-remove-team="${t.id}" title="Remove team">✕</button>
                  </div>
                </div>
                <div class="team-link-url">${escapeHtml(link)}</div>
                <div class="row">
                  <button class="btn-primary btn-sm" data-copy="${escapeHtml(link)}">Copy Link</button>
                  <a class="btn btn-secondary btn-sm" href="${escapeHtml(link)}" target="_blank">Test ↗</a>
                </div>
              </div>
            `;
    }).join("")}
        </div>
        <div class="row-between" style="margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border-subtle);">
          <button class="btn-danger btn-sm" id="reset-quiz-btn">↺ Reset Scores & Answers</button>
          ${useSupabase ? `<button class="btn-ghost btn-sm" id="host-signout-btn">Sign Out</button>` : ""}
        </div>
      </div>
    `;
  }

  function renderJumpSheet() {
    if (!showJumpSheet) return "";
    return `
      <div class="card" style="margin-bottom: 18px; border-color: var(--border-strong);">
        <div class="row-between">
          <div>
            <span class="eyebrow">Quick Jump</span>
            <h3 style="margin-top: 4px;">Jump to Any Part or Phase</h3>
          </div>
          <button class="btn-ghost btn-sm" id="close-jump-btn">✕ Close</button>
        </div>
        <div class="stack" style="margin-top: 12px; gap: 10px;">
          ${(window.QUIZ_PARTS || []).map((p) => {
      const firstIdx = window.QUIZ_QUESTIONS.findIndex((q) => q.part === p.part);
      if (firstIdx === -1) return "";
      const count = window.QUIZ_QUESTIONS.filter((q) => q.part === p.part).length;
      return `
              <div class="row-between card-subtle" style="padding: 12px 14px;">
                <div>
                  <strong>${escapeHtml(p.title)}</strong>
                  <div class="muted" style="font-size: 0.82rem;">${count} ${count === 1 ? "question" : "questions"} • ${escapeHtml(p.rules)}</div>
                </div>
                <div class="row">
                  <button class="btn-secondary btn-sm" data-jump-phase="question" data-jump-idx="${firstIdx}">Quiz</button>
                  <button class="btn-primary btn-sm" data-jump-phase="reveal" data-jump-idx="${firstIdx}">Reveal</button>
                </div>
              </div>
            `;
    }).join("")}
        </div>
      </div>
    `;
  }

  function renderTvOrHost(isHost) {
    if (isHost && !isHostUnlocked()) return renderHostLoginGate();
    if (!isHost && !isTvUnlocked()) return renderTvPinGate();

    const cfg = window.QUIZ_CONFIG;
    const total = window.QUIZ_QUESTIONS.length;
    const q = currentQuestion();
    const partInfo = currentPartInfo(q);
    const qAnswers = getQuestionAnswers(q.id);
    const answeredCount = Object.keys(qAnswers).length;
    const totalTeams = state.teams.length;
    const scoreOpts = q.scoreOptions || [0, 1, 2];

    let stageHtml = "";

    if (state.phase === "lobby") {
      stageHtml = `
        <div class="tv-stage text-center" style="align-items:center;">
          <span class="pill">🥂 ${escapeHtml(cfg.subtitle)}</span>
          <h1 class="title-xl">${escapeHtml(cfg.title)}</h1>
          <p class="subtitle" style="max-width: 620px; font-size: 1.05rem;">
            Tap your unique team link on your phone to join!
            We'll play through all 7 parts first, then reveal answers and award points at the end.
          </p>
          <div class="submissions-grid" style="width:100%; margin-top: 8px;">
            ${state.teams.map((t) => `
              <div class="submission-card ${t.joined ? "scored-correct" : ""}">
                <div class="row-between">
                  <strong style="font-size:1.1rem;">${t.emoji} ${escapeHtml(t.name)}</strong>
                  <span class="pill ${t.joined ? "green" : ""}">${t.joined ? "● Joined" : "Waiting..."}</span>
                </div>
              </div>
            `).join("")}
          </div>
          ${isHost ? `
            <div class="row" style="margin-top: 10px;">
              <button class="btn-secondary btn-lg" id="lobby-manage-teams-btn">👥 Add / Edit Teams</button>
              <button class="btn-primary btn-lg" id="start-quiz-btn" ${state.teams.length === 0 ? "disabled" : ""}>🚀 Start Part 1</button>
            </div>
          ` : ""}
        </div>
      `;
    } else if (state.phase === "question") {
      stageHtml = `
        <div class="tv-stage">
          <div class="row-between">
            <div class="row">
              <span class="pill">${escapeHtml(q.round)}</span>
              <span class="pill cyan">Q${state.questionIndex + 1} / ${total}</span>
            </div>
            <span class="pill green">📥 ${answeredCount} / ${totalTeams} Answered</span>
          </div>

          ${partInfo ? `<p class="muted" style="font-size: 0.9rem;">${escapeHtml(partInfo.rules)}</p>` : ""}

          <h2 class="tv-question-text">${escapeHtml(q.prompt)}</h2>
          ${q.bonusPrompt ? `
            <div class="card-subtle" style="border-color: var(--border-strong); background: rgba(245, 208, 122, 0.08);">
              <strong style="color: var(--gold-bright);">✨ ${escapeHtml(q.bonusPrompt)}</strong>
            </div>
          ` : ""}

          ${renderQuestionFormatContent(q, isHost, false)}

          <div class="row">
            ${state.teams.map((t) => {
        const done = Boolean(qAnswers[t.id]);
        return `<span class="pill ${done ? "green" : ""}">${t.emoji} ${escapeHtml(t.name)} ${done ? "✓ Answered" : "…"}</span>`;
      }).join("")}
          </div>
        </div>
      `;
    } else if (state.phase === "reveal") {
      stageHtml = `
        <div class="tv-stage">
          <div class="row-between">
            <div class="row">
              <span class="pill green">✨ Answer Reveal • Q${state.questionIndex + 1} / ${total}</span>
              <span class="pill">${escapeHtml(q.round)}</span>
            </div>
            <span class="pill pink">Points: ${scoreOpts.join(" / ")}</span>
          </div>

          <div class="card-subtle" style="border-color: var(--accent-green); background: rgba(52, 211, 153, 0.10);">
            <span class="eyebrow" style="color: var(--accent-green);">Correct Answer</span>
            <div class="title-lg" style="margin-top: 6px;">${escapeHtml(q.answerDisplay)}</div>
            ${q.bonusAnswer ? `<div style="margin-top: 6px; font-weight: 700; color: var(--gold-bright);">✨ ${escapeHtml(q.bonusAnswer)}</div>` : ""}
            ${q.funFact ? `<p class="subtitle" style="margin-top: 8px;">💡 ${escapeHtml(q.funFact)}</p>` : ""}
          </div>

          ${renderQuestionFormatContent(q, isHost, true)}

          <div>
            <span class="eyebrow">What Each Team Answered</span>
            <div class="submissions-grid" style="margin-top: 10px;">
              ${state.teams.map((t) => {
        const sub = qAnswers[t.id];
        const text = sub ? formatAnswerText(sub.value) : "(No answer)";
        const awarded = sub?.awardedPoints;
        return `
                  <div class="submission-card ${awarded > 0 ? "scored-correct" : ""}">
                    <div class="row-between">
                      <strong>${t.emoji} ${escapeHtml(t.name)}</strong>
                      <span class="pill ${awarded > 0 ? "green" : ""}">
                        ${awarded !== undefined ? `+${awarded} pts` : "Not scored"}
                      </span>
                    </div>
                    <div style="font-size: 1rem; color: var(--text-main); white-space: pre-wrap; padding: 6px 0;">
                      ${escapeHtml(text)}
                    </div>
                    ${isHost ? `
                      <div class="row" style="margin-top: 4px;">
                        ${scoreOpts.map((pts) => `
                          <button
                            class="btn-sm ${awarded === pts ? "btn-primary" : "btn-secondary"}"
                            data-award-team="${t.id}"
                            data-award-pts="${pts}"
                          >${pts === 0 ? "0" : `+${pts}`}</button>
                        `).join("")}
                      </div>
                    ` : ""}
                  </div>
                `;
      }).join("")}
            </div>
          </div>
        </div>
      `;
    } else if (state.phase === "finale") {
      const board = sortedLeaderboard();
      stageHtml = `
        <div class="tv-stage">
          <div class="text-center stack" style="align-items:center;">
            <span class="pill">🏆 Happy New Year 2027!</span>
            <h1 class="title-xl">Final Results!</h1>
          </div>
          <div class="leaderboard-list">
            ${board.map((t, idx) => `
              <div class="leaderboard-row ${idx === 0 ? "rank-1" : ""}">
                <div class="row">
                  <span style="font-size:1.5rem; width: 36px;">${idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`}</span>
                  <span>${t.emoji} ${escapeHtml(t.name)}</span>
                </div>
                <span class="score-badge">${state.scores[t.id] || 0} pts</span>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }

    let nextLabel = "Next →";
    if (state.phase === "lobby") nextLabel = "Start Q1 →";
    else if (state.phase === "question") {
      nextLabel = state.questionIndex + 1 < total ? `Next (Q${state.questionIndex + 2}) →` : "✨ Reveal Answers →";
    } else if (state.phase === "reveal") {
      nextLabel = state.questionIndex + 1 < total ? `Next Reveal (Q${state.questionIndex + 2}) →` : "🏆 Final Scores →";
    }

    return `
      <div class="tv-shell">
        <header class="tv-topbar">
          <div class="row">
            <button class="btn-ghost btn-sm" data-nav="landing">←</button>
            <strong>🎵 NYE 2027</strong>
            ${useSupabase ? `<span class="pill green">Live</span>` : `<span class="pill pink">Demo</span>`}
          </div>
          ${isHost ? `
            <div class="row">
              <input type="file" id="audio-files-input" class="hidden-input" multiple accept="audio/*" />
              <button class="btn-secondary btn-sm" id="load-audio-btn">
                🎧 ${localAudioCount > 0 ? `${localAudioCount} Local` : cloudAudioCount > 0 ? `${cloudAudioCount} Cloud` : "Clips"}
              </button>
              <button class="btn-secondary btn-sm" id="toggle-jump-btn">📋 Parts</button>
              <button class="btn-secondary btn-sm" id="toggle-invites-btn">🔗 Teams</button>
            </div>
          ` : `<span class="pill cyan">TV Display</span>`}
        </header>

        <main class="tv-main">
          ${isHost ? renderInviteSheet() : ""}
          ${isHost ? renderJumpSheet() : ""}
          ${stageHtml}
        </main>

        ${isHost ? `
          <footer class="host-dock">
            <div class="host-dock-group">
              <button class="btn-secondary btn-sm" id="dock-lobby">Lobby</button>
              <button class="btn-secondary btn-sm" id="dock-prev" ${state.phase === "lobby" ? "disabled" : ""}>← Back</button>
            </div>
            <div class="host-dock-group">
              <span class="muted" style="font-size:0.85rem;">
                ${state.phase === "lobby" ? "Lobby"
          : state.phase === "question" ? `Quiz: Q${state.questionIndex + 1}/${total}`
            : state.phase === "reveal" ? `Reveal: Q${state.questionIndex + 1}/${total}`
              : "Final Scores"}
              </span>
              ${state.phase !== "finale" ? `
                <button class="btn-primary btn-sm" id="dock-next">${nextLabel}</button>
              ` : `
                <button class="btn-secondary btn-sm" id="dock-jump-reveal">← Back to Reveals</button>
              `}
            </div>
          </footer>
        ` : ""}
      </div>
    `;
  }

  function renderTeamView() {
    const params = getParams();
    const cfg = window.QUIZ_CONFIG;
    const total = window.QUIZ_QUESTIONS.length;

    if (params.team && params.token && !teamVerified) {
      setTimeout(() => verifyAndJoinTeam(params.team, params.token), 0);
      return `
        <div class="team-shell" style="justify-content:center;">
          <div class="card stack text-center">
            <div style="font-size: 2.5rem;">🥂</div>
            <h2 class="title-lg">Joining Quiz Room...</h2>
            <p class="subtitle">Checking your team invite link.</p>
          </div>
        </div>
      `;
    }

    if (!params.team || !params.token || !teamVerified) {
      return `
        <div class="team-shell" style="justify-content:center;">
          <div class="card stack">
            <span class="eyebrow">🥂 ${escapeHtml(cfg.title)}</span>
            <h1 class="title-lg">Join With Your Team</h1>
            <p class="subtitle">Select your team and enter the secret team code from the host.</p>
            <form id="team-join-form" class="stack">
              <div>
                <label>Choose Your Team</label>
                <div class="stack" style="gap: 8px; margin-top: 6px;">
                  ${state.teams.map((t) => `
                    <button type="button" class="team-choice-btn ${params.team === t.id ? "selected" : ""}" data-pick-team="${t.id}">
                      <span>${t.emoji}</span>
                      <strong>${escapeHtml(t.name)}</strong>
                    </button>
                  `).join("")}
                </div>
              </div>
              <div>
                <label for="join-code">Team Code</label>
                <input type="text" id="join-code" value="${escapeHtml(params.token)}" placeholder="e.g. spk-2027" required />
              </div>
              <input type="hidden" id="join-team-id" value="${escapeHtml(params.team || state.teams[0]?.id || "")}" />
              <button type="submit" class="btn-primary btn-lg">Enter Quiz Room</button>
            </form>
            <button class="btn-ghost" data-nav="landing">← Back to Home</button>
          </div>
        </div>
      `;
    }

    const team = state.teams.find((t) => t.id === params.team) || {
      id: params.team,
      name: params.team,
      emoji: "🌟"
    };

    const q = currentQuestion();
    const existing = getQuestionAnswers(q.id)[team.id];
    const isEditing = editingQuestionId === q.id;
    const myScore = state.scores[team.id] || 0;

    let bodyHtml = "";

    if (state.phase === "lobby") {
      bodyHtml = `
        <div class="card stack text-center" style="padding: 36px 24px;">
          <div style="font-size: 3rem;">${team.emoji}</div>
          <span class="pill green" style="align-self:center;">● Connected</span>
          <h2 class="title-lg">You're in, ${escapeHtml(team.name)}!</h2>
          <p class="subtitle">Watch the TV — the host will start Part 1 shortly.</p>
        </div>
      `;
    } else if (state.phase === "question") {
      if (existing && !isEditing) {
        bodyHtml = `
          <div class="card stack text-center" style="padding: 28px 22px;">
            <div style="font-size: 2.5rem;">🔒</div>
            <span class="pill green" style="align-self:center;">Answer Saved • Q${state.questionIndex + 1}</span>
            <div class="card-subtle" style="text-align:left;">
              <span class="eyebrow">Your Answer</span>
              <div style="margin-top: 6px; white-space: pre-wrap;">${escapeHtml(formatAnswerText(existing.value))}</div>
            </div>
            <button class="btn-secondary" id="edit-answer-btn">✏️ Edit Answer</button>
            <p class="muted" style="font-size: 0.85rem;">Waiting for the host to move to the next question...</p>
          </div>
        `;
      } else {
        const draftVal = teamDraft[q.id] ?? (existing ? formatAnswerText(existing.value) : "");
        bodyHtml = `
          <form class="card stack" id="submit-freeform-form">
            <div class="row-between">
              <span class="pill">${escapeHtml(q.round)}</span>
              <span class="pill cyan">Q${state.questionIndex + 1} / ${total}</span>
            </div>
            <h2 style="font-size: 1.15rem; line-height: 1.35;">${escapeHtml(q.prompt)}</h2>
            ${q.format === "consonants" ? `
              <div class="card-subtle" style="padding: 10px 12px; border-color: var(--gold);">
                <span style="font-size: 0.9rem; color: var(--gold-bright);">👀 Watch the TV — the consonants only stay up for ${q.timerSeconds || 15} seconds!</span>
              </div>
            ` : ""}
            ${q.format === "blank" ? `
              <div class="card-subtle" style="padding: 12px 14px; font-size: 0.95rem;">
                ${escapeHtml(q.blankBefore || "")}<strong style="color:var(--gold-bright);">______</strong>${escapeHtml(q.blankAfter || "")}
              </div>
            ` : ""}
            ${q.bonusPrompt ? `
              <div class="card-subtle" style="padding: 10px 12px; border-color: var(--border-strong);">
                <span style="font-size: 0.88rem; color: var(--gold-bright); font-weight: 600;">✨ ${escapeHtml(q.bonusPrompt)}</span>
              </div>
            ` : ""}
            <div>
              <label for="freeform-answer-input">Your Team's Answer</label>
              <textarea
                id="freeform-answer-input"
                maxlength="500"
                placeholder="${escapeHtml(q.placeholder || "Type your answer here...")}"
                required
              >${escapeHtml(draftVal)}</textarea>
            </div>
            <button type="submit" class="btn-primary btn-lg">
              ${existing ? "Update Answer" : "Submit Answer"}
            </button>
          </form>
        `;
      }
    } else if (state.phase === "reveal") {
      const pts = existing?.awardedPoints;
      bodyHtml = `
        <div class="card stack text-center">
          <span class="pill green" style="align-self:center;">✨ Answer Reveal • Q${state.questionIndex + 1}</span>
          <h2 class="title-lg">${escapeHtml(q.answerDisplay)}</h2>
          ${q.bonusAnswer ? `<div style="color: var(--gold-bright); font-weight: 700;">✨ ${escapeHtml(q.bonusAnswer)}</div>` : ""}
          <div class="card-subtle" style="text-align:left;">
            <span class="eyebrow">You Answered</span>
            <div style="margin-top: 6px; white-space: pre-wrap;">
              ${escapeHtml(existing ? formatAnswerText(existing.value) : "(No answer)")}
            </div>
          </div>
          ${pts !== undefined ? `
            <span class="pill ${pts > 0 ? "green" : ""}" style="align-self:center; font-size: 0.95rem;">
              +${pts} ${pts === 1 ? "pt" : "pts"} awarded this question
            </span>
          ` : `<p class="muted" style="font-size: 0.9rem;">Host is reviewing answers on the TV...</p>`}
        </div>
      `;
    } else {
      const rank = sortedLeaderboard().findIndex((t) => t.id === team.id) + 1;
      bodyHtml = `
        <div class="card stack text-center" style="padding: 36px 24px;">
          <div style="font-size: 3rem;">${rank === 1 ? "🏆" : "🥂"}</div>
          <span class="pill" style="align-self:center;">Final Rank #${rank}</span>
          <h2 class="title-lg">${myScore} Points</h2>
          <p class="subtitle">Happy New Year 2027! Check the TV for the full podium.</p>
        </div>
      `;
    }

    return `
      <div class="team-shell">
        <header class="team-header">
          <div class="row">
            <span style="font-size:1.3rem;">${team.emoji}</span>
            <strong>${escapeHtml(team.name)}</strong>
          </div>
          ${state.phase === "finale"
        ? `<span class="pill">⭐ ${myScore} pts</span>`
        : `<span class="pill cyan">Q${state.questionIndex + 1} / ${total}</span>`}
        </header>
        ${bodyHtml}
      </div>
    `;
  }

  // =========================================================
  //  RENDER & EVENTS
  // =========================================================

  function render() {
    const app = document.getElementById("app");
    const { view } = getParams();

    let html = "";
    if (view === "host") html = renderTvOrHost(true);
    else if (view === "tv") html = renderTvOrHost(false);
    else if (view === "team") html = renderTeamView();
    else html = renderLanding();

    if (toastMessage) {
      html += `<div class="toast">${escapeHtml(toastMessage)}</div>`;
    }

    app.innerHTML = html;
    bindEvents();
  }

  function bindEvents() {
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.addEventListener("click", () => navigate({ view: el.dataset.nav }));
    });

    document.querySelectorAll("[data-copy]").forEach((el) => {
      el.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(el.dataset.copy);
          showToast("Team link copied!");
        } catch {
          showToast("Copy failed — select link manually");
        }
      });
    });

    document.getElementById("reset-quiz-btn")?.addEventListener("click", resetQuiz);

    // TV PIN gate
    const tvPinForm = document.getElementById("tv-pin-form");
    if (tvPinForm) {
      tvPinForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = document.getElementById("tv-pin-input").value.trim();
        if (val === window.QUIZ_CONFIG.tvPin) {
          sessionStorage.setItem("nye27_tv_unlocked", "1");
          render();
        } else {
          showToast("Incorrect TV PIN");
        }
      });
    }

    // Supabase Host Sign In (+ Host PIN)
    const sbLoginForm = document.getElementById("host-supabase-login");
    if (sbLoginForm) {
      sbLoginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const pinVal = document.getElementById("host-pin-input").value.trim();
        if (pinVal !== window.QUIZ_CONFIG.hostPin) {
          showToast("Incorrect Host PIN");
          return;
        }
        try {
          if (!hostSession) {
            const email = document.getElementById("host-email").value.trim();
            const password = document.getElementById("host-password").value;
            hostSession = await window.quizBackend.signInHost(email, password);
          }
          sessionStorage.setItem("nye27_host_unlocked", "1");
          await loadHostPrivilegedData();
          showToast("Signed in as Host!");
          render();
        } catch (err) {
          showToast(err.message || "Sign in failed");
        }
      });
    }

    document.getElementById("host-signout-btn")?.addEventListener("click", async () => {
      await window.quizBackend.signOutHost();
      sessionStorage.removeItem("nye27_host_unlocked");
      hostSession = null;
      teamTokens = {};
      showInviteSheet = false;
      render();
    });

    // Local Demo Host PIN
    const pinForm = document.getElementById("host-pin-form");
    if (pinForm) {
      pinForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = document.getElementById("host-pin-input").value.trim();
        if (val === window.QUIZ_CONFIG.hostPin) {
          sessionStorage.setItem("nye27_host_unlocked", "1");
          render();
        } else {
          showToast("Incorrect Host PIN");
        }
      });
    }

    // Manage teams & invites sheet
    document.getElementById("toggle-invites-btn")?.addEventListener("click", () => {
      showInviteSheet = !showInviteSheet;
      if (showInviteSheet) showJumpSheet = false;
      render();
    });
    document.getElementById("lobby-manage-teams-btn")?.addEventListener("click", () => {
      showInviteSheet = true;
      showJumpSheet = false;
      render();
    });
    document.getElementById("close-invites-btn")?.addEventListener("click", () => {
      showInviteSheet = false;
      render();
    });

    // Jump to part sheet
    document.getElementById("toggle-jump-btn")?.addEventListener("click", () => {
      showJumpSheet = !showJumpSheet;
      if (showJumpSheet) showInviteSheet = false;
      render();
    });
    document.getElementById("close-jump-btn")?.addEventListener("click", () => {
      showJumpSheet = false;
      render();
    });
    document.querySelectorAll("[data-jump-phase]").forEach((el) => {
      el.addEventListener("click", () => {
        showJumpSheet = false;
        goToState(el.dataset.jumpPhase, Number(el.dataset.jumpIdx));
      });
    });

    const addTeamForm = document.getElementById("add-team-form");
    if (addTeamForm) {
      addTeamForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const nameInput = document.getElementById("new-team-name");
        const emojiInput = document.getElementById("new-team-emoji");
        if (nameInput.value.trim()) {
          await addTeam(nameInput.value, emojiInput.value);
        }
      });
    }

    document.querySelectorAll("[data-remove-team]").forEach((el) => {
      el.addEventListener("click", () => removeTeam(el.dataset.removeTeam));
    });

    // Local audio picker
    const loadAudioBtn = document.getElementById("load-audio-btn");
    const filesInput = document.getElementById("audio-files-input");
    if (loadAudioBtn && filesInput) {
      loadAudioBtn.addEventListener("click", () => filesInput.click());
      filesInput.addEventListener("change", (e) => {
        localAudioCount = window.quizAudio.loadLocalFiles(e.target.files);
        showToast(`Loaded ${localAudioCount} local audio clips!`);
        render();
      });
    }

    // Multi-clip selector (Part 3)
    const q = currentQuestion();
    document.querySelectorAll("[data-select-clip]").forEach((el) => {
      el.addEventListener("click", () => {
        window.quizAudio.stop();
        activeClipIndex = Number(el.dataset.selectClip);
        render();
      });
    });

    // Play / Pause audio
    document.getElementById("audio-toggle-btn")?.addEventListener("click", () => {
      const clip = q.audioClips ? q.audioClips[activeClipIndex] : null;
      window.quizAudio.toggle(q, clip);
    });

    // Part 6: Start 15s consonants timer
    document.getElementById("start-consonant-timer-btn")?.addEventListener("click", () => {
      startConsonantTimer(q);
    });

    // Host navigation dock
    document.getElementById("start-quiz-btn")?.addEventListener("click", () => goToState("question", 0));
    document.getElementById("dock-lobby")?.addEventListener("click", () => goToState("lobby", 0));
    document.getElementById("dock-prev")?.addEventListener("click", hostStepBack);
    document.getElementById("dock-next")?.addEventListener("click", hostStepForward);
    document.getElementById("dock-jump-reveal")?.addEventListener("click", () => {
      goToState("reveal", window.QUIZ_QUESTIONS.length - 1);
    });

    // Host scoring buttons during Reveal
    document.querySelectorAll("[data-award-team]").forEach((el) => {
      el.addEventListener("click", () => {
        awardManualPoints(el.dataset.awardTeam, Number(el.dataset.awardPts));
      });
    });

    // Team join form
    document.querySelectorAll("[data-pick-team]").forEach((el) => {
      el.addEventListener("click", () => {
        document.querySelectorAll("[data-pick-team]").forEach((b) => b.classList.remove("selected"));
        el.classList.add("selected");
        document.getElementById("join-team-id").value = el.dataset.pickTeam;
      });
    });

    const joinForm = document.getElementById("team-join-form");
    if (joinForm) {
      joinForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const token = document.getElementById("join-code").value.trim();
        const teamId = document.getElementById("join-team-id").value;
        const ok = await verifyAndJoinTeam(teamId, token);
        if (ok) {
          navigate({ view: "team", team: teamId, token });
        }
      });
    }

    // Team freeform answer form
    const params = getParams();
    const answerArea = document.getElementById("freeform-answer-input");
    if (answerArea) {
      answerArea.addEventListener("input", () => {
        teamDraft[q.id] = answerArea.value;
      });
    }

    document.getElementById("submit-freeform-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (answerArea) submitTeamAnswer(params.team, params.token, answerArea.value);
    });

    document.getElementById("edit-answer-btn")?.addEventListener("click", () => {
      editingQuestionId = q.id;
      render();
    });
  }

  initBackend();
})();
