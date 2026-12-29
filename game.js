(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const W = canvas.width;
  const H = canvas.height;

  // UI elements
  const oxygenFillEl = document.getElementById("oxygen-fill");
  const oxygenTextEl = document.getElementById("oxygen-text");
  const o2WarningEl = document.getElementById("o2-warning");
  const leaksTextEl = document.getElementById("leaks-text");
  const scannerTextEl = document.getElementById("scanner-text");
  const sectorTextEl = document.getElementById("sector-text");
  const timeTextEl = document.getElementById("time-text");
  const scoreTextEl = document.getElementById("score-text");
  const statusHintEl = document.getElementById("status-hint");
  const restartBtn = document.getElementById("restart-btn");
  const muteBtn = document.getElementById("mute-btn");

  const overlayEl = document.getElementById("overlay");
  const overlayEyebrow = document.getElementById("overlay-eyebrow");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayDesc = document.getElementById("overlay-desc");
  const startBtn = document.getElementById("start-btn");

  // Station bounds (single-screen hull interior)
  const STATION = {
    x: 44,
    y: 36,
    w: W - 88,
    h: H - 72,
    wall: 14,
  };

  // Recessed viewport windows looking out into space
  const WINDOWS = [
    { x: 112, y: 36, w: 120, h: 14, orient: "h" },
    { x: 416, y: 36, w: 128, h: 14, orient: "h" },
    { x: 728, y: 36, w: 120, h: 14, orient: "h" },
    { x: 112, y: H - 50, w: 120, h: 14, orient: "h" },
    { x: 416, y: H - 50, w: 128, h: 14, orient: "h" },
    { x: 728, y: H - 50, w: 120, h: 14, orient: "h" },
    { x: 44, y: 122, w: 14, h: 86, orient: "v" },
    { x: 44, y: 374, w: 14, h: 86, orient: "v" },
    { x: W - 58, y: 122, w: 14, h: 86, orient: "v" },
    { x: W - 58, y: 374, w: 14, h: 86, orient: "v" },
  ];

  // Industrial pipes running along corridors and rooms
  const PIPES = [
    { x1: 72, y1: 256, x2: 314, y2: 256, color: "#0ea5e9" },
    { x1: 646, y1: 256, x2: 888, y2: 256, color: "#0ea5e9" },
    { x1: 72, y1: 324, x2: 314, y2: 324, color: "#f59e0b" },
    { x1: 646, y1: 324, x2: 888, y2: 324, color: "#f59e0b" },
    { x1: 334, y1: 68, x2: 334, y2: 210, color: "#38bdf8" },
    { x1: 626, y1: 68, x2: 626, y2: 210, color: "#38bdf8" },
    { x1: 334, y1: 372, x2: 334, y2: 512, color: "#f43f5e" },
    { x1: 626, y1: 372, x2: 626, y2: 512, color: "#f43f5e" },
  ];

  // Control panels / consoles inside rooms (interactive O2 purge / diagnostics)
  const PANELS = [
    { x: 142, y: 60, w: 72, h: 20, accent: "#34d399", label: "MED O2", cooldown: 0 },
    { x: 400, y: 60, w: 160, h: 22, accent: "#38bdf8", label: "CMD O2", cooldown: 0 },
    { x: 740, y: 60, w: 76, h: 20, accent: "#a78bfa", label: "COMMS", cooldown: 0 },
    { x: 138, y: 500, w: 80, h: 20, accent: "#fbbf24", label: "CARGO", cooldown: 0 },
    { x: 416, y: 498, w: 128, h: 22, accent: "#f43f5e", label: "REACTOR", cooldown: 0 },
    { x: 738, y: 500, w: 84, h: 20, accent: "#fb923c", label: "ENGINE", cooldown: 0 },
  ];

  // Emergency warning lights mounted near doorways & hubs
  const WARNING_LIGHTS = [
    { x: 194, y: 244, phase: 0.0 },
    { x: 194, y: 336, phase: 1.6 },
    { x: 766, y: 244, phase: 0.8 },
    { x: 766, y: 336, phase: 2.4 },
    { x: 432, y: 228, phase: 0.4 },
    { x: 528, y: 228, phase: 2.0 },
    { x: 432, y: 352, phase: 1.2 },
    { x: 528, y: 352, phase: 2.8 },
  ];

  // Astronaut starting point (Airlock Spawn Pad in the central hub)
  const START_POS = {
    x: W / 2,
    y: H / 2,
  };

  // Connected rooms & corridor labels
  const ROOMS = [
    { name: "MEDBAY", x: 58, y: 50, w: 256, h: 196, tint: "rgba(52, 211, 153, 0.04)", labelX: 186, labelY: 82 },
    { name: "COMMAND", x: 328, y: 50, w: 304, h: 162, tint: "rgba(56, 189, 248, 0.05)", labelX: 480, labelY: 82 },
    { name: "COMMS", x: 646, y: 50, w: 256, h: 196, tint: "rgba(167, 139, 250, 0.04)", labelX: 774, labelY: 82 },
    { name: "CARGO BAY", x: 58, y: 334, w: 256, h: 196, tint: "rgba(251, 191, 36, 0.04)", labelX: 186, labelY: 504 },
    { name: "REACTOR", x: 328, y: 368, w: 304, h: 162, tint: "rgba(244, 63, 94, 0.05)", labelX: 480, labelY: 504 },
    { name: "ENGINE ROOM", x: 646, y: 334, w: 256, h: 196, tint: "rgba(251, 146, 60, 0.04)", labelX: 774, labelY: 504 },
  ];

  // Corridor floor strips connecting all rooms to the central Airlock Hub
  const CORRIDORS = [
    // Main horizontal spine corridor
    { x: 186, y: 246, w: 588, h: 88 },
    // North vertical connector (Hub <-> Command)
    { x: 432, y: 212, w: 96, h: 78 },
    // South vertical connector (Hub <-> Reactor)
    { x: 432, y: 290, w: 96, h: 78 },
  ];

  // Internal bulkheads & corridor walls creating connected rooms with wide doorways
  const WALLS = [
    // Left column outer corridor walls (Medbay & Cargo Bay)
    { x: 58, y: 246, w: 96, h: 14 },
    { x: 234, y: 246, w: 94, h: 14 },
    { x: 58, y: 320, w: 96, h: 14 },
    { x: 234, y: 320, w: 94, h: 14 },

    // Right column outer corridor walls (Comms & Engine Room)
    { x: 632, y: 246, w: 94, h: 14 },
    { x: 806, y: 246, w: 96, h: 14 },
    { x: 632, y: 320, w: 94, h: 14 },
    { x: 806, y: 320, w: 96, h: 14 },

    // Left vertical dividers (separating Medbay/Cargo from Command/Reactor)
    { x: 314, y: 50, w: 14, h: 196 },
    { x: 314, y: 334, w: 14, h: 196 },

    // Right vertical dividers (separating Comms/Engine from Command/Reactor)
    { x: 632, y: 50, w: 14, h: 196 },
    { x: 632, y: 334, w: 14, h: 196 },

    // Command south wall (with doorway into central hub)
    { x: 328, y: 212, w: 104, h: 14 },
    { x: 528, y: 212, w: 104, h: 14 },

    // Reactor north wall (with doorway into central hub)
    { x: 328, y: 354, w: 104, h: 14 },
    { x: 528, y: 354, w: 104, h: 14 },
  ];

  // Interactive bulkhead doors (block astronaut when closed; controlled by switches or nearby click/E)
  const DOORS = [
    { x: 154, y: 246, w: 80, h: 14, orient: "h", open: false, openAmt: 0, label: "MEDBAY" },
    { x: 726, y: 246, w: 80, h: 14, orient: "h", open: false, openAmt: 0, label: "COMMS" },
    { x: 432, y: 212, w: 96, h: 14, orient: "h", open: true, openAmt: 1, label: "COMMAND" },
    { x: 432, y: 354, w: 96, h: 14, orient: "h", open: true, openAmt: 1, label: "REACTOR" },
  ];

  // Environment switches that open/close doors and show which door they control
  const SWITCHES = [
    { x: 356, y: 268, doorIndex: 0, label: "MEDBAY" },
    { x: 604, y: 268, doorIndex: 1, label: "COMMS" },
    { x: 356, y: 312, doorIndex: 2, label: "COMMAND" },
    { x: 604, y: 312, doorIndex: 3, label: "REACTOR" },
  ];

  // Candidate leak spots inside connected rooms (distinct locations, clear of all walls)
  const LEAK_CANDIDATES = [
    // Medbay
    { x: 94, y: 86, nx: 1, ny: 1, room: "Medbay" },
    { x: 274, y: 86, nx: -1, ny: 1, room: "Medbay" },
    { x: 88, y: 196, nx: 1, ny: 0, room: "Medbay" },
    // Command
    { x: 374, y: 76, nx: 0, ny: 1, room: "Command" },
    { x: 586, y: 76, nx: 0, ny: 1, room: "Command" },
    { x: 480, y: 132, nx: 0, ny: 1, room: "Command" },
    // Comms
    { x: 684, y: 86, nx: 1, ny: 1, room: "Comms" },
    { x: 866, y: 86, nx: -1, ny: 1, room: "Comms" },
    { x: 872, y: 196, nx: -1, ny: 0, room: "Comms" },
    // Cargo Bay
    { x: 94, y: 494, nx: 1, ny: -1, room: "Cargo Bay" },
    { x: 274, y: 494, nx: -1, ny: -1, room: "Cargo Bay" },
    { x: 88, y: 390, nx: 1, ny: 0, room: "Cargo Bay" },
    // Reactor
    { x: 374, y: 504, nx: 0, ny: -1, room: "Reactor" },
    { x: 586, y: 504, nx: 0, ny: -1, room: "Reactor" },
    // Engine Room
    { x: 684, y: 494, nx: 1, ny: -1, room: "Engine Room" },
    { x: 866, y: 494, nx: -1, ny: -1, room: "Engine Room" },
    { x: 872, y: 390, nx: -1, ny: 0, room: "Engine Room" },
  ];

  // Audio synthesizer
  let audioCtx = null;
  let muted = false;
  let alarmCooldown = 0;

  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freq, duration, type = "sine", volume = 0.08, endFreq = null) {
    if (muted || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playSealChime() {
    playTone(520, 0.12, "triangle", 0.09, 680);
    setTimeout(() => playTone(780, 0.2, "sine", 0.08, 980), 90);
  }

  function playBump() {
    playTone(140, 0.12, "sawtooth", 0.06, 65);
  }

  function playLowO2Beep() {
    playTone(880, 0.09, "square", 0.03, 740);
  }

  function playSectorClear() {
    [440, 554, 659, 880].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.18, "triangle", 0.08), i * 80);
    });
  }

  // Stars background
  const stars = Array.from({ length: 120 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.6 + 0.4,
    phase: Math.random() * Math.PI * 2,
    speed: Math.random() * 1.8 + 0.6,
  }));

  // Game state
  let mode = "menu"; // "menu" | "playing" | "gameover" | "sector_clear"
  let sector = 1;
  let score = 0;
  let oxygen = 100;
  let leaks = [];
  let debris = [];
  let particles = [];
  let shake = 0;
  let time = 0;
  let sectorTimer = 0;
  let scannerStrength = 0;
  let scannerNearest = null;
  let scannerPulse = 0;
  let tutorialStep = 0; // 0=move, 1=scan close, 2=seal first, 3=remaining

  const player = {
    x: W / 2,
    y: H / 2,
    vx: 0,
    vy: 0,
    r: 14,
    angle: 0,
    sealing: false,
    sealTarget: null,
  };

  // Input
  const keys = new Set();
  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
      e.preventDefault();
    }
    if (code === "KeyM") {
      toggleMute();
      return;
    }
    if (code === "KeyR" && (mode === "playing" || mode === "gameover" || mode === "sector_clear")) {
      restartCurrentLevel();
      return;
    }
    if ((code === "KeyE" || code === "Space") && mode === "playing" && !keys.has(code)) {
      // Toggle any nearby switch or door if not right on top of a leak
      const nearLeak = leaks.some((l) => !l.sealed && Math.hypot(player.x - l.x, player.y - l.y) <= 72);
      if (!nearLeak) {
        let toggled = false;
        for (const sw of SWITCHES) {
          if (Math.hypot(player.x - sw.x, player.y - sw.y) <= 64) {
            const door = DOORS[sw.doorIndex];
            door.open = !door.open;
            playTone(door.open ? 460 : 280, 0.09, "triangle", 0.06, door.open ? 620 : 200);
            statusHintEl.textContent = `${sw.label} DOOR ${door.open ? "OPENED" : "LOCKED"}`;
            toggled = true;
            break;
          }
        }
        if (!toggled) {
          for (const door of DOORS) {
            const cx = door.x + door.w / 2;
            const cy = door.y + door.h / 2;
            if (Math.hypot(player.x - cx, player.y - cy) <= 68) {
              door.open = !door.open;
              playTone(door.open ? 420 : 280, 0.09, "triangle", 0.06, door.open ? 560 : 200);
              break;
            }
          }
        }
      }
    }
    keys.add(code);
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  // Mouse pointer tracking for clicking leaks & nearby control panels
  const pointer = { x: 0, y: 0, down: false };

  function toCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  }

  function tryActivatePanel(panel) {
    if (panel.cooldown > 0) return false;
    panel.cooldown = 14;
    oxygen = Math.min(100, oxygen + 12);
    score += 100;
    playTone(580, 0.14, "sine", 0.08, 880);
    const cx = panel.x + panel.w / 2;
    const cy = panel.y + panel.h / 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      spawnParticle(
        cx,
        cy,
        Math.cos(a) * (40 + Math.random() * 45),
        Math.sin(a) * (40 + Math.random() * 45),
        0.38,
        2.6,
        "#34d399"
      );
    }
    statusHintEl.textContent = `${panel.label} +12% O2 reserve!`;
    return true;
  }

  canvas.addEventListener("pointermove", (e) => {
    const p = toCanvasCoords(e);
    pointer.x = p.x;
    pointer.y = p.y;
  });

  canvas.addEventListener("pointerdown", (e) => {
    ensureAudio();
    const p = toCanvasCoords(e);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;

    if (mode !== "playing") return;

    // Click on a nearby control panel to trigger O2 reserve boost
    for (const panel of PANELS) {
      const cx = panel.x + panel.w / 2;
      const cy = panel.y + panel.h / 2;
      const hitPanel = p.x >= panel.x - 8 && p.x <= panel.x + panel.w + 8 &&
                       p.y >= panel.y - 8 && p.y <= panel.y + panel.h + 8;
      if (hitPanel && Math.hypot(player.x - cx, player.y - cy) <= 72) {
        tryActivatePanel(panel);
        return;
      }
    }

    // Click on a nearby environment switch to toggle its linked door
    for (const sw of SWITCHES) {
      if (Math.hypot(p.x - sw.x, p.y - sw.y) <= 22 && Math.hypot(player.x - sw.x, player.y - sw.y) <= 72) {
        const door = DOORS[sw.doorIndex];
        door.open = !door.open;
        playTone(door.open ? 460 : 280, 0.09, "triangle", 0.06, door.open ? 620 : 200);
        statusHintEl.textContent = `${sw.label} DOOR ${door.open ? "OPENED" : "LOCKED"}`;
        return;
      }
    }

    // Click on a nearby door to toggle it
    for (const door of DOORS) {
      const cx = door.x + door.w / 2;
      const cy = door.y + door.h / 2;
      const hitDoor = p.x >= door.x - 6 && p.x <= door.x + door.w + 6 &&
                      p.y >= door.y - 10 && p.y <= door.y + door.h + 10;
      if (hitDoor && Math.hypot(player.x - cx, player.y - cy) <= 78) {
        door.open = !door.open;
        playTone(door.open ? 420 : 280, 0.09, "triangle", 0.06, door.open ? 560 : 200);
        return;
      }
    }
  });

  window.addEventListener("pointerup", () => {
    pointer.down = false;
  });

  muteBtn.addEventListener("click", () => {
    toggleMute();
  });

  if (restartBtn) {
    restartBtn.addEventListener("click", () => {
      ensureAudio();
      restartCurrentLevel();
    });
  }

  function restartCurrentLevel() {
    setupSector(sector);
    mode = "playing";
    overlayEl.classList.add("hidden");
    statusHintEl.textContent = `Level ${sector} restarted`;
  }

  function toggleMute() {
    muted = !muted;
    muteBtn.textContent = muted ? "SFX OFF" : "SFX ON";
    muteBtn.classList.toggle("muted", muted);
  }

  startBtn.addEventListener("click", () => {
    ensureAudio();
    if (mode === "sector_clear") {
      nextSector();
    } else {
      startGame();
    }
  });

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function formatTime(sec) {
    const total = Math.max(0, Math.floor(sec));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function setupSector(num) {
    sector = num;
    oxygen = num === 1 ? 100 : 85;
    particles = [];
    shake = 0;
    sectorTimer = 0;
    tutorialStep = num === 1 ? 0 : 3;
    for (const panel of PANELS) {
      panel.cooldown = 0;
    }

    player.x = START_POS.x;
    player.y = START_POS.y;
    player.vx = 0;
    player.vy = 0;
    player.angle = -Math.PI / 2;
    player.sealing = false;
    player.sealTarget = null;
    scannerNearest = null;
    scannerStrength = 0;
    scannerPulse = 0;

    if (sector === 1) {
      // Guided starter stage: all doors open, zero debris, simple 3-leak route
      for (const door of DOORS) {
        door.open = true;
        door.openAmt = 1;
      }
      const starterRoute = [
        { x: 480, y: 132, nx: 0, ny: 1, room: "Command" },
        { x: 274, y: 86, nx: -1, ny: 1, room: "Medbay" },
        { x: 480, y: 492, nx: 0, ny: -1, room: "Reactor" },
      ];
      leaks = starterRoute.map((c, idx) => {
        const len = Math.hypot(c.nx, c.ny) || 1;
        return {
          id: idx,
          room: c.room,
          x: c.x,
          y: c.y,
          nx: c.nx / len,
          ny: c.ny / len,
          state: "active",
          sealed: false,
          progress: 0,
          sealTime: 0.85,
          pulse: idx * 1.4,
        };
      });
      debris = [];
    } else {
      // Subsequent sectors: close side doors & spread leaks across distinct rooms
      DOORS.forEach((door, i) => {
        door.open = i >= 2;
        door.openAmt = door.open ? 1 : 0;
      });

      const leakCount = Math.min(LEAK_CANDIDATES.length, 3 + sector);
      const pool = shuffle(LEAK_CANDIDATES);
      const chosen = [];
      const usedRooms = new Set();
      for (const c of pool) {
        if (chosen.length >= leakCount) break;
        if (!usedRooms.has(c.room)) {
          chosen.push(c);
          usedRooms.add(c.room);
        }
      }
      for (const c of pool) {
        if (chosen.length >= leakCount) break;
        if (!chosen.includes(c)) chosen.push(c);
      }

      leaks = chosen.map((c, idx) => {
        const len = Math.hypot(c.nx, c.ny) || 1;
        return {
          id: idx,
          room: c.room,
          x: c.x,
          y: c.y,
          nx: c.nx / len,
          ny: c.ny / len,
          state: "active", // "active" | "sealed"
          sealed: false,
          progress: 0,
          sealTime: 0.85 + Math.min(0.45, (sector - 1) * 0.08),
          pulse: Math.random() * Math.PI * 2,
        };
      });

      // Drifting debris hazards increase per sector
      const debrisCount = Math.min(7, 1 + sector);
      debris = [];
      for (let i = 0; i < debrisCount; i++) {
        let dx, dy;
        do {
          dx = STATION.x + 80 + Math.random() * (STATION.w - 160);
          dy = STATION.y + 80 + Math.random() * (STATION.h - 160);
        } while (Math.hypot(dx - player.x, dy - player.y) < 130);

        const angle = Math.random() * Math.PI * 2;
        const speed = 38 + Math.random() * 34 + sector * 7;
        debris.push({
          x: dx,
          y: dy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 11 + Math.random() * 7,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 2.4,
        });
      }
    }

    updateHUD();
  }

  function startGame() {
    ensureAudio();
    score = 0;
    setupSector(1);
    mode = "playing";
    overlayEl.classList.add("hidden");
    statusHintEl.textContent = "Find & seal all breaches!";
  }

  function nextSector() {
    setupSector(sector + 1);
    mode = "playing";
    overlayEl.classList.add("hidden");
    statusHintEl.textContent = `Sector ${sector} — hull breaches active!`;
  }

  function triggerGameOver() {
    mode = "gameover";
    const sealedCount = leaks.filter((l) => l.sealed).length;
    overlayEyebrow.textContent = "OXYGEN DEPLETED";
    overlayTitle.textContent = "MISSION FAILED";
    overlayDesc.innerHTML =
      `Level <strong>${sector}</strong> &middot; Leaks Sealed: <strong>${sealedCount} / ${leaks.length}</strong> &middot; Time: <strong>${formatTime(sectorTimer)}</strong><br />` +
      `Final Score: <strong>${score}</strong>. Oxygen ran out before all leaks were sealed.`;
    startBtn.textContent = "TRY AGAIN";
    overlayEl.classList.remove("hidden");
    statusHintEl.textContent = "Press R or click Try Again";
  }

  function triggerSectorClear() {
    mode = "sector_clear";
    const o2Pct = Math.round(oxygen);
    const o2Bonus = o2Pct * 10;
    score += o2Bonus;
    playSectorClear();
    updateHUD();
    overlayEyebrow.textContent = `LEVEL ${sector} COMPLETE — LEVEL ${sector + 1} UNLOCKED`;
    overlayTitle.textContent = "ALL LEAKS SEALED!";
    overlayDesc.innerHTML =
      `Oxygen Remaining: <strong>${o2Pct}%</strong> &middot; Time: <strong>${formatTime(sectorTimer)}</strong> (Bonus: <strong>+${o2Bonus}</strong>)<br />` +
      `Total Score: <strong>${score}</strong>. Ready for Level ${sector + 1}?`;
    startBtn.textContent = `PLAY LEVEL ${sector + 1}`;
    overlayEl.classList.remove("hidden");
    statusHintEl.textContent = `Level ${sector + 1} unlocked!`;
  }

  function spawnParticle(x, y, vx, vy, life, size, color) {
    if (particles.length > 260) return;
    particles.push({ x, y, vx, vy, life, maxLife: life, size, color });
  }

  function segmentIntersectsRect(x1, y1, x2, y2, rect) {
    const minX = rect.x;
    const maxX = rect.x + rect.w;
    const minY = rect.y;
    const maxY = rect.y + rect.h;
    let t0 = 0;
    let t1 = 1;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const p = [-dx, dx, -dy, dy];
    const q = [x1 - minX, maxX - x1, y1 - minY, maxY - y1];
    for (let i = 0; i < 4; i++) {
      if (p[i] === 0) {
        if (q[i] < 0) return false;
      } else {
        const t = q[i] / p[i];
        if (p[i] < 0) {
          if (t > t1) return false;
          if (t > t0) t0 = t;
        } else {
          if (t < t0) return false;
          if (t < t1) t1 = t;
        }
      }
    }
    return t0 <= t1;
  }

  function hasLineOfSight(x1, y1, x2, y2) {
    for (const wall of WALLS) {
      if (segmentIntersectsRect(x1, y1, x2, y2, wall)) return false;
    }
    for (const door of DOORS) {
      if (door.openAmt < 0.72 && segmentIntersectsRect(x1, y1, x2, y2, door)) return false;
    }
    return true;
  }

  function resolveCircleRect(circle, rect) {
    const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq < circle.r * circle.r) {
      const dist = Math.sqrt(distSq) || 0.001;
      const overlap = circle.r - dist;
      const nx = dx / dist;
      const ny = dy / dist;
      circle.x += nx * overlap;
      circle.y += ny * overlap;

      const dot = circle.vx * nx + circle.vy * ny;
      if (dot < 0) {
        circle.vx -= 1.35 * dot * nx;
        circle.vy -= 1.35 * dot * ny;
      }
      return true;
    }
    return false;
  }

  function updateHUD() {
    const pct = Math.max(0, Math.round(oxygen));
    oxygenTextEl.textContent = `${pct}%`;
    oxygenFillEl.style.width = `${Math.max(0, Math.min(100, oxygen))}%`;
    oxygenFillEl.classList.toggle("warn", oxygen <= 50 && oxygen > 30);
    oxygenFillEl.classList.toggle("danger", oxygen <= 30);
    if (o2WarningEl) {
      const low = oxygen <= 30;
      o2WarningEl.classList.toggle("hidden", !low);
      o2WarningEl.textContent = oxygen <= 15 ? "CRITICAL!" : "LOW!";
    }

    const sealedCount = leaks.filter((l) => l.sealed).length;
    leaksTextEl.textContent = `${sealedCount} / ${leaks.length}`;
    if (scannerTextEl) {
      const sigPct = Math.round(scannerStrength * 100);
      scannerTextEl.textContent = `${sigPct}%`;
      scannerTextEl.style.color = sigPct >= 75 ? "#fb7185" : sigPct >= 40 ? "#fbbf24" : "#38bdf8";
    }
    sectorTextEl.textContent = String(sector);
    if (timeTextEl) timeTextEl.textContent = formatTime(sectorTimer);
    scoreTextEl.textContent = String(score);
  }

  function update(dt) {
    time += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 18);

    // Update particles even on menus
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }

    if (mode !== "playing") return;

    sectorTimer += dt;

    // Movement input
    let ix = 0;
    let iy = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) iy -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) iy += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;

    const len = Math.hypot(ix, iy);
    if (len > 0) {
      ix /= len;
      iy /= len;
      const thrust = 560;
      player.vx += ix * thrust * dt;
      player.vy += iy * thrust * dt;
      player.angle = Math.atan2(iy, ix);

      // Thruster exhaust puffs
      if (Math.random() < 0.75) {
        const px = player.x - ix * (player.r + 3);
        const py = player.y - iy * (player.r + 3);
        spawnParticle(
          px + (Math.random() - 0.5) * 4,
          py + (Math.random() - 0.5) * 4,
          -ix * (70 + Math.random() * 50) + (Math.random() - 0.5) * 30,
          -iy * (70 + Math.random() * 50) + (Math.random() - 0.5) * 30,
          0.22 + Math.random() * 0.14,
          2.5 + Math.random() * 2,
          "rgba(125, 211, 252, 0.85)"
        );
      }
    }

    // Zero-G damping
    const damp = Math.pow(0.08, dt);
    player.vx *= damp;
    player.vy *= damp;

    // Max speed clamp
    const speed = Math.hypot(player.vx, player.vy);
    const maxSpeed = 240;
    if (speed > maxSpeed) {
      player.vx = (player.vx / speed) * maxSpeed;
      player.vy = (player.vy / speed) * maxSpeed;
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Outer hull bounds
    const minX = STATION.x + STATION.wall + player.r;
    const maxX = STATION.x + STATION.w - STATION.wall - player.r;
    const minY = STATION.y + STATION.wall + player.r;
    const maxY = STATION.y + STATION.h - STATION.wall - player.r;
    if (player.x < minX) { player.x = minX; player.vx = Math.abs(player.vx) * 0.4; }
    if (player.x > maxX) { player.x = maxX; player.vx = -Math.abs(player.vx) * 0.4; }
    if (player.y < minY) { player.y = minY; player.vy = Math.abs(player.vy) * 0.4; }
    if (player.y > maxY) { player.y = maxY; player.vy = -Math.abs(player.vy) * 0.4; }

    // Internal bulkheads
    for (const wall of WALLS) {
      resolveCircleRect(player, wall);
    }

    // Solid control panels
    for (const panel of PANELS) {
      resolveCircleRect(player, panel);
    }

    // Animate & collide with closed doors
    for (const door of DOORS) {
      const target = door.open ? 1 : 0;
      door.openAmt += (target - door.openAmt) * Math.min(1, dt * 8);
      if (door.openAmt < 0.72) {
        resolveCircleRect(player, door);
      }
    }

    // Update debris
    for (const d of debris) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rot += d.rotSpeed * dt;

      const dMinX = STATION.x + STATION.wall + d.r;
      const dMaxX = STATION.x + STATION.w - STATION.wall - d.r;
      const dMinY = STATION.y + STATION.wall + d.r;
      const dMaxY = STATION.y + STATION.h - STATION.wall - d.r;
      if (d.x < dMinX) { d.x = dMinX; d.vx = Math.abs(d.vx); }
      if (d.x > dMaxX) { d.x = dMaxX; d.vx = -Math.abs(d.vx); }
      if (d.y < dMinY) { d.y = dMinY; d.vy = Math.abs(d.vy); }
      if (d.y > dMaxY) { d.y = dMaxY; d.vy = -Math.abs(d.vy); }

      for (const wall of WALLS) {
        resolveCircleRect(d, wall);
      }
      for (const panel of PANELS) {
        resolveCircleRect(d, panel);
      }

      // Debris hits player
      const dx = player.x - d.x;
      const dy = player.y - d.y;
      const dist = Math.hypot(dx, dy);
      const minDist = player.r + d.r;
      if (dist < minDist && dist > 0.001) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minDist - dist;
        player.x += nx * overlap * 0.65;
        player.y += ny * overlap * 0.65;
        d.x -= nx * overlap * 0.35;
        d.y -= ny * overlap * 0.35;

        player.vx += nx * 170;
        player.vy += ny * 170;
        d.vx -= nx * 90;
        d.vy -= ny * 90;

        oxygen = Math.max(0, oxygen - 4.5);
        shake = 6;
        playBump();
        for (let s = 0; s < 8; s++) {
          const a = Math.random() * Math.PI * 2;
          spawnParticle(
            d.x + nx * d.r,
            d.y + ny * d.r,
            Math.cos(a) * (40 + Math.random() * 80),
            Math.sin(a) * (40 + Math.random() * 80),
            0.35,
            2.4,
            "#fb7185"
          );
        }
      }
    }

    // Update control panel cooldowns & allow E/SPACE activation when close
    for (const panel of PANELS) {
      if (panel.cooldown > 0) panel.cooldown = Math.max(0, panel.cooldown - dt);
    }

    // Leaks hiss & sealing logic (tap/click once to auto-repair while within reach)
    const clickingNearLeak = pointer.down && leaks.some((l) => !l.sealed && Math.hypot(pointer.x - l.x, pointer.y - l.y) <= 42);
    const wantsSeal = keys.has("Space") || keys.has("KeyE") || clickingNearLeak;

    if (keys.has("KeyE") || keys.has("Space")) {
      const nearLeakForPanel = leaks.some((l) => !l.sealed && Math.hypot(player.x - l.x, player.y - l.y) <= 62);
      if (!nearLeakForPanel) {
        for (const panel of PANELS) {
          const cx = panel.x + panel.w / 2;
          const cy = panel.y + panel.h / 2;
          if (panel.cooldown <= 0 && Math.hypot(player.x - cx, player.y - cy) <= 68) {
            tryActivatePanel(panel);
            break;
          }
        }
      }
    }
    let openCount = 0;
    let nearestLeak = null;
    let nearestDist = Infinity;

    for (const leak of leaks) {
      if (leak.sealed) continue;
      openCount++;
      leak.pulse += dt * 5;

      // Animated gas particles venting out (mist puffs + high-speed O2 streaks)
      const baseAngle = Math.atan2(leak.ny, leak.nx);
      if (Math.random() < 0.72) {
        const spread = (Math.random() - 0.5) * 0.55;
        const a = baseAngle + spread;
        const spd = 48 + Math.random() * 95;
        const isMist = Math.random() < 0.52;
        spawnParticle(
          leak.x + (Math.random() - 0.5) * 4,
          leak.y + (Math.random() - 0.5) * 4,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          isMist ? 0.55 + Math.random() * 0.35 : 0.25 + Math.random() * 0.2,
          isMist ? 4.5 + Math.random() * 4.5 : 1.6 + Math.random() * 1.4,
          isMist ? "rgba(186, 230, 253, 0.42)" : (Math.random() < 0.35 ? "#f43f5e" : "#e0f2fe")
        );
      }

      const d = Math.hypot(player.x - leak.x, player.y - leak.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearestLeak = leak;
      }
    }

    player.sealing = false;
    player.sealTarget = null;

    // Update leak proximity scanner (signal 0..1 gets stronger near active leaks)
    scannerNearest = nearestLeak;
    if (nearestLeak) {
      const maxRange = 460;
      scannerStrength = Math.max(0.08, Math.min(1, 1 - nearestDist / maxRange));
      const pulseSpeed = 1.4 + scannerStrength * 4.5;
      scannerPulse = (scannerPulse + dt * pulseSpeed) % 1;
    } else {
      scannerStrength = 0;
      scannerPulse = 0;
    }

    // Advance guided on-screen instructions as player completes each action
    const sealedCount = leaks.filter((l) => l.sealed).length;
    if (tutorialStep === 0 && Math.hypot(player.x - START_POS.x, player.y - START_POS.y) > 38) {
      tutorialStep = 1;
    }
    if (tutorialStep === 1 && nearestLeak && nearestDist <= 105) {
      tutorialStep = 2;
    }
    if (tutorialStep === 2 && sealedCount >= 1) {
      tutorialStep = 3;
    }

    if (nearestLeak && nearestDist <= 72 && hasLineOfSight(player.x, player.y, nearestLeak.x, nearestLeak.y)) {
      if (wantsSeal || nearestLeak.autoSealing) {
        nearestLeak.autoSealing = true;
        player.sealing = true;
        player.sealTarget = nearestLeak;
        player.angle = Math.atan2(nearestLeak.y - player.y, nearestLeak.x - player.x);
        nearestLeak.progress += dt / nearestLeak.sealTime;
        statusHintEl.textContent = "Sealing hull breach...";

        // Welding sparks
        if (Math.random() < 0.85) {
          const a = Math.random() * Math.PI * 2;
          spawnParticle(
            nearestLeak.x,
            nearestLeak.y,
            Math.cos(a) * (40 + Math.random() * 110),
            Math.sin(a) * (40 + Math.random() * 110),
            0.2 + Math.random() * 0.18,
            2 + Math.random() * 1.5,
            Math.random() < 0.5 ? "#fde047" : "#38bdf8"
          );
        }

        if (nearestLeak.progress >= 1) {
          nearestLeak.sealed = true;
          nearestLeak.state = "sealed";
          nearestLeak.progress = 1;
          score += 200;
          oxygen = Math.min(100, oxygen + 6);
          shake = 3.5;
          playSealChime();
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2;
            spawnParticle(
              nearestLeak.x,
              nearestLeak.y,
              Math.cos(a) * (60 + Math.random() * 60),
              Math.sin(a) * (60 + Math.random() * 60),
              0.42,
              3,
              "#34d399"
            );
          }
          openCount--;
        }
      } else {
        nearestLeak.progress = Math.max(0, nearestLeak.progress - dt * 0.25);
        statusHintEl.textContent = "Hold SPACE or E to seal!";
      }
    } else {
      for (const leak of leaks) {
        if (!leak.sealed && leak.progress > 0) {
          leak.progress = Math.max(0, leak.progress - dt * 0.18);
        }
      }
      statusHintEl.textContent = `${openCount} breach${openCount === 1 ? "" : "es"} remaining`;
    }

    // Drain oxygen based on open leaks (tuned, winnable limit on Level 2+)
    const drainRate =
      sector === 1
        ? 0.9 + openCount * 0.62
        : 1.15 + openCount * (0.72 + (sector - 2) * 0.12);
    oxygen -= drainRate * dt;

    if (oxygen <= 25 && oxygen > 0) {
      alarmCooldown -= dt;
      if (alarmCooldown <= 0) {
        playLowO2Beep();
        alarmCooldown = 0.85;
      }
    }

    if (openCount === 0) {
      triggerSectorClear();
    } else if (oxygen <= 0) {
      oxygen = 0;
      triggerGameOver();
    }

    updateHUD();
  }

  function draw() {
    ctx.save();

    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    // Deep space background
    ctx.fillStyle = "#04070e";
    ctx.fillRect(0, 0, W, H);

    // Twinkling stars
    for (const s of stars) {
      const alpha = 0.35 + 0.5 * Math.sin(time * s.speed + s.phase);
      ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant nebula & planet glow visible outside the station windows
    const neb = ctx.createRadialGradient(110, 120, 10, 110, 120, 260);
    neb.addColorStop(0, "rgba(56, 189, 248, 0.14)");
    neb.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, W, H);

    // Subtle planet silhouette peeking near upper-right space
    ctx.save();
    const pGrad = ctx.createRadialGradient(880, 44, 8, 905, 68, 72);
    pGrad.addColorStop(0, "rgba(125, 211, 252, 0.32)");
    pGrad.addColorStop(0.55, "rgba(30, 58, 138, 0.28)");
    pGrad.addColorStop(1, "rgba(4, 7, 14, 0)");
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(905, 68, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Station interior base floor
    ctx.fillStyle = "#0b1322";
    ctx.fillRect(STATION.x, STATION.y, STATION.w, STATION.h);

    // Subtle room color tints
    for (const room of ROOMS) {
      ctx.fillStyle = room.tint;
      ctx.fillRect(room.x, room.y, room.w, room.h);
    }

    // Corridor floor strips connecting all rooms
    ctx.fillStyle = "rgba(30, 41, 59, 0.55)";
    for (const c of CORRIDORS) {
      ctx.fillRect(c.x, c.y, c.w, c.h);
    }

    // Corridor center guide lines
    ctx.save();
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(STATION.x + 28, START_POS.y);
    ctx.lineTo(STATION.x + STATION.w - 28, START_POS.y);
    ctx.moveTo(START_POS.x, 212);
    ctx.lineTo(START_POS.x, 368);
    ctx.stroke();
    ctx.restore();

    // Subtle deck grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.055)";
    ctx.lineWidth = 1;
    for (let gx = STATION.x + 40; gx < STATION.x + STATION.w; gx += 40) {
      ctx.beginPath();
      ctx.moveTo(gx, STATION.y);
      ctx.lineTo(gx, STATION.y + STATION.h);
      ctx.stroke();
    }
    for (let gy = STATION.y + 40; gy < STATION.y + STATION.h; gy += 40) {
      ctx.beginPath();
      ctx.moveTo(STATION.x, gy);
      ctx.lineTo(STATION.x + STATION.w, gy);
      ctx.stroke();
    }

    // Astronaut starting point: Airlock Spawn Pad
    ctx.save();
    ctx.translate(START_POS.x, START_POS.y);
    ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(125, 211, 252, 0.72)";
    ctx.font = "700 9px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("START", 0, 44);
    ctx.restore();

    // Room labels
    ctx.fillStyle = "rgba(148, 163, 184, 0.28)";
    ctx.font = "700 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    for (const room of ROOMS) {
      ctx.fillText(room.name, room.labelX, room.labelY);
    }

    // Industrial pipes with flange joints
    for (const p of PIPES) {
      const isHoriz = p.y1 === p.y2;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(p.x1, p.y1);
      ctx.lineTo(p.x2, p.y2);
      ctx.stroke();

      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x1, p.y1);
      ctx.lineTo(p.x2, p.y2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Specular highlight
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x1, p.y1 - 1.5);
      ctx.lineTo(p.x2, p.y2 - 1.5);
      ctx.stroke();

      // Flange rings
      ctx.fillStyle = "#64748b";
      const len = Math.hypot(p.x2 - p.x1, p.y2 - p.y1);
      const count = Math.floor(len / 58);
      for (let i = 1; i < count; i++) {
        const t = i / count;
        const fx = p.x1 + (p.x2 - p.x1) * t;
        const fy = p.y1 + (p.y2 - p.y1) * t;
        if (isHoriz) ctx.fillRect(fx - 2, fy - 5, 4, 10);
        else ctx.fillRect(fx - 5, fy - 2, 10, 4);
      }
    }

    // Control panels / consoles with animated indicator LEDs
    for (const panel of PANELS) {
      ctx.fillStyle = "#172033";
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1.5;
      ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
      ctx.strokeRect(panel.x, panel.y, panel.w, panel.h);

      // Mini screen glow
      ctx.fillStyle = panel.accent;
      ctx.globalAlpha = 0.25 + 0.08 * Math.sin(time * 2.5 + panel.x);
      ctx.fillRect(panel.x + 5, panel.y + 4, panel.w - 22, panel.h - 8);
      ctx.globalAlpha = 1;

      // Tiny blinking LED buttons
      for (let b = 0; b < 3; b++) {
        const on = panel.cooldown <= 0 && Math.sin(time * (3 + b * 1.1) + panel.x + b) > 0.1;
        ctx.fillStyle = on ? panel.accent : "#334155";
        ctx.beginPath();
        ctx.arc(panel.x + panel.w - 8, panel.y + 5 + b * 5, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Interaction prompt when astronaut is close enough to control panel
      if (mode === "playing") {
        const cx = panel.x + panel.w / 2;
        const cy = panel.y + panel.h / 2;
        if (Math.hypot(player.x - cx, player.y - cy) <= 72) {
          const promptY = panel.y > H / 2 ? panel.y - 22 : panel.y + panel.h + 8;
          const text = panel.cooldown > 0 ? `RECHARGE ${Math.ceil(panel.cooldown)}s` : "[E] / CLICK O2+";
          ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
          ctx.fillRect(cx - 46, promptY, 92, 16);
          ctx.strokeStyle = panel.cooldown > 0 ? "#475569" : panel.accent;
          ctx.lineWidth = 1;
          ctx.strokeRect(cx - 46, promptY, 92, 16);
          ctx.fillStyle = panel.cooldown > 0 ? "#94a3b8" : "#e2e8f0";
          ctx.font = "700 8.5px 'Segoe UI', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(text, cx, promptY + 11);
        }
      }
    }

    // Outer metallic hull walls
    const hullGrad = ctx.createLinearGradient(STATION.x, STATION.y, STATION.x, STATION.y + STATION.h);
    hullGrad.addColorStop(0, "#475569");
    hullGrad.addColorStop(0.5, "#334155");
    hullGrad.addColorStop(1, "#1e293b");
    ctx.strokeStyle = hullGrad;
    ctx.lineWidth = STATION.wall;
    ctx.strokeRect(
      STATION.x + STATION.wall / 2,
      STATION.y + STATION.wall / 2,
      STATION.w - STATION.wall,
      STATION.h - STATION.wall
    );
    ctx.strokeStyle = "rgba(148, 163, 184, 0.38)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      STATION.x + STATION.wall,
      STATION.y + STATION.wall,
      STATION.w - STATION.wall * 2,
      STATION.h - STATION.wall * 2
    );

    // Space viewport windows recessed into outer hull walls
    for (const win of WINDOWS) {
      ctx.fillStyle = "rgba(7, 14, 28, 0.9)";
      ctx.fillRect(win.x, win.y, win.w, win.h);

      // Stars visible right through the glass
      ctx.save();
      ctx.beginPath();
      ctx.rect(win.x, win.y, win.w, win.h);
      ctx.clip();
      const skyGrad = ctx.createLinearGradient(win.x, win.y, win.x + win.w, win.y + win.h);
      skyGrad.addColorStop(0, "#020617");
      skyGrad.addColorStop(0.6, "#08142c");
      skyGrad.addColorStop(1, "#0f2547");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(win.x, win.y, win.w, win.h);

      // Mini stars inside viewport
      ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
      for (let i = 0; i < 6; i++) {
        const sx = win.x + ((win.x * 13 + i * 29) % Math.max(10, win.w - 6)) + 3;
        const sy = win.y + ((win.y * 7 + i * 17) % Math.max(6, win.h - 4)) + 2;
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }

      // Diagonal glass reflection streak
      ctx.fillStyle = "rgba(186, 230, 253, 0.22)";
      ctx.beginPath();
      ctx.moveTo(win.x + win.w * 0.22, win.y);
      ctx.lineTo(win.x + win.w * 0.34, win.y);
      ctx.lineTo(win.x + win.w * 0.2, win.y + win.h);
      ctx.lineTo(win.x + win.w * 0.08, win.y + win.h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Viewport frame
      ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(win.x, win.y, win.w, win.h);
    }

    // Internal metallic bulkheads with bevels and rivets
    for (const wall of WALLS) {
      const wGrad = ctx.createLinearGradient(wall.x, wall.y, wall.x, wall.y + wall.h);
      wGrad.addColorStop(0, "#475569");
      wGrad.addColorStop(0.45, "#283548");
      wGrad.addColorStop(1, "#1e293b");
      ctx.fillStyle = wGrad;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

      // Top/left specular highlight
      ctx.strokeStyle = "rgba(203, 213, 225, 0.38)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(wall.x + 0.5, wall.y + wall.h - 0.5);
      ctx.lineTo(wall.x + 0.5, wall.y + 0.5);
      ctx.lineTo(wall.x + wall.w - 0.5, wall.y + 0.5);
      ctx.stroke();

      // Bottom/right shadow edge
      ctx.strokeStyle = "rgba(2, 6, 23, 0.65)";
      ctx.beginPath();
      ctx.moveTo(wall.x + wall.w - 0.5, wall.y + 0.5);
      ctx.lineTo(wall.x + wall.w - 0.5, wall.y + wall.h - 0.5);
      ctx.lineTo(wall.x + 0.5, wall.y + wall.h - 0.5);
      ctx.stroke();

      // Corner rivets
      ctx.fillStyle = "rgba(148, 163, 184, 0.55)";
      const rOff = 3.5;
      const rivets = [
        [wall.x + rOff, wall.y + rOff],
        [wall.x + wall.w - rOff, wall.y + rOff],
        [wall.x + rOff, wall.y + wall.h - rOff],
        [wall.x + wall.w - rOff, wall.y + wall.h - rOff],
      ];
      for (const [rx, ry] of rivets) {
        ctx.beginPath();
        ctx.arc(rx, ry, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Interactive bulkhead doors (closed = solid red/amber barrier, open = retracted)
    for (const door of DOORS) {
      const halfW = (door.w / 2) * (1 - door.openAmt);
      if (halfW > 2) {
        // Left & right sliding blast door panels
        ctx.fillStyle = "#334155";
        ctx.fillRect(door.x, door.y + 1, halfW, door.h - 2);
        ctx.fillRect(door.x + door.w - halfW, door.y + 1, halfW, door.h - 2);

        // Glowing locked seam strip
        ctx.fillStyle = door.open ? "#34d399" : "#f43f5e";
        ctx.fillRect(door.x, door.y + door.h / 2 - 1.5, halfW, 3);
        ctx.fillRect(door.x + door.w - halfW, door.y + door.h / 2 - 1.5, halfW, 3);

        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1;
        ctx.strokeRect(door.x, door.y + 1, halfW, door.h - 2);
        ctx.strokeRect(door.x + door.w - halfW, door.y + 1, halfW, door.h - 2);
      }

      // Prompt badge when player is close to a closed door
      if (mode === "playing" && !door.open) {
        const cx = door.x + door.w / 2;
        const cy = door.y + door.h / 2;
        if (Math.hypot(player.x - cx, player.y - cy) <= 72) {
          ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
          ctx.fillRect(cx - 34, cy - 26, 68, 16);
          ctx.strokeStyle = "#f59e0b";
          ctx.lineWidth = 1;
          ctx.strokeRect(cx - 34, cy - 26, 68, 16);
          ctx.fillStyle = "#fde68a";
          ctx.font = "700 9px 'Segoe UI', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("E / SPACE", cx, cy - 15);
        }
      }
    }

    // Environment switches linked to doors (with conduit line + live state label)
    for (const sw of SWITCHES) {
      const door = DOORS[sw.doorIndex];
      const dcx = door.x + door.w / 2;
      const dcy = door.y + door.h / 2;

      // Dashed conduit line showing which door this switch controls
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = door.open ? "rgba(52, 211, 153, 0.3)" : "rgba(244, 63, 94, 0.3)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sw.x, sw.y);
      ctx.lineTo(dcx, dcy);
      ctx.stroke();
      ctx.restore();

      // Switch box
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = door.open ? "#34d399" : "#f43f5e";
      ctx.lineWidth = 1.5;
      ctx.fillRect(sw.x - 10, sw.y - 8, 20, 16);
      ctx.strokeRect(sw.x - 10, sw.y - 8, 20, 16);

      // Indicator LED
      ctx.fillStyle = door.open ? "#34d399" : "#f43f5e";
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, 4, 0, Math.PI * 2);
      ctx.fill();

      // Tiny state + target label
      ctx.fillStyle = door.open ? "#a7f3d0" : "#fecdd3";
      ctx.font = "700 8px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${sw.label} ${door.open ? "OPEN" : "LOCK"}`, sw.x, sw.y + 18);
    }

    // Emergency warning lights pulsing near doorways
    const urgency = oxygen <= 35 ? 7.5 : 3.2;
    const anyOpenLeak = leaks.some((l) => !l.sealed);
    for (const wl of WARNING_LIGHTS) {
      const pulse = anyOpenLeak ? 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(time * urgency + wl.phase), 2) : 0.15;
      const color = oxygen <= 35 ? "244, 63, 94" : "245, 158, 11";
      const glow = ctx.createRadialGradient(wl.x, wl.y, 1, wl.x, wl.y, 26);
      glow.addColorStop(0, `rgba(${color}, ${(pulse * 0.55).toFixed(2)})`);
      glow.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(wl.x, wl.y, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(${color}, ${(0.45 + pulse * 0.55).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(wl.x, wl.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Leaks
    for (const leak of leaks) {
      if (leak.sealed) {
        // Sealed green patch
        ctx.fillStyle = "#064e3b";
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(leak.x, leak.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#6ee7b7";
        ctx.beginPath();
        ctx.moveTo(leak.x - 4, leak.y);
        ctx.lineTo(leak.x - 1, leak.y + 3);
        ctx.lineTo(leak.x + 5, leak.y - 3);
        ctx.stroke();
      } else {
        const pulse = 18 + Math.sin(leak.pulse) * 6;
        const grad = ctx.createRadialGradient(leak.x, leak.y, 2, leak.x, leak.y, pulse * 1.4);
        grad.addColorStop(0, "rgba(244, 63, 94, 0.65)");
        grad.addColorStop(1, "rgba(244, 63, 94, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(leak.x, leak.y, pulse * 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Pulsing beacon ring
        ctx.strokeStyle = "rgba(251, 113, 133, 0.7)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(leak.x, leak.y, pulse, 0, Math.PI * 2);
        ctx.stroke();

        // Breach core
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath();
        ctx.arc(leak.x, leak.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff1f2";
        ctx.beginPath();
        ctx.arc(leak.x, leak.y, 3, 0, Math.PI * 2);
        ctx.fill();

        // Seal progress arc
        if (leak.progress > 0) {
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(
            leak.x,
            leak.y,
            24,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * leak.progress
          );
          ctx.stroke();
        }

        // Interaction prompt when astronaut is close enough and has line of sight (not behind wall/closed door)
        if (
          mode === "playing" &&
          Math.hypot(player.x - leak.x, player.y - leak.y) <= 72 &&
          hasLineOfSight(player.x, player.y, leak.x, leak.y)
        ) {
          const py = leak.y > 100 ? leak.y - 36 : leak.y + 24;
          ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
          ctx.fillRect(leak.x - 46, py, 92, 16);
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 1;
          ctx.strokeRect(leak.x - 46, py, 92, 16);
          ctx.fillStyle = "#e0f2fe";
          ctx.font = "700 8.5px 'Segoe UI', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("[E] / CLICK SEAL", leak.x, py + 11);
        }
      }
    }

    // Drifting debris
    for (const d of debris) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.fillStyle = "#475569";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const rad = d.r * (i % 2 === 0 ? 1 : 0.72);
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Welding beam
    if (player.sealing && player.sealTarget) {
      ctx.strokeStyle = Math.random() < 0.5 ? "#fde047" : "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      ctx.lineTo(player.sealTarget.x, player.sealTarget.y);
      ctx.stroke();
    }

    // Particles
    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Astronaut
    ctx.save();
    ctx.translate(player.x, player.y);

    // Expanding leak scanner sonar ring (pulses faster & stronger near active leaks)
    if (mode === "playing" && scannerNearest) {
      const ringR = 18 + scannerPulse * (42 + scannerStrength * 30);
      const ringAlpha = (1 - scannerPulse) * (0.18 + scannerStrength * 0.45);
      const col = scannerStrength >= 0.75 ? "244, 63, 94" : scannerStrength >= 0.4 ? "251, 191, 36" : "56, 189, 248";
      ctx.strokeStyle = `rgba(${col}, ${ringAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.5 + scannerStrength * 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Directional arc pointing toward nearest active leak
      const a = Math.atan2(scannerNearest.y - player.y, scannerNearest.x - player.x);
      ctx.strokeStyle = `rgba(${col}, ${(0.45 + scannerStrength * 0.55).toFixed(2)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 26, a - 0.35, a + 0.35);
      ctx.stroke();
    }

    // Subtle proximity pointers to open leaks
    if (mode === "playing") {
      for (const leak of leaks) {
        if (leak.sealed) continue;
        const dx = leak.x - player.x;
        const dy = leak.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 95) {
          const a = Math.atan2(dy, dx);
          const px = Math.cos(a) * 28;
          const py = Math.sin(a) * 28;
          ctx.fillStyle = "rgba(244, 63, 94, 0.75)";
          ctx.beginPath();
          ctx.arc(px, py, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.rotate(player.angle);
    // Backpack
    ctx.fillStyle = "#64748b";
    ctx.fillRect(-15, -8, 7, 16);
    // Suit body
    ctx.fillStyle = "#e2e8f0";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, player.r - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Visor
    ctx.fillStyle = "#0ea5e9";
    ctx.beginPath();
    ctx.arc(5, 0, 6.5, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.fill();
    ctx.restore();

    // Low oxygen vignette & flashing banner
    if (mode === "playing" && oxygen <= 30) {
      const intensity = ((30 - oxygen) / 30) * (0.28 + 0.12 * Math.sin(time * 7));
      const vig = ctx.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, W * 0.6);
      vig.addColorStop(0, "rgba(244, 63, 94, 0)");
      vig.addColorStop(1, `rgba(244, 63, 94, ${intensity.toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      const flash = 0.65 + 0.35 * Math.sin(time * 8);
      ctx.save();
      ctx.globalAlpha = flash;
      ctx.fillStyle = "rgba(136, 19, 55, 0.88)";
      ctx.fillRect(W / 2 - 110, 10, 220, 22);
      ctx.strokeStyle = "#fb7185";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(W / 2 - 110, 10, 220, 22);
      ctx.fillStyle = "#fff1f2";
      ctx.font = "800 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(oxygen <= 15 ? "⚠ CRITICAL OXYGEN!" : "⚠ LOW OXYGEN WARNING", W / 2, 25);
      ctx.restore();
    }

    // Short guided on-screen instruction pill (updates as player completes each action)
    if (mode === "playing") {
      const remaining = leaks.filter((l) => !l.sealed).length;
      const guideText =
        tutorialStep === 0
          ? "STEP 1: Move with WASD / Arrows toward the scanner ring"
          : tutorialStep === 1
          ? "STEP 2: Follow the stronger SIGNAL to locate the leak"
          : tutorialStep === 2
          ? "STEP 3: Press E / SPACE or Click the leak to seal it"
          : `Seal ${remaining} remaining leak${remaining === 1 ? "" : "s"} before O2 runs out`;

      ctx.save();
      const boxW = Math.min(460, ctx.measureText(guideText).width + 38);
      ctx.font = "700 11px 'Segoe UI', sans-serif";
      const tw = ctx.measureText(guideText).width + 32;
      const bx = W / 2 - tw / 2;
      const by = H - 30;
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.fillRect(bx, by, tw, 22);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, tw, 22);
      ctx.fillStyle = "#e0f2fe";
      ctx.textAlign = "center";
      ctx.fillText(guideText, W / 2, by + 15);
      ctx.restore();
    }

    ctx.restore();
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // Initial background setup
  setupSector(1);
  requestAnimationFrame(loop);
})();
