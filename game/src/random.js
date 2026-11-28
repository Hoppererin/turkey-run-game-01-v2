// random.js — small deterministic RNG (mulberry32) plus helpers.
// One job: every random choice in the game, so a seed replays a run.
var TR = window.TR || (window.TR = {});

TR.makeRng = function (seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

TR.rng = TR.makeRng((Date.now() % 2147483647) || 1234567);

TR.rand = function (lo, hi) { return lo + TR.rng() * (hi - lo); };
TR.randInt = function (lo, hi) { return Math.floor(TR.rand(lo, hi + 1)); };
TR.pick = function (arr) { return arr[Math.floor(TR.rng() * arr.length)]; };
TR.chance = function (p) { return TR.rng() < p; };
TR.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
TR.lerp = function (a, b, t) { return a + (b - a) * t; };
