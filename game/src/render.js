// All drawing for Lantern Drift: bamboo-mist maze, lantern light, HUD and minimap.
// The whole game is one 1280x800 canvas so a screenshot shows the complete run.

export const VIEW = { width: 1280, height: 800, hudHeight: 104 };
export const PALETTE = {
  night: '#0a1120', deepTeal: '#10233a', stone: '#2b3d55', stoneLight: '#38506e',
  bamboo: '#2e7d5b', bambooDark: '#1d5c40', bambooPale: '#57a773',
  gold: '#f5c451', goldSoft: '#ffe3a3', lantern: '#ffb84d',
  ink: '#eaf2ff', muted: '#9db4d0', pavilion: '#e2574c',
};

export function mazeGeometry(cols, rows) {
  const cell = Math.floor(Math.min((VIEW.width - 72) / cols, (VIEW.height - VIEW.hudHeight - 36) / rows));
  const width = cell * cols;
  const height = cell * rows;
  return { cell, x0: Math.floor((VIEW.width - width) / 2), y0: VIEW.hudHeight + Math.floor((VIEW.height - VIEW.hudHeight - height) / 2), width, height };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#0d1830');
  sky.addColorStop(0.55, '#0a1428');
  sky.addColorStop(1, '#060d1a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // A pale moon and drifting mist bands behind the maze.
  const moon = ctx.createRadialGradient(1120, 66, 6, 1120, 66, 90);
  moon.addColorStop(0, 'rgba(255,244,214,0.95)');
  moon.addColorStop(0.25, 'rgba(255,238,196,0.35)');
  moon.addColorStop(1, 'rgba(255,238,196,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(1000, 0, 240, 180);
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.arc(1120, 66, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(160,190,225,0.055)';
  for (let i = 0; i < 5; i++) {
    const y = 150 + i * 135 + Math.sin(time / 2600 + i * 1.7) * 9;
    ctx.beginPath();
    ctx.ellipse(640 + Math.sin(time / 3400 + i) * 60, y, 760, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStoneTile(ctx, x, y, size, shade) {
  ctx.fillStyle = shade;
  roundRect(ctx, x + 1.5, y + 1.5, size - 3, size - 3, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,18,32,0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  roundRect(ctx, x + 5, y + 4, size - 10, size * 0.34, 6);
  ctx.fill();
}

function drawBambooWall(ctx, x, y, length, horizontal, seed) {
  // A hedge of bamboo stalks standing in for a maze wall.
  const stalks = Math.max(3, Math.round(length / 11));
  for (let i = 0; i < stalks; i++) {
    const t = (i + 0.5) / stalks;
    const wobble = Math.sin(seed * 12.9898 + i * 78.233) * 2.2;
    const sx = horizontal ? x + t * length : x + wobble;
    const sy = horizontal ? y + wobble : y + t * length;
    const h = 15 + ((Math.sin(seed * 3.7 + i * 5.3) + 1) / 2) * 9;
    const grad = ctx.createLinearGradient(sx - 3, sy, sx + 3, sy);
    grad.addColorStop(0, PALETTE.bambooDark);
    grad.addColorStop(0.5, PALETTE.bambooPale);
    grad.addColorStop(1, PALETTE.bambooDark);
    ctx.fillStyle = grad;
    roundRect(ctx, sx - 3.6, sy - h / 2, 7.2, h, 3.4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(8,30,20,0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx - 3, sy - h / 6); ctx.lineTo(sx + 3, sy - h / 6);
    ctx.moveTo(sx - 3, sy + h / 6); ctx.lineTo(sx + 3, sy + h / 6);
    ctx.stroke();
    // Two leaves per stalk.
    ctx.strokeStyle = 'rgba(87,167,115,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx, sy - h / 2);
    ctx.quadraticCurveTo(sx + 7, sy - h / 2 - 4, sx + 11, sy - h / 2 + 2);
    ctx.moveTo(sx, sy - h / 2 + 3);
    ctx.quadraticCurveTo(sx - 7, sy - h / 2 - 1, sx - 11, sy - h / 2 + 5);
    ctx.stroke();
  }
}

export function drawMaze(ctx, game, time) {
  const { maze, geo, explored } = game;
  // Ground slab under the whole maze.
  ctx.fillStyle = 'rgba(13,28,48,0.92)';
  roundRect(ctx, geo.x0 - 14, geo.y0 - 14, geo.width + 28, geo.height + 28, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,160,210,0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  for (const cell of maze.cells) {
    const x = geo.x0 + cell.x * geo.cell;
    const y = geo.y0 + cell.y * geo.cell;
    const seen = explored.has(cell.y * maze.cols + cell.x);
    const checker = (cell.x + cell.y) % 2 === 0;
    drawStoneTile(ctx, x, y, geo.cell, seen ? (checker ? '#3a5478' : '#46648c') : (checker ? '#243a58' : '#2a4466'));
  }
  // Fireflies waiting to be gathered.
  for (const fly of game.fireflies) {
    if (fly.taken) continue;
    const cx = geo.x0 + (fly.x + 0.5) * geo.cell;
    const cy = geo.y0 + (fly.y + 0.5) * geo.cell + Math.sin(time / 420 + fly.phase) * 3;
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 17);
    glow.addColorStop(0, 'rgba(255,236,160,0.95)');
    glow.addColorStop(0.35, 'rgba(255,205,90,0.4)');
    glow.addColorStop(1, 'rgba(255,205,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 17, cy - 17, 34, 34);
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  drawPavilion(ctx, game, time);
  // Walls last so the bamboo stands over the path edges.
  for (const cell of maze.cells) {
    const x = geo.x0 + cell.x * geo.cell;
    const y = geo.y0 + cell.y * geo.cell;
    const seed = cell.x * 31 + cell.y * 57;
    if (cell.walls.n) drawBambooWall(ctx, x, y, geo.cell, true, seed + 1);
    if (cell.walls.w) drawBambooWall(ctx, x, y, geo.cell, false, seed + 2);
    if (cell.x === maze.cols - 1 && cell.walls.e) drawBambooWall(ctx, x + geo.cell, y, geo.cell, false, seed + 3);
    if (cell.y === maze.rows - 1 && cell.walls.s) drawBambooWall(ctx, x, y + geo.cell, geo.cell, true, seed + 4);
  }
}

function drawPavilion(ctx, game, time) {
  const { geo, exit } = game;
  const cx = geo.x0 + (exit.x + 0.5) * geo.cell;
  const cy = geo.y0 + (exit.y + 0.5) * geo.cell;
  const pulse = 0.75 + Math.sin(time / 480) * 0.25;
  // Beacon of warm light so the way out is worth finding.
  const beam = ctx.createRadialGradient(cx, cy, 4, cx, cy, geo.cell * 2.5);
  beam.addColorStop(0, `rgba(255,205,100,${0.5 * pulse})`);
  beam.addColorStop(1, 'rgba(255,205,100,0)');
  ctx.fillStyle = beam;
  ctx.fillRect(cx - geo.cell * 2.5, cy - geo.cell * 2.5, geo.cell * 5, geo.cell * 5);
  ctx.strokeStyle = `rgba(245,196,81,${0.75 * pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, geo.cell * 0.44, 0, Math.PI * 2); ctx.stroke();
  // Little pavilion: red pillars, tiled roof, gold finial.
  const s = geo.cell / 44;
  ctx.fillStyle = PALETTE.pavilion;
  ctx.fillRect(cx - 11 * s, cy - 2 * s, 3.4 * s, 15 * s);
  ctx.fillRect(cx + 7.6 * s, cy - 2 * s, 3.4 * s, 15 * s);
  ctx.fillStyle = '#8a3b34';
  ctx.fillRect(cx - 13 * s, cy + 12 * s, 26 * s, 3 * s);
  ctx.fillStyle = '#31435f';
  ctx.beginPath();
  ctx.moveTo(cx - 17 * s, cy - 3 * s);
  ctx.quadraticCurveTo(cx, cy - 17 * s, cx + 17 * s, cy - 3 * s);
  ctx.quadraticCurveTo(cx, cy - 8 * s, cx - 17 * s, cy - 3 * s);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(cx - 17 * s, cy - 3 * s);
  ctx.quadraticCurveTo(cx, cy - 17 * s, cx + 17 * s, cy - 3 * s);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(cx, cy - 15 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = `bold ${Math.round(13 * s)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', cx, cy + 26 * s);
}

// The pavilion's beacon pierces the mist, drawn over the fog.
export function drawExitBeacon(ctx, game, time) {
  const { geo, exit } = game;
  const cx = geo.x0 + (exit.x + 0.5) * geo.cell;
  const cy = geo.y0 + (exit.y + 0.5) * geo.cell;
  const pulse = 0.7 + Math.sin(time / 480) * 0.3;
  const beam = ctx.createRadialGradient(cx, cy, 2, cx, cy, geo.cell * 1.9);
  beam.addColorStop(0, `rgba(255,214,120,${0.55 * pulse})`);
  beam.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = beam;
  ctx.fillRect(cx - geo.cell * 1.9, cy - geo.cell * 1.9, geo.cell * 3.8, geo.cell * 3.8);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 ${Math.round(geo.cell * 0.34)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('亭', cx, cy + geo.cell * 0.13);
}

export function drawPlayer(ctx, game, time) {
  const { geo, player } = game;
  const cx = geo.x0 + (player.px + 0.5) * geo.cell;
  const cy = geo.y0 + (player.py + 0.5) * geo.cell;
  const bob = Math.sin(time / 300) * 1.6;
  const s = geo.cell / 34;
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 15 * s, 11 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Robe.
  const robe = ctx.createLinearGradient(cx, cy - 16 * s, cx, cy + 16 * s);
  robe.addColorStop(0, '#f2e7d3');
  robe.addColorStop(1, '#c9b18c');
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 15 * s + bob);
  ctx.quadraticCurveTo(cx + 11 * s, cy + 2 * s, cx + 9 * s, cy + 15 * s);
  ctx.lineTo(cx - 9 * s, cy + 15 * s);
  ctx.quadraticCurveTo(cx - 11 * s, cy + 2 * s, cx, cy - 15 * s + bob);
  ctx.fill();
  // Sash and collar in teal.
  ctx.strokeStyle = '#1f7a6d';
  ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(cx - 8 * s, cy + 3 * s); ctx.lineTo(cx + 8 * s, cy + 3 * s); ctx.stroke();
  ctx.strokeStyle = '#2a9d8f';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(cx - 5 * s, cy - 13 * s + bob); ctx.lineTo(cx, cy - 6 * s + bob); ctx.lineTo(cx + 5 * s, cy - 13 * s + bob);
  ctx.stroke();
  // Head with topknot.
  ctx.fillStyle = '#f6d7b8';
  ctx.beginPath(); ctx.arc(cx, cy - 19 * s + bob, 6.4 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#26303e';
  ctx.beginPath(); ctx.arc(cx, cy - 23 * s + bob, 4.6 * s, Math.PI, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy - 27 * s + bob, 2.4 * s, 0, Math.PI * 2); ctx.fill();
  // The lantern on its stick, swinging gently.
  const swing = Math.sin(time / 520) * 3;
  const lx = cx + 15 * s + swing;
  const ly = cy - 4 * s + bob;
  ctx.strokeStyle = '#7a5a35';
  ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(cx + 5 * s, cy - 8 * s + bob); ctx.lineTo(lx, ly - 9 * s); ctx.stroke();
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 30 * s);
  glow.addColorStop(0, 'rgba(255,214,130,0.85)');
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 30 * s, ly - 30 * s, 60 * s, 60 * s);
  ctx.fillStyle = '#ffd98a';
  roundRect(ctx, lx - 5.5 * s, ly - 8 * s, 11 * s, 16 * s, 5 * s);
  ctx.fill();
  ctx.strokeStyle = '#a86f2c';
  ctx.lineWidth = 1.2 * s;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lx - 5.5 * s, ly - 2.5 * s); ctx.lineTo(lx + 5.5 * s, ly - 2.5 * s);
  ctx.moveTo(lx - 5.5 * s, ly + 3 * s); ctx.lineTo(lx + 5.5 * s, ly + 3 * s);
  ctx.stroke();
  ctx.fillStyle = PALETTE.pavilion;
  ctx.fillRect(lx - 1 * s, ly + 8 * s, 2 * s, 6 * s);
}

// Darkness with a lantern-lit clearing; explored ground stays faintly visible.
export function drawFog(ctx, game, time) {
  const { geo, player, maze, explored } = game;
  const cx = geo.x0 + (player.px + 0.5) * geo.cell;
  const cy = geo.y0 + (player.py + 0.5) * geo.cell;
  ctx.save();
  ctx.beginPath();
  ctx.rect(geo.x0 - 14, geo.y0 - 14, geo.width + 28, geo.height + 28);
  ctx.clip();
  // Unexplored cells sink into the mist.
  ctx.fillStyle = 'rgba(5,10,22,0.42)';
  for (const cell of maze.cells) {
    if (!explored.has(cell.y * maze.cols + cell.x)) {
      ctx.fillRect(geo.x0 + cell.x * geo.cell - 1, geo.y0 + cell.y * geo.cell - 1, geo.cell + 2, geo.cell + 2);
    }
  }
  const flicker = 1 + Math.sin(time / 340) * 0.03 + Math.sin(time / 97) * 0.015;
  const radius = geo.cell * 5.4 * flicker;
  const dark = ctx.createRadialGradient(cx, cy, radius * 0.32, cx, cy, radius);
  dark.addColorStop(0, 'rgba(4,8,18,0)');
  dark.addColorStop(0.62, 'rgba(4,8,18,0.16)');
  dark.addColorStop(1, 'rgba(4,8,18,0.52)');
  ctx.fillStyle = dark;
  ctx.fillRect(geo.x0 - 14, geo.y0 - 14, geo.width + 28, geo.height + 28);
  // Warm lantern tint inside the clearing.
  const warm = ctx.createRadialGradient(cx, cy, 8, cx, cy, radius * 0.72);
  warm.addColorStop(0, 'rgba(255,190,95,0.20)');
  warm.addColorStop(1, 'rgba(255,190,95,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.restore();
}

function statPill(ctx, x, y, label, value, accent) {
  ctx.fillStyle = 'rgba(16,32,56,0.88)';
  roundRect(ctx, x, y, 148, 52, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(130,170,220,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 14, y + 20);
  ctx.fillStyle = accent;
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(value, x + 14, y + 44);
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function drawHud(ctx, game) {
  ctx.fillStyle = 'rgba(8,15,30,0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
  ctx.strokeStyle = 'rgba(130,170,220,0.25)';
  ctx.beginPath(); ctx.moveTo(0, VIEW.hudHeight); ctx.lineTo(VIEW.width, VIEW.hudHeight); ctx.stroke();
  // Title block.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.goldSoft;
  ctx.font = '700 34px Georgia, "Times New Roman", serif';
  ctx.fillText('Lantern Drift', 36, 48);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '15px Georgia, serif';
  ctx.fillText('引灯 · carry the light through the bamboo mist to the pavilion', 38, 76);
  // Run counters: timed and counted, always on screen.
  const taken = game.fireflies.filter((f) => f.taken).length;
  statPill(ctx, 452, 24, 'TIME', formatTime(game.elapsed), PALETTE.ink);
  statPill(ctx, 616, 24, 'STEPS', String(game.steps), PALETTE.ink);
  statPill(ctx, 780, 24, 'FIREFLIES', `${taken} / ${game.fireflies.length}`, PALETTE.gold);
  drawMinimap(ctx, game);
}

export function drawMinimap(ctx, game) {
  const { maze, explored, player, exit } = game;
  const panelW = 268;
  const panelH = 84;
  const x = VIEW.width - panelW - 28;
  const y = 12;
  ctx.fillStyle = 'rgba(10,20,38,0.92)';
  roundRect(ctx, x, y, panelW, panelH, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245,196,81,0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MAP · fills as you explore', x + 12, y + 16);
  const mapX = x + 12;
  const mapY = y + 22;
  const mapW = panelW - 24;
  const mapH = panelH - 30;
  const cw = mapW / maze.cols;
  const ch = mapH / maze.rows;
  for (const cell of maze.cells) {
    const seen = explored.has(cell.y * maze.cols + cell.x);
    ctx.fillStyle = seen ? '#3d6b8f' : 'rgba(70,95,130,0.16)';
    ctx.fillRect(mapX + cell.x * cw + 0.5, mapY + cell.y * ch + 0.5, cw - 1, ch - 1);
  }
  // Exit star and player dot.
  const ex = mapX + (exit.x + 0.5) * cw;
  const ey = mapY + (exit.y + 0.5) * ch;
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 6 : 2.6;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = ex + Math.cos(a) * r;
    const py = ey + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mapX + (player.px + 0.5) * cw, mapY + (player.py + 0.5) * ch, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.lantern;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

export function drawHintBar(ctx, game) {
  ctx.fillStyle = 'rgba(8,15,30,0.72)';
  roundRect(ctx, 36, VIEW.height - 44, 560, 32, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows to walk · click a path to stroll there · R restart · N new maze', 52, VIEW.height - 23);
  ctx.fillStyle = PALETTE.goldSoft;
  ctx.textAlign = 'right';
  ctx.fillText(game.levelName, VIEW.width - 36, VIEW.height - 23);
}

export function drawTitleCard(ctx, game, time) {
  ctx.fillStyle = 'rgba(5,9,20,0.45)';
  ctx.fillRect(0, VIEW.hudHeight, VIEW.width, VIEW.height - VIEW.hudHeight);
  const cx = VIEW.width / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.goldSoft;
  ctx.font = '700 76px Georgia, serif';
  ctx.fillText('Lantern Drift', cx, 330);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '24px Georgia, serif';
  ctx.fillText('引灯入竹林 · the mist hides the path, your lantern remembers it', cx, 376);
  ctx.font = '19px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Reach the glowing pavilion. Gather fireflies. The map fills as you explore.', cx, 424);
  const pulse = 0.65 + Math.sin(time / 420) * 0.35;
  ctx.fillStyle = `rgba(245,196,81,${pulse})`;
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press any key or click to begin', cx, 486);
}

export function drawWinCard(ctx, game) {
  ctx.fillStyle = 'rgba(5,9,20,0.55)';
  ctx.fillRect(0, VIEW.hudHeight, VIEW.width, VIEW.height - VIEW.hudHeight);
  const cx = VIEW.width / 2;
  const taken = game.fireflies.filter((f) => f.taken).length;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText('You reached the pavilion', cx, 320);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '24px Georgia, serif';
  ctx.fillText('灯火已至 · the lantern comes home', cx, 362);
  ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.goldSoft;
  ctx.fillText(`Time ${formatTime(game.elapsed)}   ·   Steps ${game.steps}   ·   Fireflies ${taken} / ${game.fireflies.length}`, cx, 428);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(game.rating, cx, 468);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press N for a new maze', cx, 522);
}
