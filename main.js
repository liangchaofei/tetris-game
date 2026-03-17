// ============================================================
//  俄罗斯方块 - Tetris
// ============================================================

// ===== 常量 =====
const COLS = 10;
const ROWS = 20;
const BLOCK = 30;          // 每格像素
const NEXT_BLOCK = 24;     // 预览格像素

// 得分规则（消行数 → 分数）
const SCORE_TABLE = [0, 100, 300, 500, 800];
const LINES_PER_LEVEL = 10;
const BASE_SPEED = 800;    // ms
const MIN_SPEED = 80;

// ===== 方块定义 =====
// 每种方块：颜色 + 4种旋转状态
const PIECES = [
  // I
  {
    color: '#22d3ee',
    shadow: 'rgba(34,211,238,0.3)',
    shapes: [
      [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
      [[0,0,1,0],[0,0,1,0],[0,0,1,0],[0,0,1,0]],
      [[0,0,0,0],[0,0,0,0],[1,1,1,1],[0,0,0,0]],
      [[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]],
    ],
  },
  // O
  {
    color: '#fbbf24',
    shadow: 'rgba(251,191,36,0.3)',
    shapes: [
      [[1,1],[1,1]],
      [[1,1],[1,1]],
      [[1,1],[1,1]],
      [[1,1],[1,1]],
    ],
  },
  // T
  {
    color: '#a78bfa',
    shadow: 'rgba(167,139,250,0.3)',
    shapes: [
      [[0,1,0],[1,1,1],[0,0,0]],
      [[0,1,0],[0,1,1],[0,1,0]],
      [[0,0,0],[1,1,1],[0,1,0]],
      [[0,1,0],[1,1,0],[0,1,0]],
    ],
  },
  // S
  {
    color: '#4ade80',
    shadow: 'rgba(74,222,128,0.3)',
    shapes: [
      [[0,1,1],[1,1,0],[0,0,0]],
      [[0,1,0],[0,1,1],[0,0,1]],
      [[0,0,0],[0,1,1],[1,1,0]],
      [[1,0,0],[1,1,0],[0,1,0]],
    ],
  },
  // Z
  {
    color: '#f87171',
    shadow: 'rgba(248,113,113,0.3)',
    shapes: [
      [[1,1,0],[0,1,1],[0,0,0]],
      [[0,0,1],[0,1,1],[0,1,0]],
      [[0,0,0],[1,1,0],[0,1,1]],
      [[0,1,0],[1,1,0],[1,0,0]],
    ],
  },
  // J
  {
    color: '#60a5fa',
    shadow: 'rgba(96,165,250,0.3)',
    shapes: [
      [[1,0,0],[1,1,1],[0,0,0]],
      [[0,1,1],[0,1,0],[0,1,0]],
      [[0,0,0],[1,1,1],[0,0,1]],
      [[0,1,0],[0,1,0],[1,1,0]],
    ],
  },
  // L
  {
    color: '#fb923c',
    shadow: 'rgba(251,146,60,0.3)',
    shapes: [
      [[0,0,1],[1,1,1],[0,0,0]],
      [[0,1,0],[0,1,0],[0,1,1]],
      [[0,0,0],[1,1,1],[1,0,0]],
      [[1,1,0],[0,1,0],[0,1,0]],
    ],
  },
];

// ===== DOM =====
const canvas    = document.getElementById('gameCanvas');
const ctx       = canvas.getContext('2d');
const nextCvs   = document.getElementById('nextCanvas');
const nextCtx   = nextCvs.getContext('2d');
const overlay   = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayMsg   = document.getElementById('overlayMsg');
const overlayIcon  = document.getElementById('overlayIcon');
const startBtn  = document.getElementById('startBtn');
const scoreEl   = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const levelEl   = document.getElementById('level');
const linesEl   = document.getElementById('lines');

// ===== 状态 =====
let board = [];
let current = null;   // { piece, rotation, x, y }
let nextPiece = null;
let score = 0;
let highScore = parseInt(localStorage.getItem('tetrisHighScore') || '0');
let level = 1;
let lines = 0;
let gameState = 'idle'; // idle | running | paused | over
let animId = null;
let lastDrop = 0;
let softDrop = false;

highScoreEl.textContent = highScore;

// ===== 初始化 =====
function initBoard() {
  board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function randomPiece() {
  const idx = Math.floor(Math.random() * PIECES.length);
  return { idx, rotation: 0 };
}

function spawnPiece() {
  const p = nextPiece || randomPiece();
  nextPiece = randomPiece();
  const shape = PIECES[p.idx].shapes[p.rotation];
  const startX = Math.floor((COLS - shape[0].length) / 2);
  current = { ...p, x: startX, y: 0 };
  if (collides(current)) {
    endGame();
  }
  drawNext();
}

function startGame() {
  initBoard();
  score = 0; level = 1; lines = 0;
  scoreEl.textContent = 0;
  levelEl.textContent = 1;
  linesEl.textContent = 0;
  nextPiece = randomPiece();
  spawnPiece();
  gameState = 'running';
  lastDrop = performance.now();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

// ===== 碰撞检测 =====
function collides(p, dx = 0, dy = 0, rot = p.rotation) {
  const shape = PIECES[p.idx].shapes[rot];
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = p.x + c + dx;
      const ny = p.y + r + dy;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

// ===== 操作 =====
function moveLeft()  { if (!collides(current, -1, 0)) current.x--; }
function moveRight() { if (!collides(current,  1, 0)) current.x++; }

function rotate() {
  const nextRot = (current.rotation + 1) % 4;
  // Wall kick: 尝试偏移 0, -1, +1, -2, +2
  for (const kick of [0, -1, 1, -2, 2]) {
    if (!collides(current, kick, 0, nextRot)) {
      current.x += kick;
      current.rotation = nextRot;
      return;
    }
  }
}

function hardDrop() {
  while (!collides(current, 0, 1)) {
    current.y++;
    score += 2;
  }
  lock();
}

function lock() {
  const shape = PIECES[current.idx].shapes[current.rotation];
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const ny = current.y + r;
      if (ny < 0) { endGame(); return; }
      board[ny][current.x + c] = PIECES[current.idx].color;
    }
  }
  clearLines();
  spawnPiece();
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(c => c !== null)) {
      board.splice(r, 1);
      board.unshift(Array(COLS).fill(null));
      cleared++;
      r++; // 重新检查同一行
    }
  }
  if (cleared > 0) {
    const gained = SCORE_TABLE[cleared] * level;
    score += gained;
    lines += cleared;
    level = Math.floor(lines / LINES_PER_LEVEL) + 1;
    scoreEl.textContent = score;
    levelEl.textContent = level;
    linesEl.textContent = lines;
    if (score > highScore) {
      highScore = score;
      highScoreEl.textContent = highScore;
      localStorage.setItem('tetrisHighScore', highScore);
    }
  }
}

