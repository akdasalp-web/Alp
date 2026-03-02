'use strict';

// ── Canvas & palette ──────────────────────────────────────────────────────────
const canvas  = document.getElementById('game-canvas');
const ctx     = canvas.getContext('2d');

const COLS = 21;   // cells across
const ROWS = 15;   // cells down
const CELL = 8;    // px per cell

// Nokia Game Boy–style palette
const COLOR = {
  bg:       '#9bbc0f',  // lightest – background
  grid:     '#8bac0f',  // subtle grid lines
  snake:    '#0f380f',  // darkest – snake body
  snakeEye: '#9bbc0f',  // eye highlight
  food:     '#306230',  // medium dark – food
  border:   '#306230',  // border
};

// ── Game state ────────────────────────────────────────────────────────────────
let snake, dir, nextDir, food, score, highScore, level, speed, loopId, state;

const SPEED_BASE  = 220;   // ms per tick at level 1
const SPEED_MIN   = 60;    // fastest possible tick
const SCORE_LEVEL = 5;     // food needed per level-up

function initGame() {
  const midCol = Math.floor(COLS / 2);
  const midRow = Math.floor(ROWS / 2);

  snake   = [
    { x: midCol,     y: midRow },
    { x: midCol - 1, y: midRow },
    { x: midCol - 2, y: midRow },
  ];
  dir     = { x: 1, y: 0 };
  nextDir = { x: 1, y: 0 };
  score   = 0;
  level   = 1;
  speed   = SPEED_BASE;

  spawnFood();
  updateHUD();
}

// ── Food ──────────────────────────────────────────────────────────────────────
function spawnFood() {
  let pos;
  do {
    pos = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS),
    };
  } while (snake.some(s => s.x === pos.x && s.y === pos.y));
  food = pos;
}

// ── HUD ───────────────────────────────────────────────────────────────────────
function updateHUD() {
  document.getElementById('score').textContent = score;
  document.getElementById('level').textContent = level;
}

// ── Drawing ───────────────────────────────────────────────────────────────────
function draw() {
  // Background
  ctx.fillStyle = COLOR.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle grid
  ctx.strokeStyle = COLOR.grid;
  ctx.lineWidth   = 0.3;
  for (let c = 0; c <= COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * CELL, 0);
    ctx.lineTo(c * CELL, ROWS * CELL);
    ctx.stroke();
  }
  for (let r = 0; r <= ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * CELL);
    ctx.lineTo(COLS * CELL, r * CELL);
    ctx.stroke();
  }

  // Food – pixelated apple-like shape
  drawFood(food.x, food.y);

  // Snake
  snake.forEach((seg, i) => drawSnakeSeg(seg, i));
}

function drawFood(col, row) {
  const x = col * CELL;
  const y = row * CELL;
  ctx.fillStyle = COLOR.food;

  // Simple 6×6 blob with rounded corners (pixel style)
  const s = CELL - 2;
  const ox = x + 1;
  const oy = y + 1;

  ctx.fillRect(ox + 1, oy,     s - 2, s);
  ctx.fillRect(ox,     oy + 1, s,     s - 2);

  // Shine pixel
  ctx.fillStyle = COLOR.bg;
  ctx.fillRect(ox + 1, oy + 1, 2, 1);
}

function drawSnakeSeg(seg, index) {
  const x  = seg.x * CELL;
  const y  = seg.y * CELL;
  const s  = CELL - 1;

  ctx.fillStyle = COLOR.snake;
  // Body segments slightly smaller to show gaps
  if (index === 0) {
    // Head – full cell with rounded look
    ctx.fillRect(x, y, CELL, CELL);

    // Eyes (only if horizontal or vertical, pick side)
    ctx.fillStyle = COLOR.snakeEye;
    const eyeSize = 1;
    if (dir.x === 1) {              // moving right
      ctx.fillRect(x + 6, y + 2, eyeSize, eyeSize);
      ctx.fillRect(x + 6, y + 5, eyeSize, eyeSize);
    } else if (dir.x === -1) {      // moving left
      ctx.fillRect(x + 1, y + 2, eyeSize, eyeSize);
      ctx.fillRect(x + 1, y + 5, eyeSize, eyeSize);
    } else if (dir.y === -1) {      // moving up
      ctx.fillRect(x + 2, y + 1, eyeSize, eyeSize);
      ctx.fillRect(x + 5, y + 1, eyeSize, eyeSize);
    } else {                        // moving down
      ctx.fillRect(x + 2, y + 6, eyeSize, eyeSize);
      ctx.fillRect(x + 5, y + 6, eyeSize, eyeSize);
    }
  } else {
    ctx.fillRect(x + 1, y + 1, s - 1, s - 1);
  }
}

