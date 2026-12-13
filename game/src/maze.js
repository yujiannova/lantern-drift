// Seeded randomness and maze generation for Lantern Drift.
// A recursive-backtracker maze over a cell grid; each cell knows its four walls.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

export const DIRS = [
  { dx: 0, dy: -1, wall: 'n', opposite: 's' },
  { dx: 1, dy: 0, wall: 'e', opposite: 'w' },
  { dx: 0, dy: 1, wall: 's', opposite: 'n' },
  { dx: -1, dy: 0, wall: 'w', opposite: 'e' },
];

export function generateMaze(cols, rows, rng) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, visited: false });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows) ? null : cells[y * cols + x];
  const stack = [at(0, 0)];
  stack[0].visited = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ d, next: at(current.x + d.dx, current.y + d.dy) }))
      .filter((o) => o.next && !o.next.visited);
    if (options.length === 0) { stack.pop(); continue; }
    const { d, next } = options[Math.floor(rng() * options.length)];
    current.walls[d.wall] = false;
    next.walls[d.opposite] = false;
    next.visited = true;
    stack.push(next);
  }
  // Knock out a few extra walls so the maze has loops worth exploring.
  const loops = Math.floor(cols * rows / 14);
  for (let i = 0; i < loops; i++) {
    const cell = cells[Math.floor(rng() * cells.length)];
    const d = DIRS[Math.floor(rng() * DIRS.length)];
    const next = at(cell.x + d.dx, cell.y + d.dy);
    if (next) { cell.walls[d.wall] = false; next.walls[d.opposite] = false; }
  }
  return { cols, rows, cells, at };
}

// Breadth-first shortest path between two cells; returns a list of cells.
export function findPath(maze, from, to) {
  const key = (c) => c.y * maze.cols + c.x;
  const cameFrom = new Map([[key(from), null]]);
  const queue = [from];
  while (queue.length > 0) {
    const current = queue.shift();
    if (current === to) break;
    for (const d of DIRS) {
      if (current.walls[d.wall]) continue;
      const next = maze.at(current.x + d.dx, current.y + d.dy);
      if (next && !cameFrom.has(key(next))) {
        cameFrom.set(key(next), current);
        queue.push(next);
      }
    }
  }
  if (!cameFrom.has(key(to))) return [];
  const path = [];
  let node = to;
  while (node) { path.unshift(node); node = cameFrom.get(key(node)); }
  return path;
}

// Distance (in steps) from one cell to every reachable cell.
export function distanceField(maze, from) {
  const dist = new Map([[from.y * maze.cols + from.x, 0]]);
  const queue = [from];
  while (queue.length > 0) {
    const current = queue.shift();
    const d0 = dist.get(current.y * maze.cols + current.x);
    for (const d of DIRS) {
      if (current.walls[d.wall]) continue;
      const next = maze.at(current.x + d.dx, current.y + d.dy);
      if (next && !dist.has(next.y * maze.cols + next.x)) {
        dist.set(next.y * maze.cols + next.x, d0 + 1);
        queue.push(next);
      }
    }
  }
  return dist;
}
