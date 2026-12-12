// Seeded procedural maze: recursive backtracker plus a few carved loops
// so wrong turns can be recovered from instead of always dead-ending.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Small deterministic hash per cell, used for floor/puddle/moss variety.
export function cellHash(x, y, salt) {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(salt + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const DIRECTIONS = [
  { dx: 0, dy: -1, wall: "n", opposite: "s" },
  { dx: 1, dy: 0, wall: "e", opposite: "w" },
  { dx: 0, dy: 1, wall: "s", opposite: "n" },
  { dx: -1, dy: 0, wall: "w", opposite: "e" },
];

export function generateMaze(cols, rows, loops, rng) {
  const cells = [];
  for (let y = 0; y < rows; y += 1) {
    const row = [];
    for (let x = 0; x < cols; x += 1) {
      row.push({ x, y, walls: { n: true, e: true, s: true, w: true }, seen: false });
    }
    cells.push(row);
  }

  // Recursive backtracker (iterative, so big mazes cannot blow the stack).
  const stack = [cells[0][0]];
  cells[0][0].seen = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = DIRECTIONS.filter((d) => {
      const nx = current.x + d.dx;
      const ny = current.y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !cells[ny][nx].seen;
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[Math.floor(rng() * options.length)];
    const next = cells[current.y + dir.dy][current.x + dir.dx];
    current.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    next.seen = true;
    stack.push(next);
  }

  // Carve a handful of extra openings: loops make backtracking kinder
  // and give the chalk marks and compass something to work with.
  let carved = 0;
  let guard = 0;
  while (carved < loops && guard < loops * 60) {
    guard += 1;
    const x = Math.floor(rng() * cols);
    const y = Math.floor(rng() * rows);
    const dir = DIRECTIONS[Math.floor(rng() * DIRECTIONS.length)];
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    if (!cells[y][x].walls[dir.wall]) continue;
    cells[y][x].walls[dir.wall] = false;
    cells[ny][nx].walls[dir.opposite] = false;
    carved += 1;
  }

  for (const row of cells) for (const cell of row) delete cell.seen;
  return { cols, rows, cells };
}

export function neighbours(maze, x, y) {
  const cell = maze.cells[y][x];
  const out = [];
  for (const dir of DIRECTIONS) {
    if (cell.walls[dir.wall]) continue;
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (nx >= 0 && ny >= 0 && nx < maze.cols && ny < maze.rows) out.push({ x: nx, y: ny });
  }
  return out;
}

// Breadth-first distances from one cell; used to place the exit, keys and
// oil far apart, and to stage honest screenshot walks along real routes.
export function distancesFrom(maze, start) {
  const dist = new Map();
  const queue = [start];
  dist.set(`${start.x},${start.y}`, 0);
  while (queue.length > 0) {
    const current = queue.shift();
    const d = dist.get(`${current.x},${current.y}`);
    for (const next of neighbours(maze, current.x, current.y)) {
      const key = `${next.x},${next.y}`;
      if (!dist.has(key)) {
        dist.set(key, d + 1);
        queue.push(next);
      }
    }
  }
  return dist;
}

export function pathBetween(maze, start, goal) {
  const cameFrom = new Map();
  const queue = [start];
  cameFrom.set(`${start.x},${start.y}`, null);
  while (queue.length > 0) {
    const current = queue.shift();
    if (current.x === goal.x && current.y === goal.y) break;
    for (const next of neighbours(maze, current.x, current.y)) {
      const key = `${next.x},${next.y}`;
      if (!cameFrom.has(key)) {
        cameFrom.set(key, current);
        queue.push(next);
      }
    }
  }
  const path = [];
  let node = goal;
  while (node) {
    path.unshift({ x: node.x, y: node.y });
    node = cameFrom.get(`${node.x},${node.y}`);
  }
  return path;
}

// Pick spread-out far cells for the exit gate, brass keys and oil bottles.
export function placeTreasures(maze, rng, keyCount, oilCount) {
  const start = { x: 0, y: maze.rows - 1 };
  const dist = distancesFrom(maze, start);
  const ranked = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      ranked.push({ x, y, d: dist.get(`${x},${y}`) || 0 });
    }
  }
  ranked.sort((a, b) => b.d - a.d);

  const taken = new Set([`${start.x},${start.y}`]);
  const farEnough = (cell, others, minGap) =>
    others.every((o) => Math.abs(o.x - cell.x) + Math.abs(o.y - cell.y) >= minGap);

  const exit = ranked[0];
  taken.add(`${exit.x},${exit.y}`);

  const keys = [];
  for (const cell of ranked) {
    if (keys.length >= keyCount) break;
    if (taken.has(`${cell.x},${cell.y}`)) continue;
    if (cell.d < Math.floor(ranked[0].d * 0.35)) continue;
    if (!farEnough(cell, keys, 5)) continue;
    keys.push({ x: cell.x, y: cell.y });
    taken.add(`${cell.x},${cell.y}`);
  }
  // Relax the spacing if the maze was too tight to satisfy it.
  for (const cell of ranked) {
    if (keys.length >= keyCount) break;
    if (taken.has(`${cell.x},${cell.y}`)) continue;
    keys.push({ x: cell.x, y: cell.y });
    taken.add(`${cell.x},${cell.y}`);
  }

  const oils = [];
  const shuffled = ranked.slice().sort(() => rng() - 0.5);
  for (const cell of shuffled) {
    if (oils.length >= oilCount) break;
    if (taken.has(`${cell.x},${cell.y}`)) continue;
    if (cell.d < 4) continue;
    if (!farEnough(cell, oils, 4)) continue;
    oils.push({ x: cell.x, y: cell.y });
    taken.add(`${cell.x},${cell.y}`);
  }

  return { start, exit: { x: exit.x, y: exit.y }, keys, oils };
}
