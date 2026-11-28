// world.js — the scrolling world: stages, obstacles, pickups, hiding spots.
// One job: everything the turkey runs through, and what happens on contact.
var TR = window.TR || (window.TR = {});

TR.World = (function () {
  var C = TR.CFG;
  var S = {
    obstacles: [], pickups: [], hides: [], particles: [], popups: [],
    nextSpawnAt: 600, leafTimer: 0, distancePx: 0,
  };

  // Obstacle shapes: w/h in px, y is the TOP of the hitbox. Ground obstacles
  // sit on GROUND_Y; hanging ones (lantern, knife) dangle from above.
  var OBSTACLE_DEFS = {
    fence:     { w: 34, h: 62, ground: true },
    haybale:   { w: 56, h: 48, ground: true },
    pumpkin:   { w: 44, h: 40, ground: true, roll: -26 },
    puddle:    { w: 96, h: 12, ground: true, slow: true },
    crate:     { w: 50, h: 70, ground: true },
    pitchfork: { w: 30, h: 78, ground: true },
    lantern:   { w: 36, h: 34, hang: 128 },   // slide under it
    barrel:    { w: 46, h: 46, ground: true, roll: -40 },
    oven:      { w: 76, h: 118, ground: true },
    knife:     { w: 26, h: 64, hang: 0, swing: true }, // swings from the ceiling
    pot:       { w: 62, h: 44, ground: true },
    pin:       { w: 72, h: 22, ground: true, roll: -70 },
  };

  function obstacleBox(o) {
    var d = OBSTACLE_DEFS[o.kind];
    if (d.swing) {
      // Blade hangs from a pivot at the ceiling and swings like a pendulum.
      var ang = Math.sin(o.phase) * 0.55;
      var px = o.x + Math.sin(ang) * 190;
      var py = 96 + Math.cos(ang) * 190;
      return { x: px - 13, y: py - 10, w: 26, h: 64, angle: ang, px: px, py: py };
    }
    if (d.hang) return { x: o.x - d.w / 2, y: C.GROUND_Y - d.hang - d.h / 2, w: d.w, h: d.h };
    return { x: o.x - d.w / 2, y: C.GROUND_Y - d.h, w: d.w, h: d.h };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function spawnObstacle(kind, x) {
    S.obstacles.push({ kind: kind, x: x, phase: TR.rand(0, 6.28), spin: 0 });
  }
  function spawnPickup(kind, x, y) {
    S.pickups.push({ kind: kind, x: x, y: y, taken: false, bob: TR.rand(0, 6.28) });
  }
  function spawnHide(kind, x) {
    S.hides.push({ kind: kind, x: x, w: kind === 'cupboard' ? 84 : 96, used: false });
  }

  function spawnPattern(stage, x) {
    var kinds = stage.obstacles;
    var roll = TR.rng();
    if (roll < 0.30) {
      // Single obstacle, sometimes with a corn arc over it.
      var k = TR.pick(kinds);
      spawnObstacle(k, x);
      if (TR.chance(0.55) && k !== 'puddle' && k !== 'lantern') {
        spawnPickup('corn', x - 40, C.GROUND_Y - 130);
        spawnPickup('corn', x, C.GROUND_Y - 165);
        spawnPickup('corn', x + 40, C.GROUND_Y - 130);
      }
    } else if (roll < 0.48) {
      // Two obstacles in a row: jump, land, jump (spacing leaves room).
      var k1 = TR.pick(kinds), k2 = TR.pick(kinds);
      spawnObstacle(k1, x); spawnObstacle(k2, x + 240);
      if (TR.chance(0.5)) spawnPickup('corn', x + 120, C.GROUND_Y - 150);
    } else if (roll < 0.62) {
      // A line of corn to run through.
      for (var i = 0; i < 4; i++) spawnPickup('corn', x + i * 46, C.GROUND_Y - 70 - Math.sin(i * 1.1) * 26);
    } else if (roll < 0.74) {
      // A hiding spot — the farmer loses you here.
      spawnHide(stage.hideKind, x);
      if (TR.chance(0.6)) spawnPickup('corn', x + 90, C.GROUND_Y - 70);
    } else if (roll < 0.84) {
      // A golden feather, high up: worth a double jump.
      spawnPickup('feather', x, C.GROUND_Y - 210);
      spawnObstacle(TR.pick(kinds), x + 170);
    } else if (roll < 0.92) {
      // A treat: pie (extra life), chili (speed) or shield.
      spawnPickup(TR.pick(['pie', 'chili', 'shield']), x, C.GROUND_Y - 90);
      spawnObstacle(TR.pick(kinds), x + 210);
    } else {
      // A gauntlet: three obstacles, tight but jumpable spacing.
      spawnObstacle(TR.pick(kinds), x);
      spawnObstacle(TR.pick(kinds), x + 220);
      spawnObstacle(TR.pick(kinds), x + 440);
    }
  }

  return {
    state: S,

    reset: function () {
      S.obstacles = []; S.pickups = []; S.hides = []; S.particles = []; S.popups = [];
      S.nextSpawnAt = 700; S.leafTimer = 0; S.distancePx = 0;
    },

    spawnDust: function (x, y) {
      S.particles.push({ x: x, y: y, vx: TR.rand(-30, -8), vy: TR.rand(-46, -12),
        life: 0.5, maxLife: 0.5, color: '#c9a06a', size: TR.rand(2, 4.5), grav: 60 });
    },
    burstFeathers: function (x, y) {
      for (var i = 0; i < 14; i++) {
        S.particles.push({ x: x, y: y - 20, vx: TR.rand(-140, 140), vy: TR.rand(-190, -30),
          life: TR.rand(0.5, 1.0), maxLife: 1.0, color: TR.pick(['#fff8ec', '#d9a066', '#8a5a2e']),
          size: TR.rand(3, 6), grav: 320, flutter: true });
      }
    },
    burstStars: function (x, y, color) {
      for (var i = 0; i < 8; i++) {
        S.particles.push({ x: x, y: y, vx: TR.rand(-90, 90), vy: TR.rand(-120, -20),
          life: 0.45, maxLife: 0.45, color: color || '#ffd94a', size: TR.rand(2, 4), grav: 40 });
      }
    },
    popup: function (x, y, text, color) {
      S.popups.push({ x: x, y: y, text: text, color: color || '#fff', life: 0.9, maxLife: 0.9 });
    },

    update: function (dt, t, G) {
      var stage = TR.STAGES[G.stageIndex];
      var speed = G.speed;
      S.distancePx += speed * dt;
      var distM = Math.floor(S.distancePx / 50);
      G.distanceM = distM;

      // --- stage changes and the escape gate ---
      if (distM >= TR.CFG.ESCAPE_DISTANCE_M) { G.escaped = true; return; }
      if (G.stageIndex < 2 && distM >= TR.STAGES[G.stageIndex].toM) {
        G.stageIndex++;
        G.score += TR.STAGE_CLEAR_BONUS;
        G.stageBonus = (G.stageBonus || 0) + TR.STAGE_CLEAR_BONUS;
        TR.World.popup(G.turkey.x + 60, 150, 'STAGE CLEAR  +' + TR.STAGE_CLEAR_BONUS, '#ffd94a');
        TR.Audio.stageClear();
      }

      // --- spawn director ---
      if (S.distancePx + TR.CFG.W > S.nextSpawnAt) {
        spawnPattern(stage, S.nextSpawnAt + TR.CFG.W + 80);
        S.nextSpawnAt += TR.rand(300, 480) + speed * 0.32;
      }

      // --- ambient leaves in the farmyard and barn ---
      S.leafTimer -= dt;
      if (S.leafTimer <= 0 && G.stageIndex < 2) {
        S.leafTimer = TR.rand(0.25, 0.7);
        S.particles.push({ x: TR.CFG.W + 20, y: TR.rand(40, 220), vx: TR.rand(-90, -50),
          vy: TR.rand(12, 42), life: 4, maxLife: 4, color: TR.pick(['#e8912d', '#d95f2b', '#f6c177']),
          size: TR.rand(3, 6), grav: 0, flutter: true });
      }

      // --- move everything left with the world ---
      var dx = speed * dt;
      var i, o, p, h;
      for (i = 0; i < S.obstacles.length; i++) {
        o = S.obstacles[i];
        o.x -= dx;
        var d = OBSTACLE_DEFS[o.kind];
        if (d.roll) { o.x += d.roll * dt; o.spin += dt * 6; }
        if (d.swing) o.phase += dt * 1.9;
      }
      for (i = 0; i < S.pickups.length; i++) { p = S.pickups[i]; p.x -= dx; p.bob += dt * 5; }
      for (i = 0; i < S.hides.length; i++) S.hides[i].x -= dx;
      for (i = S.obstacles.length - 1; i >= 0; i--) if (S.obstacles[i].x < -160) S.obstacles.splice(i, 1);
      for (i = S.pickups.length - 1; i >= 0; i--) if (S.pickups[i].x < -80) S.pickups.splice(i, 1);
      for (i = S.hides.length - 1; i >= 0; i--) if (S.hides[i].x < -160) S.hides.splice(i, 1);

      // --- particles & popups ---
      for (i = S.particles.length - 1; i >= 0; i--) {
        var pt = S.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) { S.particles.splice(i, 1); continue; }
        pt.vy += (pt.grav || 0) * dt;
        pt.x += pt.vx * dt - dx * 0.4;
        pt.y += pt.vy * dt;
        if (pt.flutter) pt.x += Math.sin(t * 9 + pt.size * 7) * 22 * dt;
        if (pt.y > C.GROUND_Y + 4) { pt.y = C.GROUND_Y + 4; pt.vy = 0; }
      }
      for (i = S.popups.length - 1; i >= 0; i--) {
        var pp = S.popups[i];
        pp.life -= dt; pp.y -= 34 * dt;
        if (pp.life <= 0) S.popups.splice(i, 1);
      }

      // --- combo timer ---
      if (G.combo > 0) {
        G.comboTimer -= dt;
        if (G.comboTimer <= 0) { G.combo = 0; G.mult = 1; }
      }

      var tb = G.turkey.box();
      var input = TR.Input;

      // --- hiding: Down on a haystack / in a cupboard ---
      if (!G.turkey.hidden && G.turkey.onGround && input.downHeld()) {
        for (i = 0; i < S.hides.length; i++) {
          h = S.hides[i];
          if (!h.used && Math.abs(G.turkey.x - h.x) < h.w / 2 + 24) {
            G.turkey.hidden = true;
            G.turkey.hideUntil = t + C.HIDE_TIME;
            G.turkey.hideSpot = h; h.used = true;
            TR.Audio.hide();
            TR.World.popup(G.turkey.x, G.turkey.y - 90, 'HIDDEN!', '#bfe8a8');
            break;
          }
        }
      }

      // --- pickups ---
      for (i = 0; i < S.pickups.length; i++) {
        p = S.pickups[i];
        if (p.taken) continue;
        var py = p.y + Math.sin(p.bob) * 5;
        if (Math.abs(p.x - G.turkey.x) < 42 && Math.abs(py - (G.turkey.y - 26)) < 52 && !G.turkey.hidden) {
          p.taken = true;
          G.pickupsCollected = (G.pickupsCollected || 0) + 1;
          G.combo++; G.comboTimer = C.COMBO_WINDOW;
          G.mult = Math.min(5, 1 + Math.floor(G.combo / 4));
          if (p.kind === 'pie') {
            G.lives = Math.min(3, G.lives + 1);
            TR.World.popup(p.x, py - 24, '+1 LIFE', '#ff8fa3');
            TR.Audio.feather();
          } else if (p.kind === 'chili') {
            G.turkey.speedBoostUntil = t + 3;
            G.score += TR.PICKUP_POINTS.chili * G.mult;
            G.pickupPts = (G.pickupPts || 0) + TR.PICKUP_POINTS.chili * G.mult;
            TR.World.popup(p.x, py - 24, 'SPICY SPEED!', '#ff7a3c');
            TR.Audio.pickup();
          } else if (p.kind === 'shield') {
            G.turkey.shield = true;
            G.score += TR.PICKUP_POINTS.shield * G.mult;
            G.pickupPts = (G.pickupPts || 0) + TR.PICKUP_POINTS.shield * G.mult;
            TR.World.popup(p.x, py - 24, 'SHIELD!', '#8fd0ff');
            TR.Audio.pickup();
          } else {
            var pts = TR.PICKUP_POINTS[p.kind] * G.mult;
            G.score += pts;
            G.pickupPts = (G.pickupPts || 0) + pts;
            TR.World.popup(p.x, py - 24, '+' + pts, '#ffd94a');
            if (p.kind === 'feather') TR.Audio.feather(); else TR.Audio.pickup();
          }
          TR.World.burstStars(p.x, py, p.kind === 'feather' ? '#ffe9a8' : '#ffd94a');
        }
      }
      for (i = S.pickups.length - 1; i >= 0; i--) if (S.pickups[i].taken) S.pickups.splice(i, 1);

      // --- obstacles: slow puddles, then hits ---
      var slowed = false;
      for (i = 0; i < S.obstacles.length; i++) {
        o = S.obstacles[i];
        var d = OBSTACLE_DEFS[o.kind];
        var box = obstacleBox(o);
        if (d.slow) {
          if (overlaps(tb, box)) slowed = true;
          continue;
        }
        if (!G.turkey.hidden && !G.turkey.isInvulnerable(t) && overlaps(tb, box)) {
          if (G.turkey.shield) {
            G.turkey.shield = false;
            G.turkey.invulnUntil = t + C.INVULN_TIME;
            TR.World.popup(G.turkey.x, G.turkey.y - 100, 'SHIELD SAVED YOU!', '#8fd0ff');
            TR.World.burstStars(G.turkey.x, G.turkey.y - 40, '#8fd0ff');
            TR.Audio.hurt();
          } else {
            G.lives--;
            G.turkey.hurt(t);
            G.combo = 0; G.mult = 1;
            G.shakeUntil = t + 0.3;
            G.hitStopUntil = t + 0.09;
            G.farmer.spotted = Math.min(1, G.farmer.spotted + 0.5);
            TR.World.burstFeathers(G.turkey.x, G.turkey.y);
            TR.World.popup(G.turkey.x, G.turkey.y - 100, 'OUCH!', '#ff5340');
          }
          // One hit per obstacle pass: push it behind the turkey.
          o.x = G.turkey.x - 90;
        }
      }
      G.slowed = slowed;
    },
  };
})();
