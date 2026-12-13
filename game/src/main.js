// Lantern Drift — game state, movement and input.
// Walk the bamboo maze by lantern light: WASD/arrows, or click a path to stroll there.

import { makeRng, generateMaze, findPath, distanceField, DIRS } from './maze.js';
import {
  VIEW, mazeGeometry, drawBackdrop, drawMaze, drawPlayer, drawFog, drawExitBeacon,
  drawHud, drawHintBar, drawTitleCard, drawWinCard,
} from './render.js';
import { pluck, chime, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

const LEVELS = [
  { name: 'Level 1 · Bamboo Gate 竹门', cols: 23, rows: 13, fireflies: 8 },
  { name: 'Level 2 · Stone Steps 石径', cols: 27, rows: 15, fireflies: 12 },
  { name: 'Level 3 · Cloud Terrace 云台', cols: 31, rows: 17, fireflies: 16 },
];

let game = null;

function newGame(levelIndex, seed) {
  const level = LEVELS[levelIndex % LEVELS.length];
  const rng = makeRng(seed);
  const maze = generateMaze(level.cols, level.rows, rng);
  const start = maze.at(0, level.rows - 1);
  const dist = distanceField(maze, start);
  // The pavilion sits at the farthest reachable cell from the start.
  let exit = start;
  let best = -1;
  for (const cell of maze.cells) {
    const d = dist.get(cell.y * maze.cols + cell.x) ?? 0;
    if (d > best) { best = d; exit = cell; }
  }
  // Fireflies: a third drift along the true path, the rest favour dead ends
  // and far corners, worth the detour.
  const solution = findPath(maze, start, exit);
  const fireflies = [];
  const onPath = Math.floor(level.fireflies / 3);
  for (let i = 0; i < onPath; i++) {
    const cell = solution[Math.floor(((i + 1) / (onPath + 1)) * (solution.length - 2)) + 1];
    if (cell && !fireflies.some((f) => f.x === cell.x && f.y === cell.y)) {
      fireflies.push({ x: cell.x, y: cell.y, taken: false, phase: rng() * Math.PI * 2 });
    }
  }
  const deadEnds = maze.cells.filter((c) => Object.values(c.walls).filter(Boolean).length === 3 && c !== start && c !== exit);
  const pool = [...deadEnds].sort(() => rng() - 0.5);
  for (const cell of pool) {
    if (fireflies.length >= level.fireflies) break;
    if (fireflies.some((f) => Math.abs(f.x - cell.x) + Math.abs(f.y - cell.y) < 4)) continue;
    fireflies.push({ x: cell.x, y: cell.y, taken: false, phase: rng() * Math.PI * 2 });
  }
  while (fireflies.length < level.fireflies) {
    const cell = maze.cells[Math.floor(rng() * maze.cells.length)];
    if (cell === start || cell === exit) continue;
    if (fireflies.some((f) => f.x === cell.x && f.y === cell.y)) continue;
    fireflies.push({ x: cell.x, y: cell.y, taken: false, phase: rng() * Math.PI * 2 });
  }
  game = {
    levelIndex, levelName: level.name, seed, maze, exit, fireflies,
    geo: mazeGeometry(level.cols, level.rows),
    player: { cell: start, px: start.x, py: start.y, tx: start.x, ty: start.y, moving: false },
    explored: new Set(), steps: 0, elapsed: 0, started: false, won: false,
    rating: '', pathQueue: [], held: new Set(),
  };
  revealAround(start);
  return game;
}

function revealAround(cell) {
  const radius = 3;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius + 2) continue;
      const c = game.maze.at(cell.x + dx, cell.y + dy);
      if (c) game.explored.add(c.y * game.maze.cols + c.x);
    }
  }
}

function tryStep(dir) {
  const { player, maze } = game;
  if (player.moving || game.won) return false;
  if (player.cell.walls[dir.wall]) return false;
  const next = maze.at(player.cell.x + dir.dx, player.cell.y + dir.dy);
  if (!next) return false;
  player.cell = next;
  player.tx = next.x;
  player.ty = next.y;
  player.moving = true;
  game.steps++;
  game.started = true;
  revealAround(next);
  pluck(game.steps);
  const fly = game.fireflies.find((f) => !f.taken && f.x === next.x && f.y === next.y);
  if (fly) { fly.taken = true; chime(); }
  if (next === game.exit) winRun();
  return true;
}

function winRun() {
  game.won = true;
  const taken = game.fireflies.filter((f) => f.taken).length;
  const share = taken / game.fireflies.length;
  game.rating = share === 1
    ? 'Every firefly gathered — a perfect lantern run. 满载萤火'
    : share >= 0.6
      ? 'The pavilion keeper bows to your light. 灯火可亲'
      : 'A quiet arrival; the mist keeps its secrets. 夜行有光';
  chime(true);
}