function getSpeed() {
  return Math.max(MIN_SPEED, BASE_SPEED - (level - 1) * 70);
}

// ===== 游戏结束 =====
function endGame() {
  gameState = 'over';
  cancelAnimationFrame(animId);
  overlayIcon.textContent = '💀';
  overlayTitle.textContent = '游戏结束';
  overlayMsg.innerHTML = `得分: <strong style="color:#a78bfa">${score}</strong><br>最高分: <strong style="color:#fbbf24">${highScore}</strong><br>等级: ${level} · 消行: ${lines}`;
  startBtn.textContent = '再来一局';
  overlay.classList.remove('hidden');
}

// ===== 幽灵方块（落点预览）=====
function getGhostY() {
  let gy = current.y;
  while (!collides(current, 0, gy - current.y + 1)) gy++;
  return gy;
}

// ===== 绘制 =====
function drawBlock(ctx, x, y, color, size = BLOCK, alpha = 1) {
  const pad = 1;
  const s = size - pad * 2;
  ctx.globalAlpha = alpha;

  // 主体
  ctx.fillStyle = color;
  roundRect(ctx, x + pad, y + pad, s, s, 4);
  ctx.fill();

  // 高光
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, x + pad + 2, y + pad + 2, s * 0.5, s * 0.3, 2);
  ctx.fill();

  // 暗边
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, x + pad, y + pad + s * 0.7, s, s * 0.3, 2);
  ctx.fill();

  ctx.globalAlpha = 1;
}

function drawBoard() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c]) {
        drawBlock(ctx, c * BLOCK, r * BLOCK, board[r][c]);
      }
    }
  }
}

function drawCurrent() {
  if (!current) return;
  const piece = PIECES[current.idx];
  const shape = piece.shapes[current.rotation];

  // 幽灵
  const gy = getGhostY();
  if (gy !== current.y) {
    shape.forEach((row, r) => {
      row.forEach((v, c) => {
        if (v) drawBlock(ctx, (current.x + c) * BLOCK, (gy + r) * BLOCK, piece.color, BLOCK, 0.2);
      });
    });
  }

  // 实体
  shape.forEach((row, r) => {
    row.forEach((v, c) => {
      if (v) drawBlock(ctx, (current.x + c) * BLOCK, (current.y + r) * BLOCK, piece.color);
    });
  });
}

