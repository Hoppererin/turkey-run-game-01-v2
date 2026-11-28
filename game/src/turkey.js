// turkey.js — the player. Physics, animation state and the hide trick.
// One job: how the turkey moves and what it looks like doing it.
// Drawing lives in render.js; this file only owns motion and state.
var TR = window.TR || (window.TR = {});

TR.makeTurkey = function () {
  var C = TR.CFG;
  return {
    x: C.PLAYER_X, y: C.GROUND_Y, // y is the FEET position
    w: 46, h: 54,
    vy: 0, onGround: true,
    jumps: 0,               // jumps used since leaving the ground
    coyoteUntil: 0,
    sliding: false, slideUntil: 0,
    hidden: false, hideUntil: 0, hideSpot: null,
    invulnUntil: 0, stunUntil: 0,
    squash: 1,              // squash & stretch scale (1 = normal)
    runPhase: 0,            // leg cycle 0..1
    wingFlap: 0,            // 0..1, 1 = wings fully up
    tilt: 0,                // body lean, radians
    speedBoostUntil: 0,
    shield: false,
    dustTimer: 0,

    reset: function () {
      this.y = C.GROUND_Y; this.vy = 0; this.onGround = true; this.jumps = 0;
      this.sliding = false; this.hidden = false; this.invulnUntil = 0; this.stunUntil = 0;
      this.squash = 1; this.runPhase = 0; this.shield = false; this.speedBoostUntil = 0;
    },

    // Current collision box (slides are low and long).
    box: function () {
      if (this.sliding) return { x: this.x - 26, y: this.y - 30, w: 58, h: 30 };
      return { x: this.x - 21, y: this.y - 52, w: 42, h: 52 };
    },

    isInvulnerable: function (t) { return t < this.invulnUntil; },

    update: function (dt, t, input, speed) {
      var C = TR.CFG;
      // --- hiding: stay put while hidden; any jump/move breaks cover ---
      if (this.hidden) {
        if (t > this.hideUntil || input.jumpBuffered() || !input.downHeld()) {
          this.hidden = false; this.hideSpot = null;
          TR.Audio.hide();
        } else {
          this.runPhase += dt * 2;
          return;
        }
      }
      // --- slide: Down on the ground, or slam down from the air ---
      if (input.downHeld() && this.onGround && t > this.stunUntil) {
        if (!this.sliding) { this.sliding = true; this.slideUntil = t + C.SLIDE_TIME; }
      }
      if (this.sliding && (t > this.slideUntil || !input.downHeld())) this.sliding = false;

      // --- jump: buffered + coyote time, variable height, double jump ---
      var wantJump = input.jumpBuffered();
      if (wantJump && t <= this.stunUntil) wantJump = false;
      if (wantJump && (this.onGround || t <= this.coyoteUntil)) {
        this.vy = -C.JUMP_V; this.onGround = false; this.jumps = 1;
        this.squash = 1.25; input.clearJumpBuffer();
        TR.Audio.jump();
      } else if (wantJump && !this.onGround && this.jumps < 2) {
        this.vy = -C.DOUBLE_JUMP_V; this.jumps = 2;
        this.wingFlap = 1; input.clearJumpBuffer();
        TR.Audio.doubleJump();
      }
      // Release early = shorter hop.
      if (!input.held('Space') && !input.held('ArrowUp') && !input.held('KeyW') && this.vy < -260) {
        this.vy = -260;
      }

      // --- vertical motion ---
      if (!this.onGround) {
        this.vy += C.GRAVITY * dt;
        this.y += this.vy * dt;
        if (this.y >= C.GROUND_Y) {
          this.y = C.GROUND_Y; this.vy = 0;
          if (!this.onGround) { this.onGround = true; this.jumps = 0; this.squash = 0.78; TR.Audio.land(); }
          this.coyoteUntil = t + C.COYOTE;
        }
      } else {
        this.coyoteUntil = t + C.COYOTE;
      }
      // --- run cycle, dust, squash recovery ---
      if (this.onGround) {
        this.runPhase += dt * (speed / 26);
        this.dustTimer -= dt;
        if (this.dustTimer <= 0) {
          this.dustTimer = 0.16;
          TR.World.spawnDust(this.x - 18, C.GROUND_Y - 2);
        }
      }
      this.wingFlap = Math.max(0, this.wingFlap - dt * 3.2);
      this.squash += (1 - this.squash) * Math.min(1, dt * 10);
      this.tilt = TR.clamp(this.vy / 2400, -0.22, 0.3);
    },

    // Called when an obstacle or the farmer hits the turkey.
    hurt: function (t) {
      this.invulnUntil = t + TR.CFG.INVULN_TIME;
      this.stunUntil = t + 0.35;
      this.squash = 1.35;
      TR.Audio.hurt();
    },
  };
};