// ── Game loop ─────────────────────────────────────────────────────────────────
function tick() {
  dir = { ...nextDir };

  const head = {
    x: (snake[0].x + dir.x + COLS) % COLS,
    y: (snake[0].y + dir.y + ROWS) % ROWS,
  };

  // Self-collision
  if (snake.some(s => s.x === head.x && s.y === head.y)) {
    endGame();
    return;
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score++;
    // Level up every SCORE_LEVEL points
    const newLevel = Math.floor(score / SCORE_LEVEL) + 1;
    if (newLevel !== level) {
      level = newLevel;
      speed = Math.max(SPEED_MIN, SPEED_BASE - (level - 1) * 20);
      restartLoop();
    }
    updateHUD();
    spawnFood();
  } else {
    snake.pop();
  }

  draw();
}

function startLoop() {
  if (loopId) clearInterval(loopId);
  loopId = setInterval(tick, speed);
}

function restartLoop() {
  clearInterval(loopId);
  loopId = setInterval(tick, speed);
}

// ── State machine ─────────────────────────────────────────────────────────────
function showScreen(id) {
  document.querySelectorAll('.overlay-screen').forEach(el => el.classList.add('hidden'));
  if (id) document.getElementById(id).classList.remove('hidden');
}

function startGame() {
  clearInterval(loopId);
  initGame();
  showScreen(null);
  draw();
  startLoop();
  state = 'playing';
}

function endGame() {
  clearInterval(loopId);
  state = 'over';

  if (score > highScore) highScore = score;

  document.getElementById('final-score').textContent    = score;
  document.getElementById('high-score-display').textContent = highScore;
  showScreen('game-over-screen');
}

// ── Input ─────────────────────────────────────────────────────────────────────
const DIR_MAP = {
  ArrowUp:    { x:  0, y: -1 },
  ArrowDown:  { x:  0, y:  1 },
  ArrowLeft:  { x: -1, y:  0 },
  ArrowRight: { x:  1, y:  0 },
  w: { x:  0, y: -1 },
  s: { x:  0, y:  1 },
  a: { x: -1, y:  0 },
  d: { x:  1, y:  0 },
};

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') {
    if (state !== 'playing') { startGame(); return; }
  }

  const d = DIR_MAP[e.key];
  if (!d) return;

  // Prevent reversing
  if (d.x !== 0 && d.x === -dir.x) return;
  if (d.y !== 0 && d.y === -dir.y) return;

  nextDir = d;

  // Prevent page scrolling on arrow keys
  if (e.key.startsWith('Arrow')) e.preventDefault();
});

// D-pad touch/click support
document.querySelectorAll('[data-dir]').forEach(btn => {
  const handler = () => {
    if (state !== 'playing') { startGame(); return; }
    const map = { UP: DIR_MAP.ArrowUp, DOWN: DIR_MAP.ArrowDown, LEFT: DIR_MAP.ArrowLeft, RIGHT: DIR_MAP.ArrowRight };
    const d = map[btn.dataset.dir];
    if (!d) return;
    if (d.x !== 0 && d.x === -dir.x) return;
    if (d.y !== 0 && d.y === -dir.y) return;
    nextDir = d;
  };
  btn.addEventListener('click',      handler);
  btn.addEventListener('touchstart', e => { e.preventDefault(); handler(); }, { passive: false });
});

// ── Boot ──────────────────────────────────────────────────────────────────────
highScore = 0;
state     = 'start';
showScreen('start-screen');

// Draw a static snake on the start screen for flavor
(function drawStartSnake() {
  ctx.fillStyle = COLOR.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Draw a short decorative snake
  const deco = [
    { x: 12, y: 7 }, { x: 11, y: 7 }, { x: 10, y: 7 },
    { x: 9,  y: 7 }, { x: 8,  y: 7 }, { x: 7,  y: 7 },
  ];
  const savedDir = { x: 1, y: 0 };
  deco.forEach((seg, i) => {
    const x = seg.x * CELL;
    const y = seg.y * CELL;
    ctx.fillStyle = COLOR.snake;
    if (i === 0) {
      ctx.fillRect(x, y, CELL, CELL);
      ctx.fillStyle = COLOR.snakeEye;
      ctx.fillRect(x + 6, y + 2, 1, 1);
      ctx.fillRect(x + 6, y + 5, 1, 1);
    } else {
      ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
    }
  });

  // Draw a food dot
  drawFood(5, 7);
}());
