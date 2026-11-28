// render.js — every pixel on the canvas. Autumn palette, comic timing.
// One job: draw the world, the turkey, the farmer, the HUD and the screens.
var TR = window.TR || (window.TR = {});

TR.Render = (function () {
  var C = TR.CFG;

  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function ellipse(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
  function heart(ctx, x, y, s, fill) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.32);
    ctx.bezierCurveTo(x - s * 0.62, y - s * 0.28, x - s * 0.28, y - s * 0.72, x, y - s * 0.2);
    ctx.bezierCurveTo(x + s * 0.28, y - s * 0.72, x + s * 0.62, y - s * 0.28, x, y + s * 0.32);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  // ---------- background ----------
  function drawSky(ctx, st, t) {
    var g = ctx.createLinearGradient(0, 0, 0, C.H);
    g.addColorStop(0, st.skyTop); g.addColorStop(0.55, st.skyMid); g.addColorStop(1, st.skyBot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, C.H);
    // Sun (farmyard) / low sun (barn) / moon (kitchen).
    if (st.name === 'THE KITCHEN') {
      ctx.fillStyle = '#f6ead0'; ellipse(ctx, 820, 84, 34, 34);
      ctx.fillStyle = '#d9c9a8'; ellipse(ctx, 808, 76, 8, 8); ellipse(ctx, 830, 94, 6, 6);
    } else {
      var sx = 780, sy = st.name === 'FARMYARD' ? 92 : 150;
      ctx.fillStyle = '#ffe9a8'; ellipse(ctx, sx, sy, 40, 40);
      ctx.fillStyle = '#ffd94a'; ellipse(ctx, sx, sy, 30, 30);
    }
    // Clouds drift slowly.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (var i = 0; i < 4; i++) {
      var cx = ((i * 340 + t * 12) % (C.W + 220)) - 110;
      var cy = 56 + i * 34;
      ellipse(ctx, cx, cy, 44, 15); ellipse(ctx, cx + 30, cy + 5, 34, 12); ellipse(ctx, cx - 32, cy + 6, 28, 11);
    }
  }

  function drawHills(ctx, st, distPx) {
    // Far hills (0.15x) and near trees/barn silhouettes (0.4x).
    ctx.fillStyle = st.hillFar;
    ctx.beginPath(); ctx.moveTo(0, 430);
    for (var x = 0; x <= C.W; x += 16) {
      var wx = x + distPx * 0.15;
      ctx.lineTo(x, 400 - Math.sin(wx * 0.006) * 26 - Math.sin(wx * 0.0016) * 40);
    }
    ctx.lineTo(C.W, 470); ctx.lineTo(0, 470); ctx.closePath(); ctx.fill();
    ctx.fillStyle = st.hillNear;
    var spacing = 190;
    var off = distPx * 0.4;
    var startIdx = Math.floor(off / spacing);
    for (var i = startIdx; i < startIdx + C.W / spacing + 2; i++) {
      var tx = i * spacing - off;
      var h = 34 + hash(i) * 40;
      if (hash(i * 3) < 0.45) {
        // Round tree.
        ctx.fillStyle = st.hillNear;
        ctx.fillRect(tx - 4, 470 - h * 0.45, 8, h * 0.45);
        ellipse(ctx, tx, 470 - h * 0.55, 26 + hash(i * 7) * 14, 20 + hash(i * 5) * 10);
      } else {
        // Little barn / fence silhouette.
        ctx.fillRect(tx - 30, 470 - h * 0.62, 60, h * 0.62);
        ctx.beginPath(); ctx.moveTo(tx - 38, 470 - h * 0.62); ctx.lineTo(tx, 470 - h * 0.9); ctx.lineTo(tx + 38, 470 - h * 0.62); ctx.closePath(); ctx.fill();
      }
    }
  }

  function drawGround(ctx, st, distPx, t) {
    if (st.name === 'THE KITCHEN') {
      // Checkered kitchen tiles.
      var tile = 58, off = distPx % (tile * 2);
      for (var x = -tile * 2; x < C.W + tile; x += tile) {
        for (var y = C.GROUND_Y; y < C.H; y += tile) {
          var col = (Math.floor((x + off) / tile) + Math.floor(y / tile)) % 2 === 0;
          ctx.fillStyle = col ? '#6e4630' : '#54341f';
          ctx.fillRect(x + off - tile, y, tile, tile);
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, C.GROUND_Y, C.W, 4);
      return;
    }
    ctx.fillStyle = st.ground; ctx.fillRect(0, C.GROUND_Y, C.W, C.H - C.GROUND_Y);
    ctx.fillStyle = st.groundDark; ctx.fillRect(0, C.GROUND_Y + 34, C.W, C.H - C.GROUND_Y - 34);
    ctx.fillStyle = st.grass; ctx.fillRect(0, C.GROUND_Y, C.W, 8);
    // Grass tufts and pebbles scrolling with the world.
    var spacing = 90;
    var off2 = distPx % spacing;
    for (var x = -spacing; x < C.W + spacing; x += spacing) {
      var idx = Math.floor((distPx + x) / spacing);
      var gx = x - off2 + hash(idx) * 40;
      var gy = C.GROUND_Y + 14 + hash(idx * 3) * 44;
      ctx.strokeStyle = st.grass; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 9); ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 6, gy - 8); ctx.stroke();
      if (hash(idx * 11) < 0.3) { ctx.fillStyle = '#5e3d24'; ellipse(ctx, gx + 20, gy + 4, 5, 3); }
    }
  }

  // ---------- the turkey ----------
  function drawTurkey(ctx, tk, t, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    var x = tk.x, feetY = tk.y;
    var sq = tk.squash;
    ctx.translate(x, feetY);
    ctx.scale(2 - sq > 1.3 ? 1.3 : (2 - sq), sq); // squash & stretch
    ctx.rotate(tk.tilt * 0.4);
    if (tk.sliding) ctx.scale(1.25, 0.62);
    var legSwing = Math.sin(tk.runPhase * Math.PI * 2) * (tk.onGround ? 9 : 2);
    // Legs.
    ctx.strokeStyle = '#e8912d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -14); ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(6, -14); ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();
    // Tail feathers, fanned.
    ctx.fillStyle = '#a06a35';
    for (var i = -2; i <= 2; i++) {
      ctx.save(); ctx.translate(-16, -30); ctx.rotate(i * 0.42 - 0.5);
      ellipse(ctx, 0, -16, 7, 18); ctx.restore();
    }
    ctx.fillStyle = '#e8912d';
    for (var j = -2; j <= 2; j++) {
      ctx.save(); ctx.translate(-16, -30); ctx.rotate(j * 0.42 - 0.5);
      ellipse(ctx, 0, -30, 4, 7); ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#8a5a2e'; ellipse(ctx, 0, -28, 24, 21);
    ctx.fillStyle = '#d9a066'; ellipse(ctx, 6, -22, 15, 13);
    // Wing (flaps on the double jump).
    var flap = tk.wingFlap;
    ctx.save(); ctx.translate(-2, -30); ctx.rotate(-0.5 - flap * 1.1);
    ctx.fillStyle = '#6e4522'; ellipse(ctx, -12, 0, 15, 8); ctx.restore();
    // Head.
    ctx.fillStyle = '#d9a066'; ellipse(ctx, 20, -52, 12, 11);
    ctx.fillStyle = '#f6a83c';
    ctx.beginPath(); ctx.moveTo(30, -54); ctx.lineTo(42, -50); ctx.lineTo(30, -47); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d94f3d'; ellipse(ctx, 30, -44, 4, 7); // wattle
    ctx.fillStyle = '#fff'; ellipse(ctx, 23, -56, 4, 4);
    ctx.fillStyle = '#1c1410'; ellipse(ctx, 24, -56, 2, 2);
    ctx.restore();
  }

  // ---------- the farmer ----------
  function drawFarmer(ctx, f, t) {
    if (f.x < -90 || f.x > C.W + 120) return; // off screen, save the draw
    var x = f.x, feetY = C.GROUND_Y;
    var running = f.state === 'chase' || f.state === 'lunge';
    var swing = Math.sin(f.runPhase) * (running ? 10 : 4);
    ctx.save(); ctx.translate(x, feetY);
    if (f.state === 'lunge' && !f.lunged) ctx.scale(1.12, 0.88); // telegraph crouch
    // Legs.
    ctx.strokeStyle = '#3a3f5e'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-8, -34); ctx.lineTo(-8 + swing, 0); ctx.moveTo(8, -34); ctx.lineTo(8 - swing, 0); ctx.stroke();
    // Overalls + plaid shirt.
    ctx.fillStyle = '#c94f3d'; rr(ctx, -20, -78, 40, 46, 8); ctx.fill();
    ctx.fillStyle = '#3a5a8a'; rr(ctx, -18, -58, 36, 30, 6); ctx.fill();
    ctx.fillStyle = '#2c4a72'; ctx.fillRect(-18, -58, 36, 6);
    // Arms pumping.
    ctx.strokeStyle = '#c94f3d'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-18, -72); ctx.lineTo(-30, -48 - swing); ctx.moveTo(18, -72); ctx.lineTo(30, -48 + swing); ctx.stroke();
    // Head + straw hat.
    ctx.fillStyle = '#e8b88a'; ellipse(ctx, 0, -92, 14, 13);
    ctx.fillStyle = '#f6d95c'; ellipse(ctx, 0, -102, 22, 6); // hat brim
    ctx.fillStyle = '#e8c33c'; rr(ctx, -11, -118, 22, 16, 6); ctx.fill();
    ctx.fillStyle = '#7d4a26'; ctx.fillRect(-11, -106, 22, 4); // hat band
    // Angry eyes + moustache.
    ctx.strokeStyle = '#1c1410'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-9, -96); ctx.lineTo(-3, -93); ctx.moveTo(9, -96); ctx.lineTo(3, -93); ctx.stroke();
    ctx.fillStyle = '#7d4a26'; ellipse(ctx, 0, -84, 8, 3);
    // Searching: hand shading the eyes.
    if (f.state === 'search') {
      ctx.strokeStyle = '#e8b88a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(16, -70); ctx.lineTo(26, -100); ctx.stroke();
    }
    ctx.restore();
    // Spotted "!" bubble.
    if (f.spotted > 0.55 && f.state !== 'search') {
      ctx.save();
      ctx.fillStyle = '#fff'; ellipse(ctx, f.x + 4, C.GROUND_Y - 148, 15, 18);
      ctx.fillStyle = '#ff5340'; ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('!', f.x + 4, C.GROUND_Y - 139);
      ctx.restore();
    }
  }

  // ---------- obstacles / pickups / hides ----------
  function drawObstacle(ctx, o, t) {
    var d = { fence: 1, haybale: 1, pumpkin: 1, puddle: 1, crate: 1, pitchfork: 1, lantern: 1, barrel: 1, oven: 1, knife: 1, pot: 1, pin: 1 }[o.kind];
    if (!d) return;
    var x = o.x, gy = C.GROUND_Y;
    ctx.save();
    if (o.kind === 'fence') {
      ctx.fillStyle = '#7d4a26';
      ctx.fillRect(x - 17, gy - 62, 7, 62); ctx.fillRect(x + 10, gy - 62, 7, 62);
      ctx.fillRect(x - 20, gy - 52, 40, 8); ctx.fillRect(x - 20, gy - 30, 40, 8);
    } else if (o.kind === 'haybale') {
      ctx.fillStyle = '#e8c33c'; ellipse(ctx, x, gy - 24, 30, 24);
      ctx.strokeStyle = '#c9a83c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, gy - 24, 20, 15, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, gy - 24, 10, 7, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (o.kind === 'pumpkin') {
      ctx.save(); ctx.translate(x, gy - 20); ctx.rotate(o.spin || 0);
      ctx.fillStyle = '#e8641c'; ellipse(ctx, 0, 0, 23, 20);
      ctx.strokeStyle = '#c94f14'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(ctx, 0, 0, 12, 20, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#5e8a3c'; ctx.fillRect(-3, -26, 6, 8);
      ctx.restore();
    } else if (o.kind === 'puddle') {
      ctx.fillStyle = '#5aa8d9'; ellipse(ctx, x, gy - 4, 48, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ellipse(ctx, x - 14, gy - 6, 16, 3);
    } else if (o.kind === 'crate') {
      ctx.fillStyle = '#a06a35'; ctx.fillRect(x - 25, gy - 70, 50, 70);
      ctx.strokeStyle = '#7d4a26'; ctx.lineWidth = 3; ctx.strokeRect(x - 25, gy - 70, 50, 70);
      ctx.beginPath(); ctx.moveTo(x - 25, gy - 70); ctx.lineTo(x + 25, gy); ctx.moveTo(x + 25, gy - 70); ctx.lineTo(x - 25, gy); ctx.stroke();
    } else if (o.kind === 'pitchfork') {
      ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy - 78); ctx.stroke();
      ctx.strokeStyle = '#c9c9c9'; ctx.lineWidth = 4;
      for (var pr = -1; pr <= 1; pr++) {
        ctx.beginPath(); ctx.moveTo(x + pr * 9, gy - 78); ctx.lineTo(x + pr * 9, gy - 96); ctx.stroke();
      }
    } else if (o.kind === 'lantern') {
      var ly = gy - 128;
      ctx.strokeStyle = '#3a3f5e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ly - 14); ctx.stroke();
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath(); ctx.arc(x, ly, 13 + Math.sin(t * 6 + x) * 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,217,74,0.25)';
      ctx.beginPath(); ctx.arc(x, ly, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a3f5e'; ctx.fillRect(x - 8, ly - 20, 16, 6);
    } else if (o.kind === 'barrel') {
      ctx.save(); ctx.translate(x, gy - 23); ctx.rotate(o.spin || 0);
      ctx.fillStyle = '#8a5a2e'; ellipse(ctx, 0, 0, 24, 23);
      ctx.strokeStyle = '#3a3f5e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(ctx, 0, -10, 22, 4, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(ctx, 0, 10, 22, 4, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (o.kind === 'oven') {
      ctx.fillStyle = '#3a3f5e'; rr(ctx, x - 38, gy - 118, 76, 118, 8); ctx.fill();
      ctx.fillStyle = '#ff9d5c'; rr(ctx, x - 26, gy - 88, 52, 44, 5); ctx.fill();
      ctx.fillStyle = '#e2703a'; rr(ctx, x - 26, gy - 88, 52, 44, 5); ctx.fill();
      ctx.fillStyle = '#ffd94a'; ellipse(ctx, x, gy - 66, 14, 10);
      ctx.fillStyle = '#c9c9c9';
      for (var k = 0; k < 3; k++) { ellipse(ctx, x - 22 + k * 22, gy - 104, 5, 5); }
      ctx.fillStyle = '#2c2c44'; ctx.fillRect(x + 18, gy - 140, 16, 24);
    } else if (o.kind === 'knife') {
      var ang = Math.sin(o.phase) * 0.55;
      var px = x + Math.sin(ang) * 190, py = 96 + Math.cos(ang) * 190;
      ctx.strokeStyle = '#5a5a6e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, 96); ctx.lineTo(px, py - 30); ctx.stroke();
      ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
      ctx.fillStyle = '#5a3a22'; rr(ctx, -6, -52, 12, 26, 4); ctx.fill();
      ctx.fillStyle = '#e8e8f0';
      ctx.beginPath(); ctx.moveTo(-9, -26); ctx.lineTo(9, -26); ctx.lineTo(0, 34); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (o.kind === 'pot') {
      ctx.fillStyle = '#2c2c44'; ellipse(ctx, x, gy - 22, 32, 22);
      ctx.fillStyle = '#3a3a55'; ellipse(ctx, x, gy - 40, 34, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ellipse(ctx, x - 8, gy - 56, 5, 9); ellipse(ctx, x + 8, gy - 62, 4, 8);
    } else if (o.kind === 'pin') {
      ctx.save(); ctx.translate(x, gy - 12); ctx.rotate(o.spin || 0);
      ctx.fillStyle = '#d9b88a'; rr(ctx, -36, -9, 72, 18, 9); ctx.fill();
      ctx.fillStyle = '#8a5a2e'; ctx.fillRect(-44, -4, 10, 8); ctx.fillRect(34, -4, 10, 8);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPickup(ctx, p, t) {
    var y = p.y + Math.sin(p.bob) * 5;
    ctx.save(); ctx.translate(p.x, y);
    if (p.kind === 'corn') {
      ctx.fillStyle = '#f6d95c'; ellipse(ctx, 0, 0, 10, 16);
      ctx.fillStyle = '#e8c33c';
      ctx.beginPath(); ctx.ellipse(ctx, 0, 0, 5, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5e8a3c';
      ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(0, 20); ctx.lineTo(8, 10); ctx.closePath(); ctx.fill();
    } else if (p.kind === 'feather') {
      ctx.fillStyle = 'rgba(255,233,168,0.3)'; ellipse(ctx, 0, 0, 22, 22);
      ctx.fillStyle = '#ffd94a'; ellipse(ctx, 0, -4, 8, 18);
      ctx.strokeStyle = '#e8a83c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 16); ctx.stroke();
    } else if (p.kind === 'pie') {
      ctx.fillStyle = '#c98f5c'; ellipse(ctx, 0, 4, 18, 8);
      ctx.fillStyle = '#e8a87c'; ellipse(ctx, 0, 0, 18, 8);
      ctx.strokeStyle = '#a06a35'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(14, 4); ctx.moveTo(14, -4); ctx.lineTo(-14, 4); ctx.stroke();
    } else if (p.kind === 'chili') {
      ctx.fillStyle = '#ff7a3c';
      ctx.beginPath(); ctx.moveTo(0, -16); ctx.quadraticCurveTo(14, 2, 2, 16); ctx.quadraticCurveTo(-10, 8, 0, -16); ctx.fill();
      ctx.fillStyle = '#5e8a3c'; ctx.fillRect(-2, -22, 5, 8);
    } else if (p.kind === 'shield') {
      ctx.fillStyle = '#8fd0ff';
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(14, -10); ctx.lineTo(12, 8); ctx.quadraticCurveTo(0, 20, 0, 20); ctx.quadraticCurveTo(0, 20, -12, 8); ctx.lineTo(-14, -10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('★', 0, 4);
    }
    ctx.restore();
  }

  function drawHide(ctx, h, t) {
    if (h.kind === 'cupboard') {
      ctx.fillStyle = '#6e4522'; rr(ctx, h.x - 42, C.GROUND_Y - 112, 84, 112, 6); ctx.fill();
      ctx.strokeStyle = '#4a2d15'; ctx.lineWidth = 3; ctx.strokeRect(h.x - 42, C.GROUND_Y - 112, 84, 112);
      ctx.beginPath(); ctx.moveTo(h.x, C.GROUND_Y - 112); ctx.lineTo(h.x, C.GROUND_Y); ctx.stroke();
      ctx.fillStyle = '#ffd94a'; ellipse(ctx, h.x - 10, C.GROUND_Y - 56, 4, 4); ellipse(ctx, h.x + 10, C.GROUND_Y - 56, 4, 4);
    } else {
      ctx.fillStyle = '#e8c33c';
      ctx.beginPath(); ctx.moveTo(h.x - 52, C.GROUND_Y); ctx.quadraticCurveTo(h.x, C.GROUND_Y - 96, h.x + 52, C.GROUND_Y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#c9a83c'; ctx.lineWidth = 2;
      for (var i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(h.x + i * 18, C.GROUND_Y - 8); ctx.quadraticCurveTo(h.x + i * 16, C.GROUND_Y - 52, h.x + i * 12, C.GROUND_Y - 78); ctx.stroke();
      }
    }
  }

  // ---------- HUD ----------
  function drawHUD(ctx, G) {
    ctx.save();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    // Score.
    ctx.fillStyle = 'rgba(20,12,8,0.55)'; rr(ctx, 14, 12, 224, 62, 10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('SCORE ' + G.score, 26, 42);
    ctx.fillStyle = '#ffd94a'; ctx.font = '15px Georgia, serif';
    ctx.fillText('BEST ' + G.best, 26, 64);
    if (G.mult > 1) {
      ctx.fillStyle = '#ff7a3c'; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'right';
      ctx.fillText('COMBO x' + G.mult, 228, 64);
      ctx.textAlign = 'left';
    }
    // Stage + distance progress.
    var st = TR.STAGES[G.stageIndex];
    var span = st.toM - st.fromM;
    var prog = TR.clamp((G.distanceM - st.fromM) / span, 0, 1);
    ctx.fillStyle = 'rgba(20,12,8,0.55)'; rr(ctx, C.W / 2 - 150, 12, 300, 60, 10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(st.name + '  ·  ' + G.distanceM + ' m', C.W / 2, 30);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(ctx, C.W / 2 - 130, 38, 260, 8, 4); ctx.fill();
    ctx.fillStyle = '#ffd94a'; rr(ctx, C.W / 2 - 130, 38, 260 * prog, 8, 4); ctx.fill();
    ctx.fillStyle = '#ffd94a'; ctx.font = '12px Georgia, serif';
    ctx.fillText(st.sub, C.W / 2, 62);
    // Hearts.
    for (var i = 0; i < 3; i++) {
      heart(ctx, C.W - 34 - i * 36, 34, 15, i < G.lives ? '#ff5a6e' : 'rgba(255,255,255,0.25)');
    }
    // Farmer threat bar (bottom center).
    var gap = G.farmer.gap(G.turkey.x);
    var threat = TR.clamp(1 - (gap - 60) / 420, 0, 1);
    ctx.fillStyle = 'rgba(20,12,8,0.55)'; rr(ctx, C.W / 2 - 130, C.H - 30, 260, 18, 9); ctx.fill();
    ctx.fillStyle = threat > 0.66 ? '#ff5340' : (threat > 0.33 ? '#ffb13c' : '#8fd0ff');
    rr(ctx, C.W / 2 - 126, C.H - 27, 252 * threat, 12, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(threat > 0.66 ? 'THE FARMER IS RIGHT BEHIND YOU!' : 'FARMER', C.W / 2, C.H - 15);
    // Speed lines at high speed.
    if (G.speed > 420) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
      for (var s = 0; s < 5; s++) {
        var sy = hash(Math.floor(G.time * 7) * 5 + s) * C.H;
        var sx = C.W - hash(Math.floor(G.time * 7) * 9 + s) * 160;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 46, sy); ctx.stroke();
      }
    }
    // Shield icon.
    if (G.turkey.shield) {
      ctx.fillStyle = '#8fd0ff'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'left';
      ctx.fillText('🛡 SHIELD', 26, 96);
    }
    ctx.restore();
  }

  // ---------- screens ----------
  function drawTitle(ctx, G, t) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,12,8,0.35)'; ctx.fillRect(0, 0, C.W, C.H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('TURKEY RUN', C.W / 2, 148);
    ctx.fillStyle = '#fff'; ctx.font = 'italic 30px Georgia, serif';
    ctx.fillText('— The Great Escape —', C.W / 2, 192);
    ctx.fillStyle = '#ffe9c9'; ctx.font = '17px Georgia, serif';
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', C.W / 2, 232);
    ctx.fillText('Run the farmyard, slip through the barn, survive the kitchen —', C.W / 2, 258);
    ctx.fillText('and reach the forest gate before dinner is served.', C.W / 2, 282);
    var pulse = 0.75 + Math.sin(t * 4) * 0.25;
    ctx.fillStyle = 'rgba(255,217,74,' + pulse + ')';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('▶  PRESS SPACE OR CLICK TO RUN  ◀', C.W / 2, 348);
    ctx.fillStyle = '#fff'; ctx.font = '16px Georgia, serif';
    ctx.fillText('Jump: SPACE / ↑ (twice for double jump)      Slide & hide: ↓', C.W / 2, 398);
    ctx.fillText('Hide in haystacks when the farmer closes in — he will search for you.', C.W / 2, 424);
    ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 16px Georgia, serif';
    if (G.best > 0) ctx.fillText('BEST SCORE: ' + G.best, C.W / 2, 468);
    ctx.restore();
  }

  function drawPaused(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,8,10,0.6)'; ctx.fillRect(0, 0, C.W, C.H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED', C.W / 2, C.H / 2 - 10);
    ctx.font = '17px Georgia, serif';
    ctx.fillText('Press P to keep running', C.W / 2, C.H / 2 + 28);
    ctx.restore();
  }

  function drawEnd(ctx, G, escaped) {
    ctx.save();
    ctx.fillStyle = escaped ? 'rgba(16,40,16,0.55)' : 'rgba(40,10,10,0.6)';
    ctx.fillRect(0, 0, C.W, C.H);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? '#bfe8a8' : '#ff8fa3';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', C.W / 2, 132);
    ctx.fillStyle = '#fff'; ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText(escaped ? 'Free at last — the forest is yours, turkey.' : 'The farmer got you... this time.', C.W / 2, 172);
    var s = G.finalStats;
    ctx.font = '19px Georgia, serif'; ctx.textAlign = 'left';
    var rows = [
      ['Distance run', s.distanceM + ' m'],
      ['Pickups', s.pickups + '  (+' + s.pickupPts + ')'],
      ['Stage bonuses', '+' + s.stageBonus],
      ['Escape bonus', escaped ? '+' + s.escapeBonus : '—'],
      ['TOTAL SCORE', '' + s.total],
    ];
    var y = 224;
    rows.forEach(function (r, i) {
      ctx.fillStyle = i === rows.length - 1 ? '#ffd94a' : '#ffe9c9';
      ctx.font = (i === rows.length - 1 ? 'bold ' : '') + '19px Georgia, serif';
      ctx.fillText(r[0], C.W / 2 - 150, y);
      ctx.textAlign = 'right'; ctx.fillText(r[1], C.W / 2 + 150, y); ctx.textAlign = 'left';
      y += 34;
    });
    if (s.total >= G.best && s.total > 0) {
      ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('★ NEW BEST SCORE ★', C.W / 2, y + 8);
    }
    var pulse = 0.75 + Math.sin(G.time * 4) * 0.25;
    ctx.fillStyle = 'rgba(255,217,74,' + pulse + ')';
    ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('▶  PRESS R OR CLICK TO RUN AGAIN  ◀', C.W / 2, 478);
    ctx.restore();
  }

  return {
    draw: function (ctx, G, t) {
      var st = TR.STAGES[G.stageIndex];
      var W = TR.World.state;
      ctx.save();
      // Screen shake after a hit.
      if (t < G.shakeUntil) {
        ctx.translate(TR.rand(-6, 6), TR.rand(-5, 5));
      }
      // Red flash while invulnerable after a hit.
      drawSky(ctx, st, t);
      drawHills(ctx, st, W.distancePx);
      drawGround(ctx, st, W.distancePx, t);
      // Hide spots sit behind the turkey.
      W.hides.forEach(function (h) { drawHide(ctx, h, t); });
      W.pickups.forEach(function (p) { drawPickup(ctx, p, t); });
      W.obstacles.forEach(function (o) { drawObstacle(ctx, o, t); });
      // The farmer runs behind the turkey.
      drawFarmer(ctx, G.farmer, t);
      // The turkey (hidden = tucked inside the haystack).
      if (!G.turkey.hidden) {
        var blink = G.turkey.isInvulnerable(t) && Math.floor(t * 14) % 2 === 0;
        drawTurkey(ctx, G.turkey, t, blink ? 0.35 : 1);
      } else {
        // A feather pokes out of the hiding spot — just enough to be charming.
        ctx.fillStyle = '#fff8ec';
        ellipse(ctx, G.turkey.hideSpot ? G.turkey.hideSpot.x : G.turkey.x, C.GROUND_Y - 66, 5, 10);
      }
      // Particles and floating score popups.
      W.particles.forEach(function (pt) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ellipse(ctx, pt.x, pt.y, pt.size, pt.size);
      });
      ctx.globalAlpha = 1;
      W.popups.forEach(function (pp) {
        ctx.globalAlpha = Math.max(0, pp.life / pp.maxLife);
        ctx.fillStyle = pp.color; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText(pp.text, pp.x, pp.y);
      });
      ctx.globalAlpha = 1;
      ctx.restore();

      if (G.mode === 'play' || G.mode === 'paused' || G.mode === 'shot') drawHUD(ctx, G);
      if (G.mode === 'title') drawTitle(ctx, G, t);
      if (G.mode === 'paused') drawPaused(ctx);
      if (G.mode === 'caught') drawEnd(ctx, G, false);
      if (G.mode === 'escaped') drawEnd(ctx, G, true);
    },
  };
})();
