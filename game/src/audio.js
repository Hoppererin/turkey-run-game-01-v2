// audio.js — all sound is synthesized with WebAudio. No audio files.
// One job: the music loop and every sound effect, behind one mute switch.
var TR = window.TR || (window.TR = {});

TR.Audio = (function () {
  var ctx = null, master = null, musicGain = null, sfxGain = null;
  var muted = false;
  var musicTimer = null, nextNoteTime = 0, step = 0;

  // A jaunty autumn folk loop in A minor, 8th notes at 132 BPM.
  // [midi, beats] — 0 means rest. Bass roots walk A, F, C, G.
  var MELODY = [
    [69, 1], [72, 1], [76, 1], [72, 1], [74, 1], [71, 1], [69, 1], [0, 1],
    [67, 1], [69, 1], [72, 1], [69, 1], [71, 1], [69, 1], [67, 1], [0, 1],
    [69, 1], [72, 1], [76, 1], [77, 1], [76, 1], [72, 1], [74, 1], [71, 1],
    [69, 2], [67, 1], [64, 1], [0, 1], [0, 1], [0, 1], [0, 1], [0, 1],
  ];
  var BASS = [45, 45, 41, 41, 48, 48, 43, 43, 45, 45, 41, 41, 48, 48, 43, 43,
              45, 45, 41, 41, 48, 48, 43, 43, 45, 45, 43, 43, 45, 45, 43, 43];
  var STEP_DUR = 60 / 132 / 2; // 8th notes at 132 BPM

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function ensure() {
    if (ctx) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.16; musicGain.connect(master);
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0.5; sfxGain.connect(master);
      return true;
    } catch (e) { return false; }
  }

  function tone(freq, dur, type, vol, when, dest, slideTo) {
    if (!ctx) return;
    var t = when || ctx.currentTime;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.5, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfxGain);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noiseBurst(dur, vol, filterFreq) {
    if (!ctx) return;
    var len = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 1200;
    var g = ctx.createGain(); g.gain.value = vol || 0.4;
    src.connect(f); f.connect(g); g.connect(sfxGain);
    src.start();
  }

  function scheduleMusic() {
    if (!ctx || muted) return;
    var ahead = ctx.currentTime + 0.25;
    while (nextNoteTime < ahead) {
      var idx = step % MELODY.length;
      var m = MELODY[idx], b = BASS[idx];
      if (m[0] > 0) tone(midiToFreq(m[0]), STEP_DUR * 0.92, 'triangle', 0.5, nextNoteTime, musicGain);
      tone(midiToFreq(b), STEP_DUR * 0.95, 'sine', 0.55, nextNoteTime, musicGain);
      nextNoteTime += STEP_DUR;
      step++;
    }
  }

  return {
    // Call from the first user gesture (click / key) — browsers need it.
    unlock: function () {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume();
      if (!musicTimer) {
        nextNoteTime = ctx.currentTime + 0.05;
        step = 0;
        musicTimer = setInterval(scheduleMusic, 90);
      }
    },
    toggleMute: function () {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted: function () { return muted; },

    jump: function () { if (ctx) tone(320, 0.16, 'square', 0.22, 0, sfxGain, 620); },
    doubleJump: function () { if (ctx) { tone(420, 0.14, 'square', 0.2, 0, sfxGain, 840); } },
    land: function () { if (ctx) noiseBurst(0.06, 0.12, 500); },
    pickup: function () { if (ctx) { tone(880, 0.09, 'sine', 0.4); tone(1318, 0.12, 'sine', 0.35, ctx.currentTime + 0.07); } },
    feather: function () { if (ctx) { var t = ctx.currentTime; [880, 1108, 1318, 1760].forEach(function (f, i) { tone(f, 0.12, 'sine', 0.32, t + i * 0.06); }); } },
    hurt: function () { if (ctx) { tone(220, 0.28, 'sawtooth', 0.4, 0, sfxGain, 70); noiseBurst(0.18, 0.3, 900); } },
    alarm: function () { if (ctx) { var t = ctx.currentTime; tone(740, 0.12, 'square', 0.3, t); tone(988, 0.12, 'square', 0.3, t + 0.13); } },
    hide: function () { if (ctx) noiseBurst(0.25, 0.25, 2400); },
    dash: function () { if (ctx) noiseBurst(0.12, 0.2, 3000); },
    escape: function () { if (ctx) { var t = ctx.currentTime; [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.4, t + i * 0.11); }); } },
    caught: function () { if (ctx) { var t = ctx.currentTime; [392, 370, 349, 311].forEach(function (f, i) { tone(f, 0.3, 'sawtooth', 0.28, t + i * 0.22); }); } },
    click: function () { if (ctx) tone(660, 0.06, 'sine', 0.3); },
    stageClear: function () { if (ctx) { var t = ctx.currentTime; [659, 784, 988].forEach(function (f, i) { tone(f, 0.16, 'triangle', 0.35, t + i * 0.08); }); } },
  };
})();
