// render.js — canvas setup, visual effects, and all drawing code
// Reads globals defined in game.js: CELL, COLS, ROWS, snake, dir, food, score, best, phase

var canvas = document.getElementById('canvas');
var ctx    = canvas.getContext('2d');
var DPR    = Math.min(2, window.devicePixelRatio || 1);

var CYAN    = [0, 229, 255];
var MAGENTA = [255, 43, 214];
var VIOLET  = [139, 92, 246];
var ICE     = [190, 255, 250];

var COLORS = {
  bgTop:    '#0a0b1f',
  bgBottom: '#03040c',
  grid:     'rgba(0, 229, 255, 0.07)',
  head:     ICE,
  tail:     VIOLET,
  food:     MAGENTA,
  text:     '#eafcff',
  dim:      'rgba(180, 240, 255, 0.55)',
  overlay:  'rgba(3, 4, 14, 0.72)',
  chip:     'rgba(6, 10, 30, 0.65)'
};

var FONT = '"Orbitron", "Share Tech Mono", "Consolas", monospace';

var FX = { particles: [], shake: 0, pop: 0, lastT: 0 };

// ── Helpers ───────────────────────────────────────────────────────────────

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function rgba(c, a) {
  return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a + ')';
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y,     x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x,     y + h, r);
  ctx.arcTo(x,     y + h, x,     y,     r);
  ctx.arcTo(x,     y,     x + w, y,     r);
  ctx.closePath();
}

// ── Effects (called from game.js) ─────────────────────────────────────────

function spawnBurst(cellX, cellY, color, count) {
  var px = cellX * CELL + CELL / 2;
  var py = cellY * CELL + CELL / 2;
  for (var i = 0; i < count; i++) {
    var a  = Math.random() * Math.PI * 2;
    var sp = CELL * (3 + Math.random() * 5);
    FX.particles.push({
      x: px, y: py,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 1,
      decay: 0.9 + Math.random() * 0.9,
      size: CELL * (0.06 + Math.random() * 0.08),
      color: color
    });
  }
}

function onEat(x, y) {
  spawnBurst(x, y, COLORS.food, 16);
  FX.pop = 1;
}

function onDeath(x, y) {
  spawnBurst(x, y, COLORS.head, 32);
  FX.shake = CELL * 0.8;
}

function updateFx(dt) {
  var damp = Math.pow(0.04, dt);
  for (var i = FX.particles.length - 1; i >= 0; i--) {
    var p = FX.particles[i];
    p.x  += p.vx * dt;
    p.y  += p.vy * dt;
    p.vx *= damp;
    p.vy *= damp;
    p.life -= p.decay * dt;
    if (p.life <= 0) FX.particles.splice(i, 1);
  }
  FX.pop = Math.max(0, FX.pop - dt * 3);
}

// ── Drawing ───────────────────────────────────────────────────────────────

function drawBackground(W, H) {
  var g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COLORS.bgTop);
  g.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  var r = ctx.createRadialGradient(W * 0.5, H * 0.35, 0, W * 0.5, H * 0.35, W * 0.7);
  r.addColorStop(0, rgba(VIOLET, 0.18));
  r.addColorStop(1, rgba(VIOLET, 0));
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, W, H);
}

function drawGrid(W, H, t) {
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (var x = 0; x <= COLS; x++) {
    var gx = Math.round(x * CELL) + 0.5;
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
  }
  for (var y = 0; y <= ROWS; y++) {
    var gy = Math.round(y * CELL) + 0.5;
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
  }
  ctx.stroke();

  // Scanning light band moving down the board
  var span = H + CELL * 6;
  var sy = ((t * CELL * 2) % span) - CELL * 3;
  var sg = ctx.createLinearGradient(0, sy - CELL * 3, 0, sy + CELL * 3);
  sg.addColorStop(0,   rgba(CYAN, 0));
  sg.addColorStop(0.5, rgba(CYAN, 0.07));
  sg.addColorStop(1,   rgba(CYAN, 0));
  ctx.fillStyle = sg;
  ctx.fillRect(0, sy - CELL * 3, W, CELL * 6);
}

