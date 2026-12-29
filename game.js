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
  const GRAVITY = 1250;
  const MAX_FALL_SPEED = 760;
  const JUMP_SPEED = 480;
  const COYOTE_DURATION = .12;
  const JUMP_BUFFER_DURATION = .14;

  const levels = [
    {
      name: "The Amber Threshold",
      title: "The<br><em>Amber</em><br>Threshold",
      description: "Your note reaches Veyra's outer wall. Gather the scattered heartstones to wake the threshold bell and unfold the first hidden path.",
      note: "The wall remembers: “Three hearts return the voice; one true note opens the road.”",
      environment: "AMBER VEIL · 18° C",
      scene: "CAVERN I — 01",
      objective: "Gather the amber fragments",
      total: 3,
      exitX: 880,
      start: { x: 54, y: 430 },
      platforms: [
        { x: 0, y: 490, w: 300, h: 50, type: "ground" },
        { x: 380, y: 490, w: 135, h: 50, type: "ground" },
        { x: 585, y: 490, w: 375, h: 50, type: "ground" },
        { x: 140, y: 414, w: 179, h: 18, type: "ledge" },
        { x: 380, y: 350, w: 144, h: 18, type: "ledge" },
        { x: 602, y: 414, w: 150, h: 18, type: "ledge" },
        { x: 765, y: 348, w: 122, h: 18, type: "ledge" },
        { x: 319, y: 382, w: 61, h: 18, type: "bridge" },
        { x: 524, y: 382, w: 78, h: 18, type: "bridge" },
        { x: 350, y: 400, w: 16, h: 90, type: "wall" },
        { x: 555, y: 400, w: 16, h: 90, type: "wall" }
      ],
      spikes: [{ x: 330, y: 516, w: 34, h: 14 }, { x: 543, y: 516, w: 38, h: 14 }],
      shards: [{ x: 235, y: 380 }, { x: 448, y: 316 }, { x: 675, y: 380 }],
      glyphs: [{ x: 707, y: 458, name: "bell", label: "Ancient bell", frequency: 392 }],
      gateX: 832,
      exitY: 292,
      background: "amber"
    },
    {
      name: "The Fossil Choir",
      title: "The<br><em>Fossil</em><br>Choir",
      description: "Beyond the threshold, the Fossil Choir carries music farther than footsteps. Its last gate answers only to the two tuned bells.",
      note: "A faded mural shows a sun above a crescent moon. Strike the Sun bell, then the Moon bell to stitch a pathway through the dark.",
      environment: "FOSSIL CHOIR · 11° C",
      scene: "CAVERN II — 02",
      objective: "Gather shards & ring the tuned bells",
      total: 4,
      exitX: 888,
      start: { x: 50, y: 430 },
      platforms: [
        { x: 0, y: 490, w: 260, h: 50, type: "ground" },
        { x: 310, y: 490, w: 145, h: 50, type: "ground" },
        { x: 495, y: 490, w: 155, h: 50, type: "ground" },
        { x: 686, y: 490, w: 274, h: 50, type: "ground" },
        { x: 120, y: 410, w: 138, h: 18, type: "ledge" },
        { x: 310, y: 340, w: 135, h: 18, type: "ledge" },
        { x: 495, y: 405, w: 150, h: 18, type: "ledge" },
        { x: 694, y: 333, w: 145, h: 18, type: "ledge" },
        { x: 258, y: 390, w: 52, h: 18, type: "bridge" },
        { x: 445, y: 382, w: 50, h: 18, type: "bridge" },
        { x: 645, y: 378, w: 49, h: 18, type: "bridge" },
        { x: 278, y: 408, w: 16, h: 82, type: "wall" },
        { x: 462, y: 400, w: 16, h: 90, type: "wall" },
        { x: 660, y: 396, w: 16, h: 94, type: "wall" }
      ],
      spikes: [{ x: 269, y: 516, w: 30, h: 14 }, { x: 457, y: 516, w: 30, h: 14 }, { x: 658, y: 516, w: 28, h: 14 }],
      shards: [      { x: 184, y: 376 }, { x: 369, y: 306 }, { x: 550, y: 371 }, { x: 758, y: 299 }],
      glyphs: [
        { x: 385, y: 306, name: "sun", label: "Sun bell", frequency: 523.25 },
        { x: 609, y: 371, name: "moon", label: "Moon bell", frequency: 392 }
      ],
      sequence: ["sun", "moon"],
      gateX: 843,
      exitY: 277,
      background: "fossil"
    }
  ];

  let levelIndex = 0;
  let level = levels[levelIndex];
  let player = { x: 54, y: 430, w: 25, h: 38, vx: 0, vy: 0, grounded: false, coyoteTimer: 0, jumpBufferTimer: 0, facing: 1 };
  let gameState = "title";
  let collected = 0;
  let activated = [];
  let lastTime = 0;
  let toastTimer = 0;
  let audioContext = null;
  let ambienceGain = null;
  let ambienceDripTimer = 4;
  let footstepTimer = 0;
  let soundEnabled = true;
  let animationTime = 0;
  let mouseTargetX = null;
  let mouseTargetY = null;
  let mouseInteractionTarget = null;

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
      return activated.length === level.sequence.length ? "The bell path is open" : `${activated.length} / ${level.sequence.length} tuned bells rung`;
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

  function getAudioContext() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = audioContext || new AudioCtor();
    if (audioContext.state === "suspended") audioContext.resume();
    return audioContext;
  }

  function playTone(frequency, duration, type = "sine", volume = .055) {
    if (!soundEnabled) return;
    try {
      const context = getAudioContext();
      if (!context) return;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, context.currentTime);
      gain.gain.setValueAtTime(volume, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + duration);
    } catch (error) {
      console.warn("Game sound could not be played.", error);
    }
  }

  function playBell(frequency) {
    playTone(frequency, 1.15, "sine", .052);
    playTone(frequency * 2.72, .82, "sine", .018);
    playTone(frequency * 4.08, .58, "sine", .009);
    playTone(frequency * .5, .42, "triangle", .012);
  }

  function startAmbience() {
    if (!soundEnabled) return;
    try {
      const context = getAudioContext();
      if (!context) return;
      if (!ambienceGain) {
        ambienceGain = context.createGain();
        ambienceGain.gain.value = 0;
        ambienceGain.connect(context.destination);

        for (const [frequency, volume] of [[54, .02], [81, .009]]) {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          oscillator.type = "sine";
          oscillator.frequency.value = frequency;
          gain.gain.value = volume;
          oscillator.connect(gain);
          gain.connect(ambienceGain);
          oscillator.start();
        }

        const noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
        const noiseData = noiseBuffer.getChannelData(0);
        for (let i = 0; i < noiseData.length; i++) noiseData[i] = (Math.random() * 2 - 1) * .12;
        const noise = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const noiseGain = context.createGain();
        noise.buffer = noiseBuffer;
        noise.loop = true;
        filter.type = "lowpass";
        filter.frequency.value = 260;
        noiseGain.gain.value = .035;
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ambienceGain);
        noise.start();
      }
      ambienceGain.gain.setTargetAtTime(.42, context.currentTime, .8);
    } catch (error) {
      console.warn("Cavern ambience could not be started.", error);
    }
  }

  function startGame() {
    gameState = "playing";
    startAmbience();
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
    clearMouseTarget();
  }

  function clearMouseTarget() {
    mouseTargetX = null;
    mouseTargetY = null;
    mouseInteractionTarget = null;
  }

  function beginLevel(index) {
    levelIndex = index;
    level = levels[levelIndex];
    clearMouseTarget();
    level.shards.forEach(shard => { shard.taken = false; });
    collected = 0;
    activated = [];
    player = { x: level.start.x, y: level.start.y, w: 25, h: 38, vx: 0, vy: 0, grounded: false, coyoteTimer: 0, jumpBufferTimer: 0, facing: 1 };
    updatePanel();
  }

  function activateNearGlyph() {
    const glyph = level.glyphs.find(item =>
      Math.abs((player.x + player.w / 2) - item.x) < 52 &&
      Math.abs((player.y + player.h / 2) - item.y) < 64);
    if (!glyph) {
      const wrongGlyph = level.glyphs.find(item => Math.abs((player.x + player.w / 2) - item.x) < 52);
      if (wrongGlyph && level.sequence) showToast("THAT RUNE IS STILL SLEEPING");
      else showToast("NOTHING HERE ANSWERS");
      return;
    }
    playBell(glyph.frequency);
    if (activated.includes(glyph.name)) {
      showToast(`${glyph.label.toUpperCase()} ECHOES`);
      return;
    }
    if (collected < level.total) {
      showToast(`THE BELL NEEDS ${level.total - collected} MORE AMBER FRAGMENT${level.total - collected === 1 ? "" : "S"}`);
      return;
    }
    if (level.sequence && glyph.name !== level.sequence[activated.length]) {
      activated = [];
      showToast("THE BELLS CLASH — FOLLOW THE MURAL");
      playTone(150, .24, "triangle");
      updatePanel();
      return;
    }
    activated.push(glyph.name);
    showToast(`${glyph.label.toUpperCase()} RINGS`);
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
        showScreen("won", "The song<br><em>remembers you</em>", "Sun and Moon answer in harmony. Light races through Veyra's fossil walls, revealing roads folded away for centuries. The lost kingdom's bell rings again—and its hidden path turns toward home.", "PLAY AGAIN", "EXPEDITION COMPLETE");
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
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    clearMouseTarget();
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
    const running = keys.has("ShiftLeft") || keys.has("ShiftRight") || keys.has("run");
    const targetSpeed = running ? 320 : 220;
    const acceleration = player.grounded ? 1500 : 800;
    const deceleration = player.grounded ? 1800 : 360;
    let direction = Number(right) - Number(left);
    if (direction !== 0) {
      clearMouseTarget();
    } else if (mouseTargetX !== null) {
      const targetDistance = mouseTargetX - (player.x + player.w / 2);
      const brakingDistance = player.vx * targetDistance > 0 ? player.vx * player.vx / (2 * deceleration) + 4 : 0;
      if (Math.abs(targetDistance) > Math.max(8, brakingDistance)) {
        direction = Math.sign(targetDistance);
      } else if (Math.abs(targetDistance) <= 8 && Math.abs(player.vx) < 20) {
        clearMouseTarget();
      }
    }
    const targetVelocity = direction * targetSpeed;
    player.vx = direction
      ? approach(player.vx, targetVelocity, acceleration * dt)
      : approach(player.vx, 0, deceleration * dt);
    if (direction !== 0) player.facing = direction;
    if (mouseTargetX !== null && mouseTargetY !== null && player.grounded &&
      mouseTargetY < player.y + player.h - 12 && Math.abs(mouseTargetX - (player.x + player.w / 2)) > 20) {
      player.jumpBufferTimer = JUMP_BUFFER_DURATION;
    }
    player.x += player.vx * dt;
    player.x = Math.max(0, Math.min(W - player.w, player.x));
    resolvePlatforms("x");

    const wasGrounded = player.grounded;
    player.coyoteTimer = wasGrounded ? COYOTE_DURATION : Math.max(0, player.coyoteTimer - dt);
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
    const previousY = player.y;
    player.vy = Math.min(player.vy + GRAVITY * dt, MAX_FALL_SPEED);
    player.y += player.vy * dt;
    player.grounded = false;
    const landingSpeed = player.vy;
    resolvePlatforms("y", previousY);
    if (!wasGrounded && player.grounded) {
      if (landingSpeed > 180) playTone(76, .11, "triangle", .015);
      footstepTimer = .06;
    }
    if (player.grounded) player.coyoteTimer = COYOTE_DURATION;
    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = -JUMP_SPEED;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      playTone(270, .08, "triangle");
    }
    if (player.grounded && Math.abs(player.vx) > 65) {
      footstepTimer -= dt;
      if (footstepTimer <= 0) {
        playTone(running ? 112 : 86, .075, "triangle", .014);
        footstepTimer = running ? .23 : .34;
      }
    } else if (player.grounded) {
      footstepTimer = 0;
    }
    if (soundEnabled) {
      ambienceDripTimer -= dt;
      if (ambienceDripTimer <= 0) {
        playTone(190 + Math.random() * 130, .48, "sine", .006);
        ambienceDripTimer = 5 + Math.random() * 5;
      }
    }
    if (mouseInteractionTarget && mouseTargetIsReachable()) {
      clearMouseTarget();
      handleInteract();
    }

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

  function resolvePlatforms(axis, previousY = player.y) {
    for (const platform of level.platforms) {
      if (axis === "x") {
        if (!overlaps(player, platform)) continue;
        if (player.vx > 0) player.x = platform.x - player.w;
        else if (player.vx < 0) player.x = platform.x + platform.w;
        continue;
      }

      const horizontalOverlap = player.x < platform.x + platform.w && player.x + player.w > platform.x;
      const previousBottom = previousY + player.h;
      const currentBottom = player.y + player.h;
      if (!horizontalOverlap) continue;
      if (player.vy > 0 && previousBottom <= platform.y && currentBottom >= platform.y) {
        player.y = platform.y - player.h;
        player.vy = 0;
        player.grounded = true;
      } else if (player.vy < 0 && previousY >= platform.y + platform.h && player.y <= platform.y + platform.h) {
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

  function approach(value, target, amount) {
    if (value < target) return Math.min(value + amount, target);
    return Math.max(value - amount, target);
  }

  function mouseTargetIsReachable() {
    const distanceX = Math.abs(player.x + player.w / 2 - mouseInteractionTarget.x);
    if (mouseInteractionTarget.type === "gate") return distanceX < 58;
    return distanceX < 52 && Math.abs(player.y + player.h / 2 - mouseInteractionTarget.y) < 64;
  }

  function handleCanvasPointer(event) {
    if (gameState !== "playing") return;
    if (event.button === 2) {
      event.preventDefault();
      jump();
      return;
    }
    if (event.button !== 0) return;

    event.preventDefault();
    const bounds = canvas.getBoundingClientRect();
    const point = {
      x: (event.clientX - bounds.left) * W / bounds.width,
      y: (event.clientY - bounds.top) * H / bounds.height
    };
    const glyph = level.glyphs.find(item => Math.abs(point.x - item.x) < 24 && Math.abs(point.y - item.y) < 26);
    const gate = !glyph && Math.abs(point.x - level.exitX) < 24 && point.y >= level.exitY - 24;
    mouseInteractionTarget = glyph
      ? { x: glyph.x, y: glyph.y, type: "glyph" }
      : gate ? { x: level.exitX, y: point.y, type: "gate" } : null;
    mouseTargetX = mouseInteractionTarget ? mouseInteractionTarget.x : point.x;
    mouseTargetY = point.y;

    if (mouseInteractionTarget && mouseTargetIsReachable()) {
      clearMouseTarget();
      handleInteract();
    }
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
      if (p.type === "wall") {
        ctx.fillStyle = "#343b32";
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = "#77745a";
        ctx.fillRect(p.x, p.y, 3, p.h);
        ctx.fillStyle = "#252c27";
        for (let y = p.y + 13; y < p.y + p.h; y += 20) ctx.fillRect(p.x + 4, y, p.w - 5, 2);
        ctx.fillStyle = "rgba(224,166,83,.55)";
        ctx.fillRect(p.x + 7, p.y + 22, 2, Math.min(20, p.h - 22));
        continue;
      }

      const isGround = p.type === "ground";
      const isBridge = p.type === "bridge";
      ctx.fillStyle = isGround ? "#333a31" : isBridge ? "#3d4538" : "#42473a";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = isGround ? "#7d795b" : isBridge ? "#c39a5a" : "#99916b";
      ctx.fillRect(p.x, p.y, p.w, 3);
      ctx.fillStyle = "rgba(8,13,12,.3)";
      for (let i = p.x + 14; i < p.x + p.w; i += 28) {
        ctx.fillRect(i, p.y + 8, 1, Math.max(3, p.h - 10));
        if (p.h > 25) ctx.fillRect(i + 8, p.y + 30, 7, 2);
      }
      if (isBridge) {
        ctx.fillStyle = "#766b4d";
        ctx.fillRect(p.x, p.y + p.h - 3, p.w, 3);
        for (let x = p.x + 12; x < p.x + p.w; x += 16) {
          ctx.fillStyle = "#292f29";
          ctx.fillRect(x, p.y + 4, 2, p.h - 7);
          ctx.fillStyle = "#d4ad67";
          ctx.fillRect(x - 3, p.y + 6, 2, 2);
        }
      }
      if (isGround) {
        ctx.fillStyle = "#252d27";
        ctx.fillRect(p.x, p.y + 10, p.w, p.h - 10);
        for (let i = 0; i < 22; i++) {
          const x = p.x + (i * 61 + 19) % p.w;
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
      ctx.translate(glyph.x, glyph.y);
      ctx.shadowColor = active ? "#f5bd68" : "#a8ac83";
      ctx.shadowBlur = active ? 22 : 8;
      ctx.strokeStyle = active ? "#e7b45f" : "#a2a488";
      ctx.fillStyle = active ? "#e7b45f" : "#797a60";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, -12);
      ctx.lineTo(5, -12);
      ctx.lineTo(5, -9);
      ctx.quadraticCurveTo(9, -6, 9, 0);
      ctx.lineTo(12, 4);
      ctx.lineTo(-12, 4);
      ctx.lineTo(-9, 0);
      ctx.quadraticCurveTo(-9, -6, -5, -9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -12, 4, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = "#342f26";
      ctx.fillRect(-3, 5, 6, 2);
      ctx.fillStyle = active ? "#f3ca78" : "#b3b093";
      ctx.font = "8px monospace";
      ctx.textAlign = "center";
      ctx.fillText(glyph.name === "sun" ? "S" : glyph.name === "moon" ? "M" : "♪", 0, -18);
      if (active) {
        ctx.globalAlpha = .45 + (Math.sin(animationTime * 8) + 1) * .2;
        ctx.beginPath(); ctx.arc(0, -2, 17, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -2, 17, Math.PI * .12, Math.PI * .88); ctx.stroke();
      }
      ctx.restore();
      if (near && !active) {
        ctx.fillStyle = "#e6d9bb";
        ctx.font = "10px monospace";
        ctx.textAlign = "center";
        ctx.fillText("E / CLICK · " + glyph.label.toUpperCase(), glyph.x, glyph.y - 29);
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
    const moving = Math.abs(player.vx) > 0;
    const running = moving && (keys.has("ShiftLeft") || keys.has("ShiftRight") || keys.has("run"));
    const airborne = !player.grounded;
    const pace = running ? 17 : 10;
    const stride = moving && !airborne ? Math.sin(animationTime * pace) : 0;
    const bounce = airborne ? 0 : moving ? Math.abs(Math.sin(animationTime * pace)) * (running ? 2.2 : 1) : Math.sin(animationTime * 2.4) * .8;
    const tilt = running ? -.07 : airborne ? -.025 : 0;

    ctx.save();
    ctx.translate(player.x + player.w / 2, player.y + player.h - bounce);
    ctx.scale(player.facing, 1);
    ctx.rotate(tilt);

    const shadowWidth = airborne ? 9 : running ? 13 : 15;
    ellipse(0, airborne ? 4 : 2, shadowWidth, 3, "#080d0c", airborne ? .22 : .42);

    if (running && player.grounded) {
      for (let i = 0; i < 3; i++) {
        ellipse(-13 - i * 5, -1 + ((animationTime * 18 + i * 3) % 4), 1.5, 1, "#d3b77b", .36 - i * .08);
      }
    }

    const legSwing = airborne ? .55 : stride * (running ? .62 : .42);
    for (let leg = 0; leg < 2; leg++) {
      const direction = leg === 0 ? 1 : -1;
      ctx.save();
      ctx.translate(leg === 0 ? -5 : 4, -15);
      ctx.rotate(legSwing * direction + (airborne ? -.35 : 0));
      ctx.fillStyle = "#344038";
      ctx.fillRect(-3, 0, 6, 10);
      ctx.fillStyle = "#687151";
      ctx.fillRect(-3, 5, 6, 3);
      ctx.fillStyle = "#302e27";
      ctx.fillRect(-4, 8, 9, 5);
      ctx.fillStyle = "#d5a95e";
      ctx.fillRect(-3, 11, 7, 1);
      ctx.restore();
    }

    const scarfWave = Math.sin(animationTime * (running ? 19 : 3.2)) * (running ? 3 : 1.4);
    ctx.fillStyle = "#a74f31";
    ctx.beginPath();
    ctx.moveTo(-6, -38);
    ctx.lineTo(-14, -39);
    ctx.lineTo(-22 - Math.abs(stride) * 3, -36 + scarfWave);
    ctx.lineTo(-17, -33 + scarfWave);
    ctx.lineTo(-9, -34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e49a4d";
    ctx.beginPath();
    ctx.moveTo(-8, -37);
    ctx.lineTo(-16, -37);
    ctx.lineTo(-20 - Math.abs(stride) * 2, -35 + scarfWave);
    ctx.lineTo(-10, -35);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#252e29";
    ctx.fillRect(-13, -32, 9, 15);
    ctx.fillStyle = "#657052";
    ctx.fillRect(-12, -30, 7, 10);
    ctx.fillStyle = "#c09252";
    ctx.fillRect(-12, -18, 8, 2);
    ctx.fillStyle = "#897247";
    ctx.fillRect(-11, -34, 3, 3);

    ctx.fillStyle = "#415044";
    ctx.beginPath();
    ctx.moveTo(-9, -34); ctx.lineTo(7, -34); ctx.lineTo(11, -22);
    ctx.lineTo(8, -12); ctx.lineTo(-8, -12); ctx.lineTo(-12, -22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#58674c";
    ctx.beginPath();
    ctx.moveTo(-7, -33); ctx.lineTo(1, -33); ctx.lineTo(4, -16);
    ctx.lineTo(-7, -16); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#877247";
    ctx.fillRect(-8, -18, 16, 3);
    ctx.fillStyle = "#e0b56d";
    ctx.fillRect(-1, -18, 4, 3);

    ctx.fillStyle = "#c9ab7a";
    ctx.fillRect(-13, -31, 4, 10);
    ctx.fillStyle = "#947a56";
    ctx.fillRect(-13, -25, 4, 2);
    ctx.fillStyle = "#d6bb87";
    ctx.fillRect(8, -30, 4, 8);

    const lanternGlow = ctx.createRadialGradient(14, -24, 1, 14, -24, 17);
    lanternGlow.addColorStop(0, "rgba(255,215,120,.55)");
    lanternGlow.addColorStop(1, "rgba(255,174,70,0)");
    ctx.fillStyle = lanternGlow;
    ctx.fillRect(-3, -41, 36, 34);
    ctx.fillStyle = "#4a4433";
    ctx.fillRect(12, -29, 6, 10);
    ctx.fillStyle = "#d19d50";
    ctx.fillRect(11, -30, 8, 2);
    ctx.fillRect(11, -19, 8, 2);
    ctx.fillStyle = "#f4c968";
    ctx.fillRect(13, -27, 4, 7);
    ctx.fillStyle = "rgba(255,244,194,.8)";
    ctx.fillRect(14, -26, 2, 4);

    const armAngle = airborne ? -.7 : stride * (running ? .5 : .25);
    ctx.save();
    ctx.translate(-9, -29);
    ctx.rotate(-armAngle);
    ctx.fillStyle = "#415044";
    ctx.fillRect(-2, 0, 5, 11);
    ctx.fillStyle = "#d2b37e";
    ctx.fillRect(-2, 9, 5, 4);
    ctx.restore();
    ctx.save();
    ctx.translate(8, -29);
    ctx.rotate(airborne ? -.5 : .08);
    ctx.fillStyle = "#415044";
    ctx.fillRect(0, 0, 5, 10);
    ctx.fillStyle = "#d2b37e";
    ctx.fillRect(0, 8, 5, 4);
    ctx.restore();

    ctx.fillStyle = "#d9b982";
    ctx.beginPath();
    ctx.ellipse(0, -40, 7, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#704c36";
    ctx.fillRect(-7, -44, 3, 8);
    ctx.fillRect(4, -45, 3, 8);
    ctx.fillStyle = "#eee0b9";
    ctx.fillRect(-8, -47, 16, 4);
    ctx.fillStyle = "#3e493b";
    ctx.beginPath();
    ctx.moveTo(-7, -47); ctx.lineTo(-5, -53); ctx.lineTo(2, -54);
    ctx.lineTo(7, -51); ctx.lineTo(8, -47); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#777b57";
    ctx.fillRect(-3, -52, 4, 3);
    ctx.fillStyle = "#f3c76b";
    ctx.fillRect(-1, -52, 2, 2);
    ctx.fillStyle = "#634a34";
    ctx.fillRect(3, -41, 2, 2);
    ctx.fillStyle = "#f0d195";
    ctx.fillRect(4, -42, 1, 1);

    const blink = animationTime % 4.8 > 4.68;
    ctx.fillStyle = "#4c392b";
    if (blink) ctx.fillRect(2, -40, 3, 1);
    else ctx.fillRect(3, -41, 2, 2);
    ctx.fillStyle = "#f4cc72";
    ctx.fillRect(7, -32, 2, 2);

    if (!player.grounded) {
      ctx.fillStyle = "rgba(236,190,103,.65)";
      ctx.fillRect(-10, -8, 2, 2);
      ctx.fillRect(9, -4, 2, 2);
    }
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
    if (gameState === "playing") player.jumpBufferTimer = JUMP_BUFFER_DURATION;
  }

  screenButton.addEventListener("click", () => {
    if (gameState === "won") beginLevel(0);
    startGame();
  });

  canvas.addEventListener("pointerdown", handleCanvasPointer);
  canvas.addEventListener("contextmenu", event => event.preventDefault());

  document.getElementById("sound-button").addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    document.getElementById("sound-label").textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
    document.getElementById("sound-button").setAttribute("aria-label", soundEnabled ? "Turn sound effects off" : "Turn sound effects on");
    if (soundEnabled) {
      startAmbience();
      playTone(440, .12);
    } else if (ambienceGain && audioContext) {
      ambienceGain.gain.setTargetAtTime(0, audioContext.currentTime, .15);
    }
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
    const action = button.dataset.hold;
    button.addEventListener("pointerdown", event => { event.preventDefault(); keys.add(action); button.setPointerCapture(event.pointerId); });
    const release = () => keys.delete(action);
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