function drawGrid() {
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 0.5;
  for (let c = 0; c <= COLS; c++) {
    ctx.beginPath(); ctx.moveTo(c * BLOCK, 0); ctx.lineTo(c * BLOCK, ROWS * BLOCK); ctx.stroke();
  }
  for (let r = 0; r <= ROWS; r++) {
    ctx.beginPath(); ctx.moveTo(0, r * BLOCK); ctx.lineTo(COLS * BLOCK, r * BLOCK); ctx.stroke();
  }
}

function drawNext() {
  nextCtx.clearRect(0, 0, 120, 120);
  if (!nextPiece) return;
  const piece = PIECES[nextPiece.idx];
  const shape = piece.shapes[0];
  const rows = shape.length, cols = shape[0].length;
  const ox = Math.floor((120 - cols * NEXT_BLOCK) / 2);
  const oy = Math.floor((120 - rows * NEXT_BLOCK) / 2);
  shape.forEach((row, r) => {
    row.forEach((v, c) => {
      if (v) drawBlock(nextCtx, ox + c * NEXT_BLOCK, oy + r * NEXT_BLOCK, piece.color, NEXT_BLOCK);
    });
  });
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  drawBoard();
  if (current) drawCurrent();
}

// ===== 游戏循环 =====
function loop(ts) {
  if (gameState !== 'running') return;
  const speed = softDrop ? Math.min(getSpeed(), 50) : getSpeed();
  if (ts - lastDrop >= speed) {
    lastDrop = ts;
    if (!collides(current, 0, 1)) {
      current.y++;
      if (softDrop) score += 1, scoreEl.textContent = score;
    } else {
      lock();
    }
  }
  render();
  animId = requestAnimationFrame(loop);
}

// ===== 键盘控制 =====
const keyState = {};
document.addEventListener('keydown', e => {
  if (keyState[e.code]) return;
  keyState[e.code] = true;

  if (gameState === 'running') {
    switch (e.code) {
      case 'ArrowLeft':  e.preventDefault(); moveLeft(); break;
      case 'ArrowRight': e.preventDefault(); moveRight(); break;
      case 'ArrowUp':    e.preventDefault(); rotate(); break;
      case 'ArrowDown':  e.preventDefault(); softDrop = true; break;
      case 'Space':      e.preventDefault(); hardDrop(); break;
    }
  }
  if (e.code === 'KeyP') togglePause();
  if (e.code === 'KeyR') startGame();
});

document.addEventListener('keyup', e => {
  keyState[e.code] = false;
  if (e.code === 'ArrowDown') softDrop = false;
});

// ===== 暂停 =====
function togglePause() {
  if (gameState === 'running') {
    gameState = 'paused';
    cancelAnimationFrame(animId);
    overlayIcon.textContent = '⏸';
    overlayTitle.textContent = '已暂停';
    overlayMsg.textContent = '按 P 继续游戏';
    startBtn.textContent = '继续游戏';
    overlay.classList.remove('hidden');
  } else if (gameState === 'paused') {
    gameState = 'running';
    overlay.classList.add('hidden');
    lastDrop = performance.now();
    animId = requestAnimationFrame(loop);
  }
}

// ===== 按钮事件 =====
startBtn.addEventListener('click', () => {
  if (gameState === 'paused') togglePause();
  else startGame();
});

// ===== 移动端控制 =====
document.getElementById('mLeft').addEventListener('click', () => { if (gameState==='running') moveLeft(); });
document.getElementById('mRight').addEventListener('click', () => { if (gameState==='running') moveRight(); });
document.getElementById('mRotate').addEventListener('click', () => { if (gameState==='running') rotate(); });
document.getElementById('mDrop').addEventListener('click', () => { if (gameState==='running') hardDrop(); });
document.getElementById('mDown').addEventListener('mousedown', () => softDrop = true);
document.getElementById('mDown').addEventListener('mouseup', () => softDrop = false);
document.getElementById('mDown').addEventListener('touchstart', e => { e.preventDefault(); softDrop = true; });
document.getElementById('mDown').addEventListener('touchend', () => softDrop = false);

// ===== 工具函数 =====
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// ===== 初始渲染 =====
initBoard();
render();