function drawFood(t) {
  var cx = food.x * CELL + CELL / 2;
  var cy = food.y * CELL + CELL / 2;
  var p  = 0.5 + 0.5 * Math.sin(t * 5);

  ctx.save();
  ctx.shadowColor = rgba(COLORS.food, 1);
  ctx.shadowBlur  = CELL * (0.8 + 0.6 * p);
  ctx.fillStyle   = rgba(COLORS.food, 1);
  ctx.beginPath();
  ctx.arc(cx, cy, CELL * (0.26 + 0.04 * p), 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = rgba(COLORS.food, 0.55 - 0.35 * p);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, CELL * (0.42 + 0.08 * p), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawSnake() {
  var n = snake.length;

  ctx.save();
  // Draw tail first so the head sits on top
  for (var i = n - 1; i >= 0; i--) {
    var s    = snake[i];
    var k    = n > 1 ? i / (n - 1) : 0;
    var c    = mix(COLORS.head, COLORS.tail, k);
    var pad  = i === 0 ? CELL * 0.06 : CELL * 0.12;
    var size = CELL - pad * 2;

    ctx.shadowColor = rgba(c, 0.9);
    ctx.shadowBlur  = i === 0 ? CELL * 0.9 : CELL * 0.35;
    ctx.fillStyle   = rgba(c, 1 - k * 0.5);
    roundRect(s.x * CELL + pad, s.y * CELL + pad, size, size, CELL * 0.25);
    ctx.fill();
  }

  // Eyes on the head, facing the direction of travel
  var hx = snake[0].x * CELL + CELL / 2;
  var hy = snake[0].y * CELL + CELL / 2;
  var fx = dir.x * CELL * 0.14, fy = dir.y * CELL * 0.14;
  var sx = -dir.y * CELL * 0.17, sy = dir.x * CELL * 0.17;

  ctx.shadowBlur = 0;
  ctx.fillStyle  = COLORS.bgBottom;
  [-1, 1].forEach(function(side) {
    ctx.beginPath();
    ctx.arc(hx + fx + sx * side, hy + fy + sy * side, CELL * 0.07, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawParticles() {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  FX.particles.forEach(function(p) {
    var a = Math.max(0, p.life);
    ctx.shadowColor = rgba(p.color, a);
    ctx.shadowBlur  = CELL * 0.4;
    ctx.fillStyle   = rgba(p.color, a);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawChip(x, y, w, h, label, value, color) {
  var labelFs = Math.max(7, CELL * 0.3);
  var valueFs = Math.max(10, CELL * 0.6);

  ctx.save();
  ctx.fillStyle = COLORS.chip;
  roundRect(x, y, w, h, CELL * 0.3);
  ctx.fill();

  ctx.strokeStyle = rgba(color, 0.45);
  ctx.lineWidth = 1;
  roundRect(x + 0.5, y + 0.5, w - 1, h - 1, CELL * 0.3);
  ctx.stroke();

  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';

  ctx.font      = labelFs + 'px ' + FONT;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(label, x + w / 2, y + h * 0.3);

  ctx.font        = 'bold ' + valueFs + 'px ' + FONT;
  ctx.fillStyle   = rgba(color, 1);
  ctx.shadowColor = rgba(color, 1);
  ctx.shadowBlur  = CELL * (0.4 + 0.6 * FX.pop);
  ctx.fillText(String(value), x + w / 2, y + h * 0.68);
  ctx.restore();
}

function drawHud(W) {
  var pad = CELL * 0.3;
  var w   = CELL * 3.2;
  var h   = CELL * 1.6;
  drawChip(pad,         pad, w, h, 'SCORE', score, CYAN);
  drawChip(W - pad - w, pad, w, h, 'BEST',  best,  MAGENTA);
}

function drawOverlay(title, lines, t) {
  var W  = CELL * COLS;
  var H  = CELL * ROWS;
  var ts = Math.max(22, CELL * 1.5);
  var ls = Math.max(10, CELL * 0.42);

  ctx.save();
  ctx.fillStyle = COLORS.overlay;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';

  ctx.font        = 'bold ' + ts + 'px ' + FONT;
  ctx.shadowColor = rgba(CYAN, 0.9);
  ctx.shadowBlur  = ts * 0.5;
  ctx.fillStyle   = COLORS.text;
  ctx.fillText(title, W / 2, H / 2 - ts * 0.5);

  var blink = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3));
  ctx.shadowBlur = 0;
  ctx.font       = ls + 'px ' + FONT;
  ctx.fillStyle  = rgba(CYAN, blink);
  lines.forEach(function(line, i) {
    ctx.fillText(line, W / 2, H / 2 + ls * (1.4 + i * 1.8));
  });
  ctx.restore();
}

function draw(now) {
  now = now || performance.now();
  var dt = FX.lastT ? Math.min(0.05, (now - FX.lastT) / 1000) : 0;
  FX.lastT = now;
  var t = now / 1000;

  updateFx(dt);

  var W = CELL * COLS;
  var H = CELL * ROWS;

  // Screen shake on death
  var ox = 0, oy = 0;
  if (FX.shake > 0) {
    ox = (Math.random() - 0.5) * FX.shake;
    oy = (Math.random() - 0.5) * FX.shake;
    FX.shake = Math.max(0, FX.shake - dt * CELL * 12);
  }

  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.translate(ox, oy);

  drawBackground(W, H);
  drawGrid(W, H, t);
  drawFood(t);
  drawSnake();
  drawParticles();
  drawHud(W);

  if (phase === 'idle') {
    drawOverlay('SNAKE', ['PRESS ← ↑ → ↓  OR SWIPE TO START'], t);
  } else if (phase === 'dead') {
    drawOverlay('GAME OVER', ['SCORE ' + score, 'TAP OR PRESS ARROW TO RESTART'], t);
  }
}

// Animate continuously (pulsing food, scanning light, particles)
function frame(now) {
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
