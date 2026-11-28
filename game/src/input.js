// input.js — keyboard, mouse and touch input with jump buffering.
// One job: turn raw events into clean, edge-triggered game actions.
var TR = window.TR || (window.TR = {});

TR.Input = (function () {
  var keys = {};            // currently held, by code
  var pressed = {};         // edge-triggered: set on keydown, consumed by the game
  var jumpBufferUntil = 0;  // timestamp (seconds) until which a jump still counts
  var now = 0;              // game clock, advanced by main.js each frame

  function isJumpCode(c) { return c === 'Space' || c === 'ArrowUp' || c === 'KeyW'; }
  function isDownCode(c) { return c === 'ArrowDown' || c === 'KeyS'; }

  function onKeyDown(e) {
    if (e.repeat) return;
    keys[e.code] = true;
    pressed[e.code] = true;
    if (isJumpCode(e.code)) jumpBufferUntil = now + TR.CFG.JUMP_BUFFER;
    if (['Space', 'ArrowUp', 'ArrowDown'].indexOf(e.code) >= 0) e.preventDefault();
  }
  function onKeyUp(e) { keys[e.code] = false; }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    tick: function (t) { now = t; },
    held: function (code) { return !!keys[code]; },
    downHeld: function () { return !!(keys.ArrowDown || keys.KeyS); },
    // True once per physical press; the game clears it after reading.
    wasPressed: function (code) { return !!pressed[code]; },
    consume: function (code) { pressed[code] = false; },
    // A jump pressed up to JUMP_BUFFER ago still counts (forgiving landings).
    jumpBuffered: function () { return now <= jumpBufferUntil; },
    clearJumpBuffer: function () { jumpBufferUntil = 0; },
    // Mouse / touch: a tap is a jump; the canvas click also starts the game.
    pressJump: function () { jumpBufferUntil = now + TR.CFG.JUMP_BUFFER; pressed.Space = true; },
    reset: function () { keys = {}; pressed = {}; jumpBufferUntil = 0; },
  };
})();