function update(dt) {
  if (!game) return;
  if (game.started && !game.won) game.elapsed += dt;
  const { player } = game;
  if (player.moving) {
    const speed = 7.5 * dt;
    const dx = player.tx - player.px;
    const dy = player.ty - player.py;
    const dist = Math.hypot(dx, dy);
    if (dist <= speed) {
      player.px = player.tx;
      player.py = player.ty;
      player.moving = false;
    } else {
      player.px += (dx / dist) * speed;
      player.py += (dy / dist) * speed;
    }
  }
  if (!player.moving && !game.won) {
    if (game.pathQueue.length > 0) {
      const nextCell = game.pathQueue[0];
      const dir = DIRS.find((d) => player.cell.x + d.dx === nextCell.x && player.cell.y + d.dy === nextCell.y);
      if (dir && tryStep(dir)) game.pathQueue.shift();
      else game.pathQueue = [];
    } else {
      for (const dir of DIRS) {
        if (game.held.has(dir.wall)) { tryStep(dir); break; }
      }
    }
  }
}

function draw(time) {
  drawBackdrop(ctx, time);
  drawMaze(ctx, game, time);
  drawPlayer(ctx, game, time);
  drawFog(ctx, game, time);
  drawExitBeacon(ctx, game, time);
  drawHud(ctx, game);
  drawHintBar(ctx, game);
  if (!game.started && !game.won) drawTitleCard(ctx, game, time);
  if (game.won) drawWinCard(ctx, game);
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw(now);
  requestAnimationFrame(frame);
}

// --- input: keyboard and mouse ---
const KEY_DIRS = {
  ArrowUp: DIRS[0], KeyW: DIRS[0],
  ArrowRight: DIRS[1], KeyD: DIRS[1],
  ArrowDown: DIRS[2], KeyS: DIRS[2],
  ArrowLeft: DIRS[3], KeyA: DIRS[3],
};
window.addEventListener('keydown', (event) => {
  if (KEY_DIRS[event.code]) {
    event.preventDefault();
    game.held.add(KEY_DIRS[event.code].wall);
    game.pathQueue = [];
    game.started = true;
  } else if (event.code === 'KeyR') {
    newGame(game.levelIndex, game.seed);
  } else if (event.code === 'KeyN') {
    newGame(game.levelIndex + 1, (Math.random() * 1e9) | 0);
  } else if (event.code === 'KeyM') {
    setMuted();
  } else {
    game.started = true;
  }
});
window.addEventListener('keyup', (event) => {
  if (KEY_DIRS[event.code]) game.held.delete(KEY_DIRS[event.code].wall);
});
canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW.width / rect.width;
  const scaleY = VIEW.height / rect.height;
  const mx = (event.clientX - rect.left) * scaleX;
  const my = (event.clientY - rect.top) * scaleY;
  const { geo, maze, player } = game;
  const cellX = Math.floor((mx - geo.x0) / geo.cell);
  const cellY = Math.floor((my - geo.y0) / geo.cell);
  const target = maze.at(cellX, cellY);
  game.started = true;
  if (target && target !== player.cell) {
    const path = findPath(maze, player.cell, target);
    if (path.length > 1) game.pathQueue = path.slice(1);
  }
});

// --- screenshot staging: ?shot=cover|start|mid|win&seed=N&level=N ---
// Walks the real game along its own shortest path to a chosen moment, then
// freezes the clock, so screenshots are honest renders of play.
function stageShot(kind, seed, levelIndex) {
  newGame(levelIndex, seed);
  if (kind === 'start') return;
  const path = findPath(game.maze, game.player.cell, game.exit);
  const fraction = kind === 'cover' ? 0.45 : kind === 'mid' ? 0.72 : 1;
  const stops = Math.max(1, Math.floor((path.length - 1) * fraction));
  for (let i = 1; i <= stops && i < path.length; i++) {
    const from = path[i - 1];
    const to = path[i];
    const dir = DIRS.find((d) => from.x + d.dx === to.x && from.y + d.dy === to.y);
    game.player.cell = from;
    game.player.px = from.x;
    game.player.py = from.y;
    game.player.moving = false;
    if (dir) tryStep(dir);
    game.player.px = game.player.tx;
    game.player.py = game.player.ty;
    game.player.moving = false;
  }
  game.elapsed = kind === 'cover' ? 47 : kind === 'mid' ? 83 : 96;
  game.started = true;
  if (kind === 'win' && !game.won) winRun();
}

const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 20261213);
const level = Number(params.get('level') ?? 1);
if (shot) stageShot(shot, seed, level);
else newGame(level, seed);
requestAnimationFrame(frame);
