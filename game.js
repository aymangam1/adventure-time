(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const brand = document.getElementById("brand");
  const hud = document.getElementById("hud");
  const howto = document.getElementById("howto");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayText = document.getElementById("overlayText");
  const scoreEl = document.getElementById("score");
  const levelEl = document.getElementById("level");
  const livesEl = document.getElementById("lives");

  const W = canvas.width;
  const H = canvas.height;

  const keys = new Set();
  let running = false;
  let last = 0;
  let rafId = 0;
  let state;

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  const PLAYER_SPAWN = { x: W / 2, y: H * 0.7, r: 16 };

  function clearOfPlayer(x, y, minDist) {
    return Math.hypot(x - PLAYER_SPAWN.x, y - PLAYER_SPAWN.y) >= minDist;
  }

  function randPos(minDist) {
    for (let tries = 0; tries < 40; tries++) {
      const x = rand(50, W - 50);
      const y = rand(70, H - 50);
      if (clearOfPlayer(x, y, minDist)) return { x, y };
    }
    return { x: rand(50, W - 50), y: 80 };
  }

  function makeLevel(n) {
    const gemsNeeded = 6 + n * 2;
    const gems = [];
    for (let i = 0; i < gemsNeeded; i++) {
      const pos = randPos(70);
      gems.push({
        x: pos.x,
        y: pos.y,
        r: 12,
        kind: Math.random() < 0.35 ? "jewel" : "candy",
        bob: Math.random() * Math.PI * 2,
      });
    }

    const enemies = [];
    const enemyCount = 2 + Math.floor(n * 1.2);
    for (let i = 0; i < enemyCount; i++) {
      const pos = randPos(140);
      const speed = 0.7 + n * 0.12;
      enemies.push({
        x: pos.x,
        y: pos.y,
        r: 18,
        vx: rand(-40, 40) * speed,
        vy: rand(-40, 40) * speed,
        type: Math.random() < 0.45 ? "ice" : "slime",
      });
    }

    const jakePos = randPos(120);
    return {
      gems,
      enemies,
      iceBalls: [],
      jake: {
        x: jakePos.x,
        y: jakePos.y,
        r: 22,
        t: 0,
        active: true,
      },
      iceKing: {
        x: W / 2,
        y: 40,
        r: 28,
        t: 0,
        shootCd: 2.2 - Math.min(1, n * 0.1),
      },
      trees: Array.from({ length: 7 }, () => ({
        x: rand(40, W - 40),
        y: rand(60, H - 40),
        s: rand(0.7, 1.2),
      })),
    };
  }

  function resetGame() {
    state = {
      score: 0,
      lives: 3,
      level: 1,
      invuln: 2.5,
      shield: 0,
      shake: 0,
      message: "",
      messageT: 0,
      player: { x: PLAYER_SPAWN.x, y: PLAYER_SPAWN.y, r: PLAYER_SPAWN.r, speed: 210 },
      world: makeLevel(1),
      collected: 0,
      target: 0,
    };
    state.target = state.world.gems.length;
    updateHud();
  }

  function updateHud() {
    scoreEl.textContent = String(state.score);
    levelEl.textContent = String(state.level);
    livesEl.textContent = "❤️".repeat(Math.max(0, state.lives)) || "💀";
  }

  function showMessage(text, t = 1.4) {
    state.message = text;
    state.messageT = t;
  }

  function hitPlayer() {
    if (state.invuln > 0 || state.shield > 0) return;
    state.lives -= 1;
    state.invuln = 1.4;
    state.shake = 10;
    updateHud();
    if (state.lives <= 0) {
      endGame(false);
    } else {
      showMessage("آآآخ! انتبه يا فين!");
    }
  }

  function nextLevel() {
    state.level += 1;
    state.player.x = PLAYER_SPAWN.x;
    state.player.y = PLAYER_SPAWN.y;
    state.world = makeLevel(state.level);
    state.collected = 0;
    state.target = state.world.gems.length;
    state.invuln = 2;
    state.shield = 0;
    updateHud();
    showMessage(`المستوى ${state.level}! يلا نكمل!`);
  }

  function endGame(won) {
    running = false;
    overlay.hidden = false;
    if (won) {
      overlayTitle.textContent = "مملكة الحلوى بأمان!";
      overlayText.textContent = `جمعت ${state.score} كنزًا عبر ${state.level} مستويات. فين وجيك فخورون فيك!`;
    } else {
      overlayTitle.textContent = "انتهت المغامرة";
      overlayText.textContent = `وصلت للمستوى ${state.level} وجمعت ${state.score} كنزًا. جرّب مرة ثانية!`;
    }
  }

  function beginPlay() {
    brand.classList.remove("away");
    brand.hidden = true;
    howto.hidden = true;
    overlay.hidden = true;
    canvas.hidden = false;
    hud.hidden = false;
    resetGame();
    running = true;
    last = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
    showMessage("اجمع كل الكنوز!");
  }

  function startGame() {
    brand.classList.add("away");
    setTimeout(beginPlay, 350);
  }

  document.getElementById("startBtn").addEventListener("click", startGame);
  document.getElementById("howtoBtn").addEventListener("click", () => {
    howto.hidden = false;
  });
  document.getElementById("closeHowto").addEventListener("click", () => {
    howto.hidden = true;
  });
  document.getElementById("restartBtn").addEventListener("click", () => {
    beginPlay();
  });

  window.addEventListener("keydown", (e) => {
    keys.add(e.key.toLowerCase());
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) {
      e.preventDefault();
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

  // Touch / click move toward point
  let touchTarget = null;
  function setTargetFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    touchTarget = {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    setTargetFromEvent(e);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (touchTarget) setTargetFromEvent(e);
  });
  canvas.addEventListener("pointerup", () => {
    touchTarget = null;
  });
  canvas.addEventListener("pointercancel", () => {
    touchTarget = null;
  });

  function update(dt) {
    const p = state.player;
    let mx = 0;
    let my = 0;
    if (keys.has("arrowleft") || keys.has("a")) mx -= 1;
    if (keys.has("arrowright") || keys.has("d")) mx += 1;
    if (keys.has("arrowup") || keys.has("w")) my -= 1;
    if (keys.has("arrowdown") || keys.has("s")) my += 1;

    if (touchTarget) {
      const dx = touchTarget.x - p.x;
      const dy = touchTarget.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 8) {
        mx = dx / d;
        my = dy / d;
      }
    }

    if (mx || my) {
      const len = Math.hypot(mx, my) || 1;
      p.x += (mx / len) * p.speed * dt;
      p.y += (my / len) * p.speed * dt;
    }
    p.x = clamp(p.x, p.r, W - p.r);
    p.y = clamp(p.y, p.r + 30, H - p.r);

    if (state.invuln > 0) state.invuln -= dt;
    if (state.shield > 0) state.shield -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 40 * dt);
    if (state.messageT > 0) state.messageT -= dt;

    const w = state.world;

    // Gems
    for (let i = w.gems.length - 1; i >= 0; i--) {
      const g = w.gems[i];
      g.bob += dt * 3;
      if (dist(p, g) < p.r + g.r) {
        w.gems.splice(i, 1);
        const pts = g.kind === "jewel" ? 25 : 10;
        state.score += pts;
        state.collected += 1;
        updateHud();
        if (w.gems.length === 0) {
          if (state.level >= 8) {
            endGame(true);
            return;
          }
          nextLevel();
        }
      }
    }

    // Jake power-up
    if (w.jake.active) {
      w.jake.t += dt;
      w.jake.x += Math.sin(w.jake.t * 1.3) * 20 * dt;
      w.jake.y += Math.cos(w.jake.t * 1.1) * 18 * dt;
      if (dist(p, w.jake) < p.r + w.jake.r) {
        w.jake.active = false;
        state.shield = 5;
        showMessage("درع جيك! أنت محمي!");
      }
    }

    // Ice King shoots
    const ik = w.iceKing;
    ik.t += dt;
    ik.x = W / 2 + Math.sin(ik.t * 0.8) * (W * 0.35);
    ik.shootCd -= dt;
    if (ik.shootCd <= 0) {
      ik.shootCd = Math.max(0.7, 1.8 - state.level * 0.12);
      const angle = Math.atan2(p.y - ik.y, p.x - ik.x);
      w.iceBalls.push({
        x: ik.x,
        y: ik.y + 20,
        r: 10,
        vx: Math.cos(angle) * (140 + state.level * 18),
        vy: Math.sin(angle) * (140 + state.level * 18),
      });
    }

    for (let i = w.iceBalls.length - 1; i >= 0; i--) {
      const b = w.iceBalls[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -30 || b.x > W + 30 || b.y < -30 || b.y > H + 30) {
        w.iceBalls.splice(i, 1);
        continue;
      }
      if (dist(p, b) < p.r + b.r) {
        w.iceBalls.splice(i, 1);
        hitPlayer();
      }
    }

    // Enemies
    for (const e of w.enemies) {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.x < e.r || e.x > W - e.r) e.vx *= -1;
      if (e.y < e.r + 40 || e.y > H - e.r) e.vy *= -1;
      e.x = clamp(e.x, e.r, W - e.r);
      e.y = clamp(e.y, e.r + 40, H - e.r);
      if (dist(p, e) < p.r + e.r) hitPlayer();
    }
  }

  function drawGround() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#5ec4ff");
    g.addColorStop(0.35, "#7ed957");
    g.addColorStop(1, "#3fa34d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // hills
    ctx.fillStyle = "#48b35a";
    ctx.beginPath();
    ctx.moveTo(0, H * 0.55);
    for (let x = 0; x <= W; x += 40) {
      ctx.lineTo(x, H * 0.55 + Math.sin(x * 0.02 + state.level) * 18);
    }
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();

    // candy path dots
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    for (let i = 0; i < 40; i++) {
      const x = ((i * 97 + state.level * 13) % W);
      const y = 80 + ((i * 53) % (H - 100));
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTree(t) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.scale(t.s, t.s);
    ctx.fillStyle = "#6b3f1d";
    ctx.fillRect(-5, -8, 10, 22);
    ctx.fillStyle = "#2f8f45";
    ctx.beginPath();
    ctx.ellipse(0, -22, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff6b9d";
    ctx.beginPath();
    ctx.arc(-6, -28, 4, 0, Math.PI * 2);
    ctx.arc(7, -18, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFinn(p) {
    const blink = state.invuln > 0 && Math.floor(state.invuln * 10) % 2 === 0;
    if (blink) return;

    ctx.save();
    ctx.translate(p.x, p.y);

    if (state.shield > 0) {
      ctx.strokeStyle = `rgba(255, 201, 56, ${0.4 + 0.4 * Math.sin(performance.now() / 120)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    // body
    ctx.fillStyle = "#1a9b8a";
    ctx.beginPath();
    ctx.ellipse(0, 6, 12, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // head / hat
    ctx.fillStyle = "#fff7e8";
    ctx.beginPath();
    ctx.ellipse(0, -10, 14, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // ears
    ctx.beginPath();
    ctx.ellipse(-11, -18, 5, 7, -0.3, 0, Math.PI * 2);
    ctx.ellipse(11, -18, 5, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // face
    ctx.fillStyle = "#f5c39a";
    ctx.beginPath();
    ctx.ellipse(0, -6, 8, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // eyes
    ctx.fillStyle = "#1e1630";
    ctx.beginPath();
    ctx.arc(-3, -7, 1.6, 0, Math.PI * 2);
    ctx.arc(3, -7, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // backpack strap vibe
    ctx.strokeStyle = "#0e6b5e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-4, 12);
    ctx.moveTo(8, 0);
    ctx.lineTo(4, 12);
    ctx.stroke();

    ctx.restore();
  }

  function drawJake(j) {
    if (!j.active) return;
    ctx.save();
    ctx.translate(j.x, j.y + Math.sin(j.t * 4) * 3);
    ctx.fillStyle = "#ffc938";
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // stretch arm hint
    ctx.fillStyle = "#f0a800";
    ctx.beginPath();
    ctx.ellipse(18, 4, 10, 5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1e1630";
    ctx.beginPath();
    ctx.arc(-6, -2, 2.2, 0, Math.PI * 2);
    ctx.arc(4, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawIceKing(ik) {
    ctx.save();
    ctx.translate(ik.x, ik.y);
    // beard
    ctx.fillStyle = "#dfefff";
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.quadraticCurveTo(0, 55, 22, 0);
    ctx.quadraticCurveTo(0, 20, -22, 0);
    ctx.fill();
    // crown
    ctx.fillStyle = "#ffc938";
    ctx.beginPath();
    ctx.moveTo(-16, -8);
    ctx.lineTo(-10, -24);
    ctx.lineTo(-4, -10);
    ctx.lineTo(0, -28);
    ctx.lineTo(4, -10);
    ctx.lineTo(10, -24);
    ctx.lineTo(16, -8);
    ctx.closePath();
    ctx.fill();
    // face
    ctx.fillStyle = "#7fd3ff";
    ctx.beginPath();
    ctx.ellipse(0, -2, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1e1630";
    ctx.beginPath();
    ctx.arc(-5, -2, 2, 0, Math.PI * 2);
    ctx.arc(5, -2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGem(g) {
    const y = g.y + Math.sin(g.bob) * 4;
    ctx.save();
    ctx.translate(g.x, y);
    if (g.kind === "jewel") {
      ctx.fillStyle = "#c44dff";
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(4, 0);
      ctx.lineTo(0, 2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = "#ff6b9d";
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff7e8";
      ctx.beginPath();
      ctx.arc(-3, -3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawEnemy(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.type === "ice") {
      ctx.fillStyle = "#a8e6ff";
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(14, 10);
      ctx.lineTo(-14, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#1e1630";
      ctx.fillRect(-5, -2, 3, 3);
      ctx.fillRect(2, -2, 3, 3);
    } else {
      ctx.fillStyle = "#7ed957";
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1e1630";
      ctx.beginPath();
      ctx.arc(-5, 0, 2.5, 0, Math.PI * 2);
      ctx.arc(5, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawIceBall(b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    const grd = ctx.createRadialGradient(0, 0, 1, 0, 0, b.r + 4);
    grd.addColorStop(0, "#ffffff");
    grd.addColorStop(1, "#4ecdc4");
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawUiBanner() {
    if (state.messageT <= 0) return;
    const alpha = Math.min(1, state.messageT * 2);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(15, 28, 51, 0.7)";
    ctx.fillRect(W / 2 - 180, 56, 360, 36);
    ctx.fillStyle = "#ffc938";
    ctx.font = "700 20px 'Baloo Bhaijaan 2', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.message, W / 2, 74);
    ctx.restore();
  }

  function drawProgress() {
    const done = state.collected;
    const total = state.target || 1;
    const pct = done / total;
    ctx.fillStyle = "rgba(15,28,51,0.45)";
    ctx.fillRect(24, H - 28, W - 48, 12);
    ctx.fillStyle = "#ffc938";
    ctx.fillRect(24, H - 28, (W - 48) * pct, 12);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.strokeRect(24, H - 28, W - 48, 12);
  }

  function draw() {
    ctx.save();
    if (state.shake > 0) {
      ctx.translate(
        (Math.random() - 0.5) * state.shake,
        (Math.random() - 0.5) * state.shake
      );
    }

    drawGround();
    for (const t of state.world.trees) drawTree(t);
    for (const g of state.world.gems) drawGem(g);
    drawJake(state.world.jake);
    drawIceKing(state.world.iceKing);
    for (const e of state.world.enemies) drawEnemy(e);
    for (const b of state.world.iceBalls) drawIceBall(b);
    drawFinn(state.player);
    drawUiBanner();
    drawProgress();

    ctx.restore();
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    update(dt);
    if (!running) return;
    draw();
    rafId = requestAnimationFrame(loop);
  }
})();
