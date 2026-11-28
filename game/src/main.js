// main.js — the game loop, the state machine and the test hooks.
// One job: own the run (title -> play -> caught/escaped), the score and time.
var TR = window.TR || (window.TR = {});

TR.Game = (function () {
  var C = TR.CFG;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  function loadBest() {
    try { return parseInt(window.localStorage.getItem('turkey-run-best') || '0', 10) || 0; }
    catch (e) { return 0; }
  }
  function saveBest(v) {
    try { window.localStorage.setItem('turkey-run-best', String(v)); } catch (e) { /* private mode */ }
  }

  var G = {
    mode: 'title', // title | play | paused | caught | escaped | shot
    time: 0,
    score: 0, best: loadBest(),
    lives: 3, combo: 0, mult: 1, comboTimer: 0,
    distanceM: 0, stageIndex: 0, speed: C.BASE_SPEED,
    slowed: false, escaped: false,
    shakeUntil: 0, hitStopUntil: 0,
    pickupsCollected: 0, pickupPts: 0, stageBonus: 0,
    finalStats: null, elapsed: 0,
    turkey: TR.makeTurkey(),
    farmer: TR.makeFarmer(),

    resetRun: function () {
      this.score = 0; this.lives = 3; this.combo = 0; this.mult = 1; this.comboTimer = 0;
      this.distanceM = 0; this.stageIndex = 0; this.speed = C.BASE_SPEED;
      this.slowed = false; this.escaped = false;
      this.shakeUntil = 0; this.hitStopUntil = 0;
      this.pickupsCollected = 0; this.pickupPts = 0; this.stageBonus = 0;
      this.finalStats = null; this.elapsed = 0;
      this.turkey.reset(); this.farmer.reset(); TR.World.reset();
      TR.Input.reset();
    },

    startGame: function () {
      this.resetRun();
      this.mode = 'play';
      TR.Audio.unlock();
      TR.Audio.click();
    },
  };

  function endRun(escaped) {
    var stageBonus = G.stageIndex * TR.STAGE_CLEAR_BONUS;
    G.finalStats = {
      distanceM: G.distanceM,
      pickups: G.pickupsCollected,
      pickupPts: G.pickupPts,
      stageBonus: stageBonus,
      escapeBonus: escaped ? TR.ESCAPE_BONUS : 0,
      total: G.score + (escaped ? TR.ESCAPE_BONUS : 0),
      timeSec: Math.round(G.elapsed),
    };
    if (escaped) G.score = G.finalStats.total;
    G.mode = escaped ? 'escaped' : 'caught';
    if (G.score > G.best) { G.best = G.score; saveBest(G.best); }
    if (escaped) TR.Audio.escape(); else TR.Audio.caught();
  }

  function currentSpeed() {
    // Cruise speed: the honest pace. Boosts and puddles modify it, and the
    // farmer's chase is measured against the cruise, so a chili lets you
    // genuinely outrun him.
    var cruise = C.BASE_SPEED + G.elapsed * C.SPEED_PER_SEC + G.stageIndex * 18;
    G.cruiseSpeed = cruise;
    var s = cruise;
    if (G.slowed) s *= 0.8;
    if (G.time < G.turkey.speedBoostUntil) s *= 1.3;
    return Math.min(C.MAX_SPEED, s);
  }

  function update(dt) {
    if (G.mode === 'title') {
      // A living backdrop behind the title: the world scrolls slowly.
      TR.World.state.distancePx += 42 * dt;
      G.turkey.runPhase += dt * 7;
      return;
    }
    if (G.mode !== 'play') return;
    if (G.time < G.hitStopUntil) return; // hit-stop freeze

    TR.Input.tick(G.time);
    G.elapsed += dt;
    G.speed = currentSpeed();
    G.turkey.update(dt, G.time, TR.Input, G.speed);
    G.farmer.update(dt, G.time, G.turkey, G.speed, G.cruiseSpeed, G.turkey.hidden);
    TR.World.update(dt, G.time, G);
    G.score += G.speed * dt / 50; // one point per metre run

    // The farmer catches the turkey — but a turkey high in the air sails
    // over his grab, so jumping is a real dodge (he keeps pace; you land).
    var gap = G.farmer.gap(G.turkey.x);
    var lowEnough = G.turkey.y >= C.GROUND_Y - 55;
    if (gap <= 46 && lowEnough && !G.turkey.isInvulnerable(G.time) && !G.turkey.hidden) {
      G.lives--;
      G.turkey.hurt(G.time);
      G.combo = 0; G.mult = 1;
      G.shakeUntil = G.time + 0.3;
      G.hitStopUntil = G.time + 0.09;
      G.farmer.state = 'patrol'; G.farmer.spotted = 0.3; G.farmer.x = G.turkey.x - 380;
      TR.World.burstFeathers(G.turkey.x, G.turkey.y);
      TR.World.popup(G.turkey.x, G.turkey.y - 110, 'CAUGHT!', '#ff5340');
    }
    if (G.lives <= 0) { endRun(false); return; }
    if (G.escaped) { endRun(true); return; }
  }

  var last = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    var dt = Math.min(1 / 30, Math.max(0, (ts - last) / 1000 || 0.016));
    last = ts;
    G.time += dt;
    update(dt);
    TR.Render.draw(ctx, G, G.time);
  }

  // --- meta keys & mouse ---
  window.addEventListener('keydown', function (e) {
    TR.Audio.unlock();
    if (e.code === 'KeyP' && (G.mode === 'play' || G.mode === 'paused')) {
      G.mode = G.mode === 'play' ? 'paused' : 'play';
      TR.Audio.click();
    } else if (e.code === 'KeyM') {
      var m = TR.Audio.toggleMute();
      TR.World.popup(G.turkey.x, 120, m ? 'SOUND OFF' : 'SOUND ON', '#fff');
    } else if (e.code === 'KeyR' && G.mode !== 'title') {
      G.startGame();
    } else if (e.code === 'KeyF') {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen();
      } catch (err) { /* no fullscreen */ }
    } else if ((e.code === 'Space' || e.code === 'Enter')) {
      if (G.mode === 'title' || G.mode === 'caught' || G.mode === 'escaped') G.startGame();
    }
  });
  canvas.addEventListener('pointerdown', function () {
    TR.Audio.unlock();
    if (G.mode === 'title' || G.mode === 'caught' || G.mode === 'escaped') G.startGame();
    else if (G.mode === 'play') TR.Input.pressJump();
  });

  // --- test hooks (openai-develop-web-game skill) ---
  window.render_game_to_text = function () {
    return JSON.stringify({
      mode: G.mode,
      score: Math.floor(G.score), best: G.best, lives: G.lives,
      distanceM: G.distanceM, stage: TR.STAGES[G.stageIndex].name,
      speed: Math.round(G.speed),
      turkey: { x: Math.round(G.turkey.x), y: Math.round(G.turkey.y), onGround: G.turkey.onGround,
        hidden: G.turkey.hidden, sliding: G.turkey.sliding, shield: G.turkey.shield },
      farmer: { state: G.farmer.state, gap: Math.round(G.farmer.gap(G.turkey.x)),
        spotted: Math.round(G.farmer.spotted * 100) / 100 },
      obstacles: TR.World.state.obstacles.length,
      pickups: TR.World.state.pickups.length,
      combo: G.combo, mult: G.mult,
    });
  };
  window.advanceTime = function (ms) {
    var steps = Math.max(1, Math.round(ms / (1000 / 60)));
    for (var i = 0; i < steps; i++) { G.time += 1 / 60; update(1 / 60); }
    TR.Render.draw(ctx, G, G.time);
  };
  window.__game = G;
  window.__shot = TR.applyShot;

  // --- boot ---
  (function boot() {
    var params = new URLSearchParams(window.location.search);
    G.resetRun();
    if (params.has('shot')) {
      TR.applyShot(params.get('shot'), G);
    } else if (params.has('autostart')) {
      G.startGame();
    } else {
      G.mode = 'title';
    }
    requestAnimationFrame(loop);
  })();

  return G;
})();
