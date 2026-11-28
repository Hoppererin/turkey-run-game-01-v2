// farmer.js — the farmer who chases, searches and corners the turkey.
// One job: the hunter AI. States: patrol -> chase -> search, plus a lunge.
// He never teleports: every move is a walk or a run the player can read.
var TR = window.TR || (window.TR = {});

TR.makeFarmer = function () {
  var C = TR.CFG;
  return {
    x: -120,                 // world x (behind the turkey); drawn when on screen
    state: 'patrol',         // patrol | chase | search | lunge
    spotted: 0,              // 0..1 — fills while the turkey is in plain sight
    lastSeenX: 0,
    searchUntil: 0,
    lungeUntil: 0, lungeFrom: 0, lunged: false,
    runPhase: 0,
    shoutTimer: 0,

    reset: function () {
      this.x = -120; this.state = 'patrol'; this.spotted = 0;
      this.lastSeenX = 0; this.searchUntil = 0; this.lungeUntil = 0; this.lunged = false;
    },

    // px behind the turkey (positive = behind, the danger number).
    gap: function (turkeyX) { return turkeyX - this.x; },

    update: function (dt, t, turkey, speed, cruise, hidden) {
      var gap = this.gap(turkey.x);
      this.runPhase += dt * (this.state === 'chase' || this.state === 'lunge' ? 14 : 7);

      // --- spotting: he fills the meter while the turkey is visible & near.
      // Slow and forgiving — a stumble is what really gives you away.
      var visible = !hidden && gap < 300;
      if (visible && this.state !== 'search') this.spotted = Math.min(1, this.spotted + dt / 3.5);
      else this.spotted = Math.max(0, this.spotted - dt / 1.6);
      if (this.spotted >= 1 && this.state === 'patrol') {
        this.state = 'chase'; TR.Audio.alarm();
        TR.World.popup(turkey.x - 10, turkey.y - 110, '!', '#ff5340');
      }
      this.lastSeenX = turkey.x;

      if (this.state === 'patrol') {
        // Amble along behind, slowly closing to a menacing 300px.
        var target = turkey.x - 300;
        this.x += TR.clamp(target - this.x, -speed * 0.55 * dt, speed * 0.55 * dt);
        if (this.x > turkey.x - 300) this.x = turkey.x - 300;
      } else if (this.state === 'chase') {
        // He runs a little faster than the turkey's cruise — a chili boost
        // (or a haystack) is how you outrun him; otherwise he gains.
        this.x += (cruise + 55) * dt;
        if (hidden) { this.state = 'search'; this.searchUntil = t + 2.2; }
        else if (gap > 560) { this.state = 'search'; this.searchUntil = t + 2.2; }
        else if (gap < 150 && turkey.onGround && !turkey.sliding) {
          // Cornered: telegraph, then lunge.
          this.state = 'lunge'; this.lungeUntil = t + 0.38;
          this.lungeFrom = this.x; this.lunged = false;
          TR.Audio.alarm();
        }
      } else if (this.state === 'lunge') {
        if (t >= this.lungeUntil && !this.lunged) {
          this.lunged = true;
          this.x += 130; // the lunge itself
          TR.Audio.dash();
        }
        if (this.lunged) { this.state = 'patrol'; this.spotted = 0.25; }
      } else if (this.state === 'search') {
        // Walk to where he last saw the turkey, look around, give up.
        var dest = this.lastSeenX - 140;
        var dx = dest - this.x;
        this.x += TR.clamp(dx, -speed * 0.5 * dt, speed * 0.5 * dt);
        if (t > this.searchUntil) { this.state = 'patrol'; this.spotted = 0; this.x = Math.min(this.x, turkey.x - 320); }
      }
      // Never let him drift impossibly far back; he always keeps coming.
      if (this.x < turkey.x - 900) this.x = turkey.x - 900;
    },
  };
};
