// shots.js — deterministic scenes for screenshots (?shot=title|play|kitchen|caught|escaped).
// One job: stage a good-looking, frozen moment of the game for the camera.
// The live game never calls this; it exists so the 3–4 submission screenshots
// are real renders of the game's own code, framed at their best.
var TR = window.TR || (window.TR = {});

TR.applyShot = function (name, gameObj) {
  var G = gameObj || TR.Game;
  if (!G) return false;
  var C = TR.CFG, W = TR.World.state;
  G.resetRun();
  G.best = 1840;

  if (name === 'title') {
    G.mode = 'title';
    return true;
  }

  if (name === 'play' || name === 'kitchen') {
    var kitchen = name === 'kitchen';
    G.mode = 'shot'; // frozen play scene: renders HUD + world, no updates
    G.score = kitchen ? 2430 : 1250;
    G.lives = kitchen ? 2 : 3;
    G.combo = 8; G.mult = 3; G.comboTimer = 3;
    G.distanceM = kitchen ? 1050 : 212;
    G.stageIndex = kitchen ? 2 : 0;
    W.distancePx = G.distanceM * 50;
    G.speed = kitchen ? 430 : 330;
    // Farmer in full chase, right behind the turkey.
    G.farmer.state = 'chase'; G.farmer.spotted = 1; G.farmer.x = G.turkey.x - 150;
    // Turkey mid-jump over a fence.
    G.turkey.y = C.GROUND_Y - 95; G.turkey.vy = -220; G.turkey.onGround = false; G.turkey.jumps = 1;
    G.turkey.runPhase = 0.3; G.turkey.wingFlap = 0.7;
    if (!kitchen) {
      W.obstacles = [
        { kind: 'fence', x: 330, phase: 0, spin: 0 },
        { kind: 'haybale', x: 560, phase: 0, spin: 0 },
        { kind: 'pumpkin', x: 790, phase: 0, spin: 0 },
      ];
      W.pickups = [
        { kind: 'corn', x: 300, y: C.GROUND_Y - 140, taken: false, bob: 0 },
        { kind: 'corn', x: 340, y: C.GROUND_Y - 168, taken: false, bob: 1 },
        { kind: 'corn', x: 380, y: C.GROUND_Y - 140, taken: false, bob: 2 },
        { kind: 'feather', x: 620, y: C.GROUND_Y - 200, taken: false, bob: 0 },
      ];
      W.hides = [{ kind: 'haystack', x: 890, w: 96, used: false }];
    } else {
      W.obstacles = [
        { kind: 'oven', x: 420, phase: 0, spin: 0 },
        { kind: 'knife', x: 640, phase: 0.9, spin: 0 },
        { kind: 'pot', x: 830, phase: 0, spin: 0 },
      ];
      W.pickups = [
        { kind: 'corn', x: 380, y: C.GROUND_Y - 140, taken: false, bob: 0 },
        { kind: 'feather', x: 560, y: C.GROUND_Y - 210, taken: false, bob: 1 },
        { kind: 'chili', x: 760, y: C.GROUND_Y - 90, taken: false, bob: 2 },
      ];
      W.hides = [{ kind: 'cupboard', x: 920, w: 84, used: false }];
    }
    return true;
  }

  if (name === 'caught' || name === 'escaped') {
    var esc = name === 'escaped';
    G.mode = esc ? 'escaped' : 'caught';
    G.distanceM = esc ? 1400 : 640;
    G.stageIndex = esc ? 2 : 1;
    G.finalStats = {
      distanceM: G.distanceM,
      pickups: esc ? 41 : 23,
      pickupPts: esc ? 620 : 310,
      stageBonus: esc ? 500 : 250,
      escapeBonus: esc ? 1000 : 0,
      total: esc ? 3120 : 1540,
      timeSec: esc ? 96 : 58,
    };
    G.score = G.finalStats.total;
    return true;
  }
  return false;
};
