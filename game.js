(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const screen = document.getElementById("screen");
  const screenTitle = document.getElementById("screen-title");
  const screenCopy = document.getElementById("screen-copy");
  const screenEyebrow = document.getElementById("screen-eyebrow");
  const screenButton = document.getElementById("screen-button");
  const toast = document.getElementById("toast");
  const keys = new Set();
  const W = canvas.width;
  const H = canvas.height;

  const levels = [
    {
      name: "The Amber Threshold",
      title: "The<br><em>Amber</em><br>Threshold",
      description: "A quiet world, sealed in gold. Find the amber fragments and wake the ancient bell.",
      note: "Amber catches the light of things long gone. The old mechanism may answer to it.",
      environment: "AMBER VEIL · 18° C",
      scene: "CAVERN I — 01",
      objective: "Gather the amber fragments",
      total: 3,
      puzzle: "The bell is silent",
      exitX: 880,
      start: { x: 54, y: 430 },
      platforms: [
        { x: 0, y: 490, w: 960, h: 50, type: "ground" },
        { x: 174, y: 414, w: 145, h: 18 }, { x: 380, y: 350, w: 144, h: 18 },
        { x: 602, y: 414, w: 150, h: 18 }, { x: 765, y: 348, w: 122, h: 18 }
      ],
      spikes: [{ x: 330, y: 476, w: 34, h: 14 }, { x: 543, y: 476, w: 38, h: 14 }],
      shards: [{ x: 235, y: 380 }, { x: 448, y: 316 }, { x: 675, y: 380 }],
      glyphs: [{ x: 707, y: 458, name: "bell", label: "Ancient bell" }],
      gateX: 832,
      exitY: 292,
      background: "amber"
    },
    {
      name: "The Fossil Choir",
      title: "The<br><em>Fossil</em><br>Choir",
      description: "The deeper chamber sings in riddles. Wake its runes in the order the fossils remember.",
      note: "A faded mural shows a sun above a crescent moon. The choir answers in that order.",
      environment: "FOSSIL CHOIR · 11° C",
      scene: "CAVERN II — 02",
      objective: "Gather shards & wake the runes",
      total: 4,
      puzzle: "Rune sequence: sun → moon",
      exitX: 888,
      start: { x: 50, y: 430 },
      platforms: [
        { x: 0, y: 490, w: 960, h: 50, type: "ground" },
        { x: 120, y: 410, w: 138, h: 18 }, { x: 310, y: 340, w: 135, h: 18 },
        { x: 495, y: 405, w: 150, h: 18 }, { x: 694, y: 333, w: 145, h: 18 }
      ],
      spikes: [{ x: 269, y: 476, w: 30, h: 14 }, { x: 457, y: 476, w: 30, h: 14 }, { x: 658, y: 476, w: 28, h: 14 }],
      shards: [{ x: 184, y: 376 }, { x: 369, y: 306 }, { x: 550, y: 371 }, { x: 758, y: 299 }],
      glyphs: [
        { x: 385, y: 458, name: "sun", label: "Sun rune" },
        { x: 609, y: 458, name: "moon", label: "Moon rune" }
      ],
      sequence: ["sun", "moon"],
      gateX: 843,
      exitY: 277,
      background: "fossil"
    }
  ];

  let levelIndex = 0;
  let level = levels[levelIndex];
  let player = { x: 54, y: 430, w: 25, h: 38, vx: 0, vy: 0, grounded: false, facing: 1 };
  let gameState = "title";
  let collected = 0;
  let activated = [];
  let lastTime = 0;
  let toastTimer = 0;
  let audioContext = null;
  let soundEnabled = true;
  let animationTime = 0;

  function updatePanel() {
    document.getElementById("chapter-number").textContent = String(levelIndex + 1).padStart(2, "0");
    document.getElementById("level-title").innerHTML = level.title;
    document.getElementById("level-description").textContent = level.description;
    document.getElementById("journal-note").textContent = level.note;
    document.getElementById("environment-label").textContent = level.environment;
    document.getElementById("scene-coordinates").textContent = level.scene;
    document.getElementById("objective-text").textContent = level.objective;
    document.getElementById("shard-count").textContent = collected;
    document.getElementById("shard-total").textContent = level.total;
    document.getElementById("puzzle-status").textContent = puzzleStatus();
    document.getElementById("level-indicator").innerHTML = `CHAPTER 0${levelIndex + 1} <i>—</i> ${level.name.toUpperCase()}`;
    document.getElementById("frame-tip").textContent = levelIndex === 0 ? "THE CAVERNS HOLD THEIR BREATH" : "FOLLOW THE FOSSIL SONG";
  }

  function puzzleStatus() {
    if (level.sequence) {
      return activated.length === level.sequence.length ? "The choir is awake" : `${activated.length} / ${level.sequence.length} runes awakened`;
    }
    return activated.length ? "The bell is ringing" : "The bell is silent";
  }

  function requirementsMet() {
    return collected === level.total && (level.sequence ? activated.length === level.sequence.length : activated.length === 1);
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    toastTimer = 1.7;
  }

  function playTone(frequency, duration, type = "sine") {
    if (!soundEnabled) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    try {
      audioContext = audioContext || new AudioCtor();
      if (audioContext.state === "suspended") audioContext.resume();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
      gain.gain.setValueAtTime(0.055, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + duration);
    } catch (error) {
      console.warn("Sound effect could not be played.", error);
    }
  }

  function startGame() {
    if (gameState === "title" || gameState === "paused") gameState = "playing";
    screen.classList.add("hidden");
    lastTime = performance.now();
    keys.clear();
    requestAnimationFrame(loop);
  }

  function showScreen(state, title, copy, buttonText, eyebrow) {
    gameState = state;
    screenTitle.innerHTML = title;
    screenCopy.textContent = copy;
    screenEyebrow.textContent = eyebrow;
    screenButton.querySelector("span:first-child").textContent = buttonText;
    screen.classList.remove("hidden");
    keys.clear();
  }

  function beginLevel(index) {
    levelIndex = index;
    level = levels[levelIndex];
    level.shards.forEach(shard => { shard.taken = false; });
    collected = 0;
    activated = [];
    player = { x: level.start.x, y: level.start.y, w: 25, h: 38, vx: 0, vy: 0, grounded: false, facing: 1 };
    updatePanel();
  }

  function restartLevel() {
    beginLevel(levelIndex);
    gameState = "playing";
    screen.classList.add("hidden");
    showToast("THE CAVERN SETTLES AROUND YOU");
  }

  function activateNearGlyph() {
    const glyph = level.glyphs.find(item => !activated.includes(item.name) &&
      Math.abs((player.x + player.w / 2) - item.x) < 52 &&
      Math.abs((player.y + player.h / 2) - item.y) < 64);
    if (!glyph) {
      const wrongGlyph = level.glyphs.find(item => Math.abs((player.x + player.w / 2) - item.x) < 52);
      if (wrongGlyph && level.sequence) showToast("THAT RUNE IS STILL SLEEPING");
      else showToast("NOTHING HERE ANSWERS");
      return;
    }
    if (collected < level.total) {
      showToast(`THE RUNE NEEDS ${level.total - collected} MORE AMBER FRAGMENT${level.total - collected === 1 ? "" : "S"}`);
      return;
    }
    if (level.sequence && glyph.name !== level.sequence[activated.length]) {
      activated = [];
      showToast("THE SONG FALTERS — FOLLOW THE MURAL");
      playTone(150, .24, "triangle");
      updatePanel();
      return;
    }
    activated.push(glyph.name);
    playTone(glyph.name === "moon" ? 640 : 480, .42, "sine");
    showToast(level.sequence ? `${glyph.label.toUpperCase()} AWAKENED` : "THE ANCIENT BELL RINGS");
    updatePanel();
    if (requirementsMet()) {
      document.getElementById("puzzle-status").textContent = "The gate is open";
    }
  }

  function handleInteract() {
    if (gameState !== "playing") return;
    const doorNear = Math.abs((player.x + player.w / 2) - level.exitX) < 58;
    if (doorNear) {
      if (!requirementsMet()) {
        const remaining = level.total - collected;
        if (remaining > 0) showToast(`THE GATE NEEDS ${remaining} MORE FRAGMENT${remaining === 1 ? "" : "S"}`);
        else showToast("WAKE THE ANCIENT MECHANISM FIRST");
        return;
      }
      if (levelIndex === 0) {
        beginLevel(1);
        showToast("A DEEPER SONG CALLS");
        playTone(540, .55);
      } else {
        showScreen("won", "The song<br><em>remembers you</em>", "The Fossil Choir rings through the caverns. The amber light will not be forgotten.", "PLAY AGAIN", "EXPEDITION COMPLETE");
        playTone(680, .8);
      }
      return;
    }
    activateNearGlyph();
  }

  function respawn() {
    player.x = level.start.x;
    player.y = level.start.y;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    showToast("THE STONE CATCHES YOU");
  }

  function update(dt) {
    animationTime += dt;
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toast.classList.remove("visible");
    }
    if (gameState !== "playing") return;

    const left = keys.has("ArrowLeft") || keys.has("KeyA") || keys.has("left");
    const right = keys.has("ArrowRight") || keys.has("KeyD") || keys.has("right");
    const speed = 220;
    player.vx = (right ? speed : 0) - (left ? speed : 0);
    if (player.vx !== 0) player.facing = Math.sign(player.vx);
    player.x += player.vx * dt;
    player.x = Math.max(0, Math.min(W - player.w, player.x));
    resolvePlatforms("x");

    player.vy = Math.min(player.vy + 1250 * dt, 760);
    player.y += player.vy * dt;
    player.grounded = false;
    resolvePlatforms("y");

    if (player.y > H + 40) respawn();
    for (const spike of level.spikes) {
      if (overlaps(player, { x: spike.x + 4, y: spike.y + 5, w: spike.w - 8, h: spike.h - 5 })) {
        respawn();
        break;
      }
    }
    for (const shard of level.shards) {
      if (!shard.taken && Math.hypot(player.x + player.w / 2 - shard.x, player.y + player.h / 2 - shard.y) < 25) {
        shard.taken = true;
        collected++;
        playTone(660 + collected * 100, .18);
        showToast("AMBER FRAGMENT RECOVERED");
        updatePanel();
      }
    }
  }

  function resolvePlatforms(axis) {
    for (const platform of level.platforms) {
      if (!overlaps(player, platform)) continue;
      if (axis === "x") {
        if (player.vx > 0) player.x = platform.x - player.w;
        else if (player.vx < 0) player.x = platform.x + platform.w;
      } else if (player.vy > 0) {
        player.y = platform.y - player.h;
        player.vy = 0;
        player.grounded = true;
      } else if (player.vy < 0) {
        player.y = platform.y + platform.h;
        player.vy = 0;
      }
    }
    if (axis === "x" && !requirementsMet()) {
      const gate = { x: level.exitX - 19, y: level.exitY, w: 38, h: H - level.exitY };
      if (overlaps(player, gate)) {
        if (player.vx > 0) player.x = gate.x - player.w;
        else if (player.vx < 0) player.x = gate.x + gate.w;
      }
    }
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function ellipse(x, y, rx, ry, color, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    if (level.background === "amber") {
      gradient.addColorStop(0, "#18211e"); gradient.addColorStop(.58, "#25302a"); gradient.addColorStop(1, "#31372c");
    } else {
      gradient.addColorStop(0, "#151d20"); gradient.addColorStop(.58, "#202b2c"); gradient.addColorStop(1, "#30372e");
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(levelIndex === 0 ? 500 : 485, 254, 8, 500, 254, 370);
    glow.addColorStop(0, levelIndex === 0 ? "rgba(227,164,76,.15)" : "rgba(121,175,155,.12)");
    glow.addColorStop(1, "rgba(22,31,28,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(9,15,14,.32)";
    ctx.beginPath();
    ctx.moveTo(0, 180);
    for (let x = 0; x <= W; x += 80) {
      ctx.lineTo(x, 118 + Math.sin(x * .018 + 1) * 55);
      ctx.lineTo(x + 40, 185 + Math.cos(x * .02) * 30);
    }
    ctx.lineTo(W, 330); ctx.lineTo(0, 330); ctx.fill();

    for (let i = 0; i < 17; i++) {
      const x = (i * 131 + 44) % W;
      const y = 110 + (i * 73) % 235;
      const pulse = .35 + (Math.sin(animationTime * 1.6 + i) + 1) * .16;
      ellipse(x, y, 2, 2, levelIndex === 0 ? "#efb95f" : "#b6c8a0", pulse);
    }

    for (let x = 48; x < W; x += 165) {
      const y = 230 + Math.sin(x * .018) * 34;
      ctx.strokeStyle = levelIndex === 0 ? "rgba(185,142,78,.28)" : "rgba(145,176,154,.25)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + 25, y + 30, x - 18, y + 55, x + 5, y + 86); ctx.stroke();
      ellipse(x, y + 24, 3, 5, "#a3a47b", .55);
    }
  }

  function drawPlatforms() {
    for (const p of level.platforms) {
      ctx.fillStyle = p.type === "ground" ? "#333a31" : "#42473a";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = p.type === "ground" ? "#7d795b" : "#99916b";
      ctx.fillRect(p.x, p.y, p.w, 3);
      ctx.fillStyle = "rgba(8,13,12,.3)";
      for (let i = p.x + 14; i < p.x + p.w; i += 28) {
        ctx.fillRect(i, p.y + 8, 1, Math.max(3, p.h - 10));
        if (p.h > 25) ctx.fillRect(i + 8, p.y + 30, 7, 2);
      }
      if (p.type === "ground") {
        ctx.fillStyle = "#252d27";
        ctx.fillRect(p.x, p.y + 10, p.w, p.h - 10);
        for (let i = 0; i < 22; i++) {
          const x = (i * 61 + 19) % W;
          ctx.fillStyle = i % 2 ? "#46483a" : "#55513e";
          ctx.fillRect(x, p.y + 15 + i % 3 * 8, 8 + i % 6, 2);
        }
      }
    }
  }

  function drawSpikes() {
    for (const spike of level.spikes) {
      const count = Math.floor(spike.w / 11);
      ctx.fillStyle = "#817d64";
      for (let i = 0; i < count; i++) {
        const x = spike.x + i * (spike.w / count);
        ctx.beginPath(); ctx.moveTo(x, spike.y + spike.h); ctx.lineTo(x + spike.w / count / 2, spike.y); ctx.lineTo(x + spike.w / count, spike.y + spike.h); ctx.fill();
      }
    }
  }

  function drawShard(shard, index) {
    if (shard.taken) return;
    const bob = Math.sin(animationTime * 3 + index) * 4;
    ctx.save();
    ctx.translate(shard.x, shard.y + bob);
    ctx.rotate(Math.sin(animationTime * 1.5 + index) * .14);
    ctx.shadowColor = "#f4b448"; ctx.shadowBlur = 17;
    ctx.fillStyle = "#f1bb65";
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(8, -3); ctx.lineTo(6, 8); ctx.lineTo(0, 12); ctx.lineTo(-7, 4); ctx.lineTo(-8, -5); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,241,192,.65)";
    ctx.beginPath(); ctx.moveTo(-2, -8); ctx.lineTo(2, -3); ctx.lineTo(0, 5); ctx.lineTo(-4, 1); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawGlyphs() {
    for (const glyph of level.glyphs) {
      const active = activated.includes(glyph.name);
      const near = Math.abs(player.x + player.w / 2 - glyph.x) < 60 && Math.abs(player.y + player.h / 2 - glyph.y) < 70;
      ctx.save();
      ctx.shadowColor = active ? "#f5bd68" : "#a8ac83";
      ctx.shadowBlur = active ? 20 : 6;
      ctx.strokeStyle = active ? "#e7b45f" : "#a2a488";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(glyph.x, glyph.y, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(glyph.x, glyph.y, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = active ? "#f3ca78" : "#b3b093";
      ctx.beginPath(); ctx.arc(glyph.x, glyph.y, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (near && !active) {
        ctx.fillStyle = "#e6d9bb";
        ctx.font = "10px monospace";
        ctx.textAlign = "center";
        ctx.fillText("E  " + glyph.label.toUpperCase(), glyph.x, glyph.y - 27);
      }
    }
  }

  function drawGate() {
    const open = requirementsMet();
    ctx.strokeStyle = open ? "#d9ad64" : "#756e54";
    ctx.lineWidth = 3;
    if (open) {
      ctx.shadowColor = "#e8ad55";
      ctx.shadowBlur = 18;
      ctx.strokeRect(level.exitX - 19, level.exitY, 38, H - level.exitY - 49);
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = "rgba(12,17,15,.8)";
      ctx.fillRect(level.exitX - 19, level.exitY, 38, H - level.exitY - 49);
      ctx.strokeRect(level.exitX - 19, level.exitY, 38, H - level.exitY - 49);
      ctx.lineWidth = 2;
      for (let y = level.exitY + 9; y < H - 56; y += 14) {
        ctx.beginPath(); ctx.moveTo(level.exitX - 15, y); ctx.lineTo(level.exitX + 15, y); ctx.stroke();
      }
    }
    ellipse(level.exitX, level.exitY - 2, 8, 8, open ? "#f1bd62" : "#777351", .9);
    if (Math.abs(player.x + player.w / 2 - level.exitX) < 70) {
      ctx.fillStyle = "#e6d9bb";
      ctx.font = "10px monospace";
      ctx.textAlign = "center";
      ctx.fillText(open ? "E  ENTER" : "GATE SEALED", level.exitX, level.exitY - 19);
    }
  }

  function drawPlayer() {
    const x = player.x;
    const y = player.y;
    const walking = Math.abs(player.vx) > 0;
    const step = walking && player.grounded ? Math.sin(animationTime * 17) * 3 : 0;
    ctx.save();
    ctx.translate(x + player.w / 2, y + player.h);
    ctx.scale(player.facing, 1);
    ellipse(0, 1, 16, 4, "#080d0c", .45);
    ctx.fillStyle = "#c29a61";
    ctx.fillRect(-8, -22, 16, 19);
    ctx.fillStyle = "#d5b77c";
    ctx.fillRect(-7, -33, 14, 13);
    ctx.fillStyle = "#30392e";
    ctx.fillRect(-8, -35, 16, 5);
    ctx.fillRect(-5, -40, 10, 5);
    ctx.fillStyle = "#eab357";
    ctx.fillRect(3, -29, 2, 2);
    ctx.fillStyle = "#4d4836";
    ctx.fillRect(-7, -4 + step, 6, 4);
    ctx.fillRect(2, -4 - step, 6, 4);
    ctx.fillStyle = "#818466";
    ctx.fillRect(-10, -20, 4, 10);
    ctx.restore();
  }

  function draw() {
    drawBackground();
    drawPlatforms();
    drawSpikes();
    level.shards.forEach(drawShard);
    drawGate();
    drawGlyphs();
    drawPlayer();
    ctx.fillStyle = "rgba(0,0,0,.1)";
    ctx.fillRect(0, 0, W, 3);
  }

  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000 || 0, .032);
    lastTime = now;
    update(dt);
    draw();
    if (gameState === "playing") requestAnimationFrame(loop);
  }

  function jump() {
    if (gameState === "playing" && player.grounded) {
      player.vy = -480;
      player.grounded = false;
      playTone(270, .08, "triangle");
    }
  }

  screenButton.addEventListener("click", () => {
    if (gameState === "won") beginLevel(0);
    startGame();
  });

  document.getElementById("sound-button").addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    document.getElementById("sound-label").textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
    document.getElementById("sound-button").setAttribute("aria-label", soundEnabled ? "Turn sound effects off" : "Turn sound effects on");
    if (soundEnabled) playTone(440, .12);
  });

  window.addEventListener("keydown", event => {
    const key = event.code;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(key)) event.preventDefault();
    if (key === "Escape" && (gameState === "playing" || gameState === "paused")) {
      if (gameState === "playing") showScreen("paused", "Take a<br><em>breath</em>", "The caverns will wait. Your expedition is still here.", "RESUME", "EXPEDITION PAUSED");
      else startGame();
      return;
    }
    if ((key === "Space" || key === "ArrowUp" || key === "KeyW") && !event.repeat) jump();
    if ((key === "KeyE" || key === "Enter") && !event.repeat) handleInteract();
    keys.add(key);
  });
  window.addEventListener("keyup", event => keys.delete(event.code));
  window.addEventListener("blur", () => keys.clear());

  document.querySelectorAll("[data-hold]").forEach(button => {
    const direction = button.dataset.hold;
    button.addEventListener("pointerdown", event => { event.preventDefault(); keys.add(direction); button.setPointerCapture(event.pointerId); });
    const release = () => keys.delete(direction);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  });
  document.querySelectorAll("[data-tap]").forEach(button => {
    button.addEventListener("pointerdown", event => {
      event.preventDefault();
      if (button.dataset.tap === "jump") jump();
      else handleInteract();
    });
  });

  beginLevel(0);
  draw();
})();
