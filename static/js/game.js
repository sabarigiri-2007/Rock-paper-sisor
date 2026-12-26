/* =========================================================
   NEON DUEL — Game Logic, Audio, Particles & UI Controller
   ========================================================= */

(() => {
  "use strict";

  const MAX_HEALTH = 5;
  const MAX_HISTORY = 5;
  const VALID_CHOICES = ["rock", "paper", "scissors"];

  // Keyboard mappings
  const KEYS_1P = { r: "rock", p: "paper", s: "scissors" };
  const KEYS_2P_P1 = { a: "rock", s: "paper", d: "scissors" };
  const KEYS_2P_P2 = { j: "rock", k: "paper", l: "scissors" };

  // Respect user's reduced-motion setting
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Decide if 2P mode uses touch pass-the-phone or laptop keyboard
  const isMobileTouchMode = () =>
    window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 860;

  // Central game state
  const state = {
    mode: "1p",
    p1Name: "PLAYER 1",
    p2Name: "CYBER-AI",
    p1Hp: MAX_HEALTH,
    p2Hp: MAX_HEALTH,
    p1Streak: 0,
    p2Streak: 0,
    p1Choice: null,
    p2Choice: null,
    round: 1,
    history: [],
    isBusy: false,
    mobileTurn: "p1",
    muted: false,
  };

  // =========================================================
  // DOM REFERENCES
  // =========================================================
  const screens = {
    start: document.getElementById("screen-start"),
    names: document.getElementById("screen-names"),
    arena: document.getElementById("screen-arena"),
    victory: document.getElementById("screen-victory"),
  };

  const el = {
    app: document.getElementById("app"),
    btnMenuTop: document.getElementById("btn-menu-top"),
    btnMute: document.getElementById("btn-mute"),
    muteIconUse: document.getElementById("mute-icon-use"),
    muteLabel: document.getElementById("mute-label"),

    btnStart1p: document.getElementById("btn-start-1p"),
    btnStart2p: document.getElementById("btn-start-2p"),

    formNames: document.getElementById("form-player-names"),
    inputP1Name: document.getElementById("input-p1-name"),
    inputP2Name: document.getElementById("input-p2-name"),
    btnNamesBack: document.getElementById("btn-names-back"),
    setupHint: document.getElementById("setup-hint"),

    hudP1Name: document.getElementById("hud-p1-name"),
    hudP2Name: document.getElementById("hud-p2-name"),
    hudP1Health: document.getElementById("hud-p1-health"),
    hudP2Health: document.getElementById("hud-p2-health"),
    hudP1Streak: document.getElementById("hud-p1-streak"),
    hudP2Streak: document.getElementById("hud-p2-streak"),
    roundNumber: document.getElementById("round-number"),
    modeBadge: document.getElementById("mode-badge"),
    historyList: document.getElementById("history-list"),

    sideP1Title: document.getElementById("side-p1-title"),
    sideP2Title: document.getElementById("side-p2-title"),
    p1Status: document.getElementById("p1-status"),
    p2Status: document.getElementById("p2-status"),
    p1Cards: document.getElementById("p1-cards"),
    p2Cards: document.getElementById("p2-cards"),
    p1LockHint: document.getElementById("p1-lock-hint"),
    p2LockHint: document.getElementById("p2-lock-hint"),
    aiRobotPanel: document.getElementById("ai-robot-panel"),
    robotFace: document.getElementById("robot-face"),
    robotMouth: document.getElementById("robot-mouth"),
    aiMoodText: document.getElementById("ai-mood-text"),

    vsEmblem: document.getElementById("vs-emblem"),
    countdownDisplay: document.getElementById("countdown-display"),
    clashStage: document.getElementById("clash-stage"),
    clashP1: document.getElementById("clash-p1"),
    clashP2: document.getElementById("clash-p2"),
    clashP1Icon: document.getElementById("clash-p1-icon"),
    clashP2Icon: document.getElementById("clash-p2-icon"),
    clashP1Label: document.getElementById("clash-p1-label"),
    clashP2Label: document.getElementById("clash-p2-label"),
    roundBanner: document.getElementById("round-banner"),
    comboPopup: document.getElementById("combo-popup"),
    arenaPrompt: document.getElementById("arena-prompt"),

    overlayPass: document.getElementById("overlay-pass"),
    passTargetName: document.getElementById("pass-target-name"),
    btnPassReady: document.getElementById("btn-pass-ready"),

    victoryWinner: document.getElementById("victory-winner"),
    victorySummary: document.getElementById("victory-summary"),
    statP1Name: document.getElementById("stat-p1-name"),
    statP2Name: document.getElementById("stat-p2-name"),
    statP1Hp: document.getElementById("stat-p1-hp"),
    statP2Hp: document.getElementById("stat-p2-hp"),
    btnRematch: document.getElementById("btn-rematch"),
    btnMainMenu: document.getElementById("btn-main-menu"),

    particleCanvas: document.getElementById("particle-canvas"),
  };

  // =========================================================
  // WEB AUDIO API SOUND EFFECTS (No external audio files)
  // =========================================================
  let audioCtx = null;

  function ensureAudio() {
    if (state.muted) return null;
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = "sine", volume = 0.08, endFreq = null, delay = 0) {
    const ctx = ensureAudio();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 20), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const sfx = {
    lock() {
      playTone(520, 0.09, "triangle", 0.09, 780);
    },
    countdown(num) {
      const freq = num === 1 ? 660 : 440;
      playTone(freq, 0.14, "square", 0.055);
    },
    fight() {
      playTone(260, 0.22, "sawtooth", 0.07, 130);
      playTone(740, 0.18, "triangle", 0.09, 980, 0.02);
    },
    clash() {
      playTone(150, 0.18, "sawtooth", 0.1, 45);
      playTone(900, 0.08, "square", 0.04, 180);
    },
    win() {
      playTone(523, 0.12, "triangle", 0.09, null, 0);
      playTone(659, 0.12, "triangle", 0.09, null, 0.09);
      playTone(784, 0.24, "triangle", 0.1, null, 0.18);
    },
    lose() {
      playTone(300, 0.16, "sawtooth", 0.065, 220, 0);
      playTone(220, 0.26, "sawtooth", 0.065, 130, 0.14);
    },
    draw() {
      playTone(392, 0.12, "sine", 0.08, null, 0);
      playTone(392, 0.16, "sine", 0.08, null, 0.14);
    },
    combo() {
      playTone(660, 0.1, "square", 0.055, null, 0);
      playTone(880, 0.1, "square", 0.055, null, 0.07);
      playTone(1174, 0.22, "triangle", 0.08, null, 0.14);
    },
    victory() {
      playTone(523, 0.14, "triangle", 0.09, null, 0);
      playTone(659, 0.14, "triangle", 0.09, null, 0.12);
      playTone(784, 0.14, "triangle", 0.09, null, 0.24);
      playTone(1046, 0.4, "triangle", 0.11, null, 0.36);
    },
  };

  function toggleMute() {
    state.muted = !state.muted;
    el.muteIconUse.setAttribute("href", state.muted ? "#icon-sound-off" : "#icon-sound-on");
    el.muteLabel.textContent = state.muted ? "MUTED" : "SFX ON";
    if (!state.muted) sfx.lock();
  }

  // =========================================================
  // PARTICLE BURST CANVAS
  // =========================================================
  const pCtx = el.particleCanvas.getContext("2d");
  let particles = [];
  let particleRaf = null;

  function resizeCanvas() {
    el.particleCanvas.width = window.innerWidth;
    el.particleCanvas.height = window.innerHeight;
  }

  function spawnClashParticles(x, y, accentColor = "#ffe14d", count = 42) {
    if (prefersReducedMotion()) return;

    const palette = ["#00f5ff", "#ff2bd6", accentColor, "#ffffff"];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 2.6 + Math.random() * 6.4;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 3.8,
        alpha: 1,
        decay: 0.018 + Math.random() * 0.022,
        color: palette[Math.floor(Math.random() * palette.length)],
      });
    }

    if (!particleRaf) {
      particleRaf = requestAnimationFrame(updateParticles);
    }
  }

  function updateParticles() {
    pCtx.clearRect(0, 0, el.particleCanvas.width, el.particleCanvas.height);

    particles = particles.filter((p) => p.alpha > 0.02);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.alpha -= p.decay;

      pCtx.globalAlpha = Math.max(p.alpha, 0);
      pCtx.fillStyle = p.color;
      pCtx.shadowColor = p.color;
      pCtx.shadowBlur = 10;
      pCtx.beginPath();
      pCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      pCtx.fill();
    }

    pCtx.globalAlpha = 1;
    pCtx.shadowBlur = 0;

    if (particles.length > 0) {
      particleRaf = requestAnimationFrame(updateParticles);
    } else {
      particleRaf = null;
    }
  }

  // =========================================================
  // HELPERS
  // =========================================================
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function showScreen(name) {
    Object.values(screens).forEach((s) => s.classList.remove("active"));
    screens[name].classList.add("active");
    el.btnMenuTop.classList.toggle("hidden", name === "start");
  }

  function setRobotMood(mood, text) {
    el.robotFace.className = `robot-face mood-${mood}`;
    el.aiMoodText.textContent = text;

    // Morph inline SVG mouth path for each reaction
    if (mood === "win") {
      el.robotMouth.setAttribute("d", "M 82 142 Q 110 160 138 142");
      el.robotMouth.setAttribute("stroke", "#ff2bd6");
    } else if (mood === "lose") {
      el.robotMouth.setAttribute("d", "M 84 154 Q 110 136 136 154");
      el.robotMouth.setAttribute("stroke", "#00f5ff");
    } else if (mood === "draw") {
      el.robotMouth.setAttribute("d", "M 84 147 Q 97 141 110 147 T 136 147");
      el.robotMouth.setAttribute("stroke", "#ffe14d");
    } else if (mood === "thinking") {
      el.robotMouth.setAttribute("d", "M 92 147 L 128 147");
      el.robotMouth.setAttribute("stroke", "#ffe14d");
    } else {
      el.robotMouth.setAttribute("d", "M 84 147 L 136 147");
      el.robotMouth.setAttribute("stroke", "#00f5ff");
    }
  }

  function renderHealthBlocks(container, hp, colorClass) {
    container.innerHTML = "";
    for (let i = 0; i < MAX_HEALTH; i++) {
      const block = document.createElement("div");
      block.className = `hp-block ${colorClass}`;
      if (i >= hp) block.classList.add("lost");
      container.appendChild(block);
    }
  }

  function renderHistory() {
    el.historyList.innerHTML = "";
    if (state.history.length === 0) {
      const empty = document.createElement("span");
      empty.className = "history-empty";
      empty.textContent = "No rounds yet";
      el.historyList.appendChild(empty);
      return;
    }

    state.history.forEach((item) => {
      const chip = document.createElement("span");
      chip.className = `history-chip ${item.winner}`;
      chip.textContent = item.label;
      el.historyList.appendChild(chip);
    });
  }

  function updateHud() {
    el.hudP1Name.textContent = state.p1Name;
    el.hudP2Name.textContent = state.p2Name;
    el.sideP1Title.textContent = state.p1Name;
    el.sideP2Title.textContent = state.p2Name;
    el.roundNumber.textContent = state.round;
    el.modeBadge.textContent = state.mode === "1p" ? "1P VS AI" : "2P DUEL";

    renderHealthBlocks(el.hudP1Health, state.p1Hp, "cyan");
    renderHealthBlocks(el.hudP2Health, state.p2Hp, "magenta");

    if (state.p1Streak >= 2) {
      el.hudP1Streak.textContent = `x${state.p1Streak}`;
      el.hudP1Streak.classList.remove("hidden");
    } else {
      el.hudP1Streak.classList.add("hidden");
    }

    if (state.p2Streak >= 2) {
      el.hudP2Streak.textContent = `x${state.p2Streak}`;
      el.hudP2Streak.classList.remove("hidden");
    } else {
      el.hudP2Streak.classList.add("hidden");
    }

    renderHistory();
  }

  function applyInputModeUI() {
    const mobile2p = state.mode === "2p" && isMobileTouchMode();
    const laptop2p = state.mode === "2p" && !mobile2p;

    const p1Cards = el.p1Cards.querySelectorAll(".hex-card");
    const p2Cards = el.p2Cards.querySelectorAll(".hex-card");

    // Set key hint labels
    el.p1Cards.querySelector('[data-key-p1="rock"]').textContent = state.mode === "1p" ? "R" : "A";
    el.p1Cards.querySelector('[data-key-p1="paper"]').textContent = state.mode === "1p" ? "P" : "S";
    el.p1Cards.querySelector('[data-key-p1="scissors"]').textContent = state.mode === "1p" ? "S" : "D";

    if (state.mode === "1p") {
      el.aiRobotPanel.classList.remove("hidden");
      el.p2Cards.classList.add("hidden");
      el.p1LockHint.textContent = "Click, tap, or press R / P / S";
      el.p2LockHint.textContent = "";
      p1Cards.forEach((c) => {
        c.classList.remove("click-disabled");
        c.querySelector(".key-badge").classList.remove("hidden");
      });
    } else {
      el.aiRobotPanel.classList.add("hidden");
      el.p2Cards.classList.remove("hidden");

      if (laptop2p) {
        // Laptop 2P: disable card clicks and rely on A/S/D and J/K/L
        el.p1LockHint.textContent = "Keys: A (Rock) • S (Paper) • D (Scissors)";
        el.p2LockHint.textContent = "Keys: J (Rock) • K (Paper) • L (Scissors)";
        p1Cards.forEach((c) => {
          c.classList.add("click-disabled");
          c.querySelector(".key-badge").classList.remove("hidden");
        });
        p2Cards.forEach((c) => {
          c.classList.add("click-disabled");
          c.querySelector(".key-badge").classList.remove("hidden");
        });
        el.arenaPrompt.textContent = "Use keyboard! Both choices stay hidden until both lock in.";
      } else {
        // Mobile 2P: tap with pass-the-phone screen
        el.p1LockHint.textContent = state.mobileTurn === "p1" ? "Tap your choice" : "Choice hidden";
        el.p2LockHint.textContent = state.mobileTurn === "p2" ? "Tap your choice" : "Wait for Player 1";
        p1Cards.forEach((c) => {
          c.classList.remove("click-disabled");
          c.querySelector(".key-badge").classList.add("hidden");
        });
        p2Cards.forEach((c) => {
          c.classList.remove("click-disabled");
          c.querySelector(".key-badge").classList.add("hidden");
        });
        el.arenaPrompt.textContent =
          state.mobileTurn === "p1"
            ? `${state.p1Name}, tap your move!`
            : `${state.p2Name}, tap your move!`;
      }
    }
  }

  function resetRoundSelections() {
    state.p1Choice = null;
    state.p2Choice = null;
    state.mobileTurn = "p1";

    el.p1Status.textContent = "Choose your move";
    el.p1Status.classList.remove("locked");

    if (state.mode === "1p") {
      el.p2Status.textContent = "Awaiting duel...";
      el.p2Status.classList.remove("locked");
      setRobotMood("idle", "READY TO ANALYZE");
      el.arenaPrompt.textContent = "Pick Rock, Paper, or Scissors to clash!";
    } else {
      el.p2Status.textContent = isMobileTouchMode() ? "Waiting..." : "Choose your move";
      el.p2Status.classList.remove("locked");
    }

    document.querySelectorAll(".hex-card").forEach((card) => {
      card.classList.remove("locked-selected", "is-hidden-choice", "pressed");
    });

    el.vsEmblem.classList.remove("hidden");
    el.countdownDisplay.classList.add("hidden");
    el.clashStage.classList.add("hidden");
    el.roundBanner.classList.add("hidden");
    el.clashP1.className = "clash-token token-cyan";
    el.clashP2.className = "clash-token token-magenta";

    applyInputModeUI();
  }

  // =========================================================
  // START / MATCH MANAGEMENT
  // =========================================================
  function startMatch(mode, p1Name, p2Name) {
    state.mode = mode;
    state.p1Name = p1Name.trim() || "PLAYER 1";
    state.p2Name = mode === "1p" ? "CYBER-AI" : p2Name.trim() || "PLAYER 2";
    state.p1Hp = MAX_HEALTH;
    state.p2Hp = MAX_HEALTH;
    state.p1Streak = 0;
    state.p2Streak = 0;
    state.round = 1;
    state.history = [];
    state.isBusy = false;

    el.overlayPass.classList.add("hidden");
    updateHud();
    resetRoundSelections();
    showScreen("arena");
    sfx.lock();
  }

  function showNamesSetup() {
    el.setupHint.textContent = isMobileTouchMode()
      ? "Mobile mode: Player 1 taps, then passes the phone to Player 2."
      : "Laptop mode: Player 1 uses A/S/D, Player 2 uses J/K/L. Card clicks are disabled.";
    showScreen("names");
    setTimeout(() => el.inputP1Name.focus(), 60);
  }

  // =========================================================
  // LOCKING IN CHOICES
  // =========================================================
  function lockChoice(player, choice) {
    if (state.isBusy || !VALID_CHOICES.includes(choice)) return;
    if (!screens.arena.classList.contains("active")) return;
    if (!el.overlayPass.classList.contains("hidden")) return;

    if (player === "p1" && state.p1Choice === null) {
      state.p1Choice = choice;
      sfx.lock();

      el.p1Status.textContent = "Locked \u2713";
      el.p1Status.classList.add("locked");

      // Keep choice visually hidden (no highlight showing which card was picked)
      el.p1Cards.querySelectorAll(".hex-card").forEach((c) => {
        c.classList.add("is-hidden-choice");
      });

      if (state.mode === "1p") {
        // Trigger immediate countdown & server round
        setRobotMood("thinking", "CALCULATING MOVE...");
        runRoundClash();
      } else if (isMobileTouchMode()) {
        // 2P Mobile: hide P1's board and show "Pass the phone" overlay
        state.mobileTurn = "p2";
        el.passTargetName.textContent = state.p2Name;
        el.overlayPass.classList.remove("hidden");
        applyInputModeUI();
      } else {
        // 2P Laptop: wait for P2 to press J/K/L
        if (state.p2Choice !== null) {
          runRoundClash();
        } else {
          el.arenaPrompt.textContent = `${state.p1Name} locked in! Waiting for ${state.p2Name} (J / K / L)...`;
        }
      }
    } else if (player === "p2" && state.mode === "2p" && state.p2Choice === null) {
      if (isMobileTouchMode() && state.mobileTurn !== "p2") return;

      state.p2Choice = choice;
      sfx.lock();

      el.p2Status.textContent = "Locked \u2713";
      el.p2Status.classList.add("locked");
      el.p2Cards.querySelectorAll(".hex-card").forEach((c) => {
        c.classList.add("is-hidden-choice");
      });

      if (state.p1Choice !== null) {
        runRoundClash();
      } else {
        el.arenaPrompt.textContent = `${state.p2Name} locked in! Waiting for ${state.p1Name} (A / S / D)...`;
      }
    }
  }

  // =========================================================
  // ROUND COUNTDOWN, API CALL, CLASH ANIMATION & RESOLUTION
  // =========================================================
  async function runRoundClash() {
    state.isBusy = true;

    // Fetch round result from Flask backend (uses random.choice() & if/elif)
    let result;
    try {
      const response = await fetch("/api/play", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: state.mode,
          p1_choice: state.p1Choice,
          p2_choice: state.p2Choice,
        }),
      });
      result = await response.json();
      if (!response.ok) throw new Error(result.error || "Server error");
    } catch (err) {
      console.error(err);
      el.arenaPrompt.textContent = "Error reaching game server. Please refresh.";
      state.isBusy = false;
      return;
    }

    // Countdown: 3, 2, 1, FIGHT!
    el.vsEmblem.classList.add("hidden");
    el.clashStage.classList.add("hidden");
    el.roundBanner.classList.add("hidden");
    el.countdownDisplay.classList.remove("hidden");
    el.arenaPrompt.textContent = "Brace for impact...";

    const steps = ["3", "2", "1", "FIGHT!"];
    for (let i = 0; i < steps.length; i++) {
      const label = steps[i];
      el.countdownDisplay.textContent = label;
      el.countdownDisplay.style.animation = "none";
      void el.countdownDisplay.offsetWidth; // restart pop animation
      el.countdownDisplay.style.animation = "";

      if (label === "FIGHT!") {
        sfx.fight();
        await wait(prefersReducedMotion() ? 180 : 420);
      } else {
        sfx.countdown(Number(label));
        await wait(prefersReducedMotion() ? 150 : 460);
      }
    }

    el.countdownDisplay.classList.add("hidden");

    // Prepare clash tokens and fly them to the center
    el.clashP1Icon.setAttribute("href", `#icon-${result.p1_choice}`);
    el.clashP2Icon.setAttribute("href", `#icon-${result.p2_choice}`);
    el.clashP1Label.textContent = result.p1_choice.toUpperCase();
    el.clashP2Label.textContent = result.p2_choice.toUpperCase();

    el.clashP1.className = "clash-token token-cyan fly-in-left";
    el.clashP2.className = "clash-token token-magenta fly-in-right";
    el.clashStage.classList.remove("hidden");

    await wait(prefersReducedMotion() ? 120 : 320);

    // Impact effects: sound, particles & slight screen shake
    sfx.clash();
    const stageRect = el.clashStage.getBoundingClientRect();
    const burstX = stageRect.left + stageRect.width / 2;
    const burstY = stageRect.top + stageRect.height / 2;
    const burstColor =
      result.winner === "p1" ? "#00f5ff" : result.winner === "p2" ? "#ff2bd6" : "#ffe14d";
    spawnClashParticles(burstX, burstY, burstColor, 48);

    if (!prefersReducedMotion()) {
      el.app.classList.remove("shake");
      void el.app.offsetWidth;
      el.app.classList.add("shake");
    }

    // Apply winner glow / loser fade, health, streaks, AI mood & banner
    let bannerText = "";
    let bannerClass = "round-banner ";
    let historyLabel = "";
    let comboWinnerStreak = 0;

    if (result.winner === "p1") {
      state.p2Hp = Math.max(0, state.p2Hp - 1);
      state.p1Streak += 1;
      state.p2Streak = 0;
      comboWinnerStreak = state.p1Streak;

      el.clashP1.classList.add("winner");
      el.clashP2.classList.add("loser");
      bannerText = `${state.p1Name} wins! ${result.reason}`;
      bannerClass += "win-p1";
      historyLabel = `R${state.round}: ${state.p1Name} (${result.p1_choice[0].toUpperCase()} vs ${result.p2_choice[0].toUpperCase()})`;
      if (state.mode === "1p") setRobotMood("lose", "CRITICAL ERROR... I LOST!");
      sfx.win();
    } else if (result.winner === "p2") {
      state.p1Hp = Math.max(0, state.p1Hp - 1);
      state.p2Streak += 1;
      state.p1Streak = 0;
      comboWinnerStreak = state.p2Streak;

      el.clashP2.classList.add("winner");
      el.clashP1.classList.add("loser");
      bannerText = `${state.p2Name} wins! ${result.reason}`;
      bannerClass += "win-p2";
      historyLabel = `R${state.round}: ${state.p2Name} (${result.p1_choice[0].toUpperCase()} vs ${result.p2_choice[0].toUpperCase()})`;
      if (state.mode === "1p") setRobotMood("win", "HAHA! CALCULATED VICTORY!");
      sfx.lose();
    } else {
      state.p1Streak = 0;
      state.p2Streak = 0;

      el.clashP1.classList.add("draw-token");
      el.clashP2.classList.add("draw-token");
      bannerText = "DRAW! No health lost.";
      bannerClass += "draw";
      historyLabel = `R${state.round}: DRAW (${result.p1_choice[0].toUpperCase()} vs ${result.p2_choice[0].toUpperCase()})`;
      if (state.mode === "1p") setRobotMood("draw", "EVEN MATCH. RECALIBRATING.");
      sfx.draw();
    }

    // Update round history (keep last 5 rounds)
    state.history.push({ winner: result.winner, label: historyLabel });
    if (state.history.length > MAX_HISTORY) {
      state.history.shift();
    }

    el.roundBanner.textContent = bannerText;
    el.roundBanner.className = bannerClass;
    el.arenaPrompt.textContent = result.reason;
    updateHud();

    // Show "COMBO x3" (or higher) popup for win streaks
    if (comboWinnerStreak >= 3) {
      showComboPopup(comboWinnerStreak);
      sfx.combo();
    }

    // Check if the match has ended
    if (state.p1Hp === 0 || state.p2Hp === 0) {
      await wait(prefersReducedMotion() ? 600 : 1500);
      showVictoryScreen();
      state.isBusy = false;
      return;
    }

    // Advance to next round
    await wait(prefersReducedMotion() ? 700 : 1750);
    state.round += 1;
    updateHud();
    resetRoundSelections();
    state.isBusy = false;
  }

  function showComboPopup(streak) {
    el.comboPopup.textContent = `COMBO x${streak}`;
    el.comboPopup.classList.remove("hidden");
    el.comboPopup.style.animation = "none";
    void el.comboPopup.offsetWidth;
    el.comboPopup.style.animation = "";

    setTimeout(() => {
      el.comboPopup.classList.add("hidden");
    }, 1350);
  }

  function showVictoryScreen() {
    const p1Won = state.p2Hp === 0;
    const winnerName = p1Won ? state.p1Name : state.p2Name;

    el.victoryWinner.textContent = `${winnerName} WINS!`;
    el.victoryWinner.className = `victory-winner ${p1Won ? "cyan-text" : "magenta-text"}`;
    el.victorySummary.textContent = p1Won
      ? `${state.p2Name} ran out of health blocks after ${state.round} rounds.`
      : `${state.p1Name} ran out of health blocks after ${state.round} rounds.`;

    el.statP1Name.textContent = state.p1Name;
    el.statP2Name.textContent = state.p2Name;
    el.statP1Hp.textContent = `${state.p1Hp} HP`;
    el.statP2Hp.textContent = `${state.p2Hp} HP`;

    showScreen("victory");
    sfx.victory();
    spawnClashParticles(window.innerWidth / 2, window.innerHeight * 0.35, p1Won ? "#00f5ff" : "#ff2bd6", 70);
  }

  // =========================================================
  // 3D TILT ON HOVER FOR HEXAGON CARDS
  // =========================================================
  function setupCardTilt() {
    const cards = document.querySelectorAll(".hex-card");
    cards.forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        if (prefersReducedMotion() || card.classList.contains("click-disabled")) return;
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        const rotateY = x * 24;
        const rotateX = -y * 24;
        card.style.transform = `perspective(600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(6px)`;
      });

      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }

  // =========================================================
  // EVENT LISTENERS
  // =========================================================
  el.btnMute.addEventListener("click", toggleMute);

  el.btnStart1p.addEventListener("click", () => startMatch("1p", "PLAYER 1", "CYBER-AI"));
  el.btnStart2p.addEventListener("click", showNamesSetup);

  el.btnNamesBack.addEventListener("click", () => showScreen("start"));
  el.formNames.addEventListener("submit", (e) => {
    e.preventDefault();
    startMatch("2p", el.inputP1Name.value, el.inputP2Name.value);
  });

  el.btnMenuTop.addEventListener("click", () => {
    state.isBusy = false;
    el.overlayPass.classList.add("hidden");
    showScreen("start");
  });

  el.btnMainMenu.addEventListener("click", () => {
    state.isBusy = false;
    showScreen("start");
  });

  el.btnRematch.addEventListener("click", () => {
    startMatch(state.mode, state.p1Name, state.p2Name);
  });

  el.btnPassReady.addEventListener("click", () => {
    el.overlayPass.classList.add("hidden");
    sfx.lock();
    applyInputModeUI();
  });

  // Card clicks / taps
  document.querySelectorAll(".hex-card").forEach((card) => {
    card.addEventListener("click", () => {
      if (state.mode === "2p" && !isMobileTouchMode()) {
        // Card clicks are disabled on laptop in 2-player mode
        return;
      }
      const player = card.dataset.player;
      const choice = card.dataset.choice;
      lockChoice(player, choice);
    });
  });

  // Keyboard controls:
  //   1P: R, P, S
  //   2P Laptop: P1 uses A, S, D  |  P2 uses J, K, L
  document.addEventListener("keydown", (e) => {
    if (!screens.arena.classList.contains("active")) return;
    if (e.repeat || state.isBusy) return;

    const key = e.key.toLowerCase();

    if (state.mode === "1p") {
      const choice = KEYS_1P[key];
      if (choice) lockChoice("p1", choice);
    } else if (state.mode === "2p" && !isMobileTouchMode()) {
      if (KEYS_2P_P1[key]) {
        lockChoice("p1", KEYS_2P_P1[key]);
      } else if (KEYS_2P_P2[key]) {
        lockChoice("p2", KEYS_2P_P2[key]);
      }
    }
  });

  window.addEventListener("resize", () => {
    resizeCanvas();
    if (screens.arena.classList.contains("active") && !state.isBusy) {
      applyInputModeUI();
    }
  });

  // Init
  resizeCanvas();
  setupCardTilt();
})();
