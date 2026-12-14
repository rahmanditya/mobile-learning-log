// input.js — keyboard, touch/swipe, and click input
// canvas is defined in render.js (loaded before this file)
// dir, nextDir, phase, start are defined in game.js (loaded after this file)

// ── Shared turn logic ─────────────────────────────────────────────────────

function turn(action) {
  if (action === 'left'  && dir.x === 0) nextDir = { x: -1, y:  0 };
  if (action === 'right' && dir.x === 0) nextDir = { x:  1, y:  0 };
  if (action === 'up'    && dir.y === 0) nextDir = { x:  0, y: -1 };
  if (action === 'down'  && dir.y === 0) nextDir = { x:  0, y:  1 };
}

// ── Keyboard (arrows + WASD) ──────────────────────────────────────────────

var KEY_MAP = {
  ArrowLeft: 'left', ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down',
  a: 'left', w: 'up', d: 'right', s: 'down',
  A: 'left', W: 'up', D: 'right', S: 'down'
};

document.addEventListener('keydown', function(e) {
  if (e.key === ' ' || e.key === 'Enter') {
    if (phase !== 'running') { e.preventDefault(); start(); }
    return;
  }

  var action = KEY_MAP[e.key];
  if (!action) return;
  e.preventDefault();

  if (phase !== 'running') { start(); return; }
  turn(action);
});

// ── Touch / swipe ─────────────────────────────────────────────────────────

var touchStart = null;

canvas.addEventListener('touchstart', function(e) {
  e.preventDefault();
  var t = e.touches[0];
  touchStart = { x: t.clientX, y: t.clientY };
}, { passive: false });

canvas.addEventListener('touchend', function(e) {
  e.preventDefault();
  if (!touchStart) return;

  var t  = e.changedTouches[0];
  var dx = t.clientX - touchStart.x;
  var dy = t.clientY - touchStart.y;
  touchStart = null;

  if (phase !== 'running') { start(); return; }

  // Ignore taps — require a real swipe
  if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;

  if (Math.abs(dx) > Math.abs(dy)) {
    turn(dx > 0 ? 'right' : 'left');
  } else {
    turn(dy > 0 ? 'down' : 'up');
  }
}, { passive: false });

// ── Mouse click (desktop start / restart) ─────────────────────────────────

canvas.addEventListener('click', function() {
  if (phase !== 'running') start();
});
