// Game state and rules: smooth movement with wall collision, lantern oil
// pressure, brass keys, the locked golden gate, chalk marks and the
// limited compass pulse.

import { DEPTHS, RULES } from "./config.js";
import { generateMaze, makeRng, placeTreasures } from "./maze.js";
import { sound } from "./audio.js";

export function createGame(seed) {
  const game = {
    seed,
    screen: "menu", // menu | playing | paused | won | lost
    depthIndex: 0,
    maze: null,
    theme: DEPTHS[0].theme,
    player: { x: 0.5, y: 0.5, facing: 1, walkPhase: 0, moving: false },
    startCell: { x: 0, y: 0 },
    exitCell: { x: 0, y: 0 },
    keys: [],
    oils: [],
    keysHeld: 0,
    keysTotalCollected: 0,
    oil: RULES.oilStart,
    compassLeft: RULES.compassPulsesPerDepth,
    compassUntil: 0,
    chalk: new Set(),
    explored: new Set(),
    seenKeys: new Set(),
    gateSeen: false,
    elapsedSeconds: 0,
    steps: 0,
    lastCellKey: "",
    banner: "",
    bannerUntil: 0,
    message: "",
    messageUntil: 0,
    now: 0,
    stepSoundAt: 0,
  };
  loadDepth(game, 0, true);
  return game;
}

export function loadDepth(game, depthIndex, keepRunTotals = false) {
  const depth = DEPTHS[depthIndex];
  const rng = makeRng(game.seed * 1000 + depthIndex * 7919 + 17);
  game.depthIndex = depthIndex;
  game.theme = depth.theme;
  game.maze = generateMaze(depth.cols, depth.rows, depth.loops, rng);
  const placed = placeTreasures(game.maze, rng, RULES.keysPerDepth, RULES.oilBottlesPerDepth);
  game.startCell = placed.start;
  game.exitCell = placed.exit;
  game.keys = placed.keys.map((k) => ({ ...k, taken: false }));
  game.oils = placed.oils.map((o) => ({ ...o, taken: false }));
  game.player.x = placed.start.x + 0.5;
  game.player.y = placed.start.y + 0.5;
  game.player.moving = false;
  game.keysHeld = 0;
  game.oil = RULES.oilStart;
  game.compassLeft = RULES.compassPulsesPerDepth;
  game.compassUntil = 0;
  game.chalk = new Set();
  game.explored = new Set();
  game.seenKeys = new Set();
  game.gateSeen = false;
  game.lastCellKey = `${placed.start.x},${placed.start.y}`;
  if (!keepRunTotals) {
    // Totals keep running across depths; only a fresh run resets them.
  }
  revealAroundPlayer(game);
}

export function startRun(game) {
  game.elapsedSeconds = 0;
  game.steps = 0;
  game.keysTotalCollected = 0;
  loadDepth(game, 0);
  game.screen = "playing";
  showBanner(game, DEPTHS[0].name, 2.6);
  sound.unlock();
  sound.startAmbient();
}

function showBanner(game, text, seconds) {
  game.banner = text;
  game.bannerUntil = game.now + seconds;
}

export function showMessage(game, text, seconds = 2.4) {
  game.message = text;
  game.messageUntil = game.now + seconds;
}

export function gateIsOpen(game) {
  return game.keysHeld >= RULES.keysPerDepth;
}

export function revealAroundPlayer(game) {
  const { cols, rows } = game.maze;
  const px = game.player.x;
  const py = game.player.y;
  const r = RULES.revealRadiusCells;
  for (let y = Math.max(0, Math.floor(py - r - 1)); y <= Math.min(rows - 1, Math.ceil(py + r)); y += 1) {
    for (let x = Math.max(0, Math.floor(px - r - 1)); x <= Math.min(cols - 1, Math.ceil(px + r)); x += 1) {
      if (Math.hypot(x + 0.5 - px, y + 0.5 - py) <= r) game.explored.add(`${x},${y}`);
    }
  }
  game.keys.forEach((key, i) => {
    if (Math.hypot(key.x + 0.5 - px, key.y + 0.5 - py) <= r + 0.4) game.seenKeys.add(i);
  });
  if (Math.hypot(game.exitCell.x + 0.5 - px, game.exitCell.y + 0.5 - py) <= r + 0.6) {
    game.gateSeen = true;
  }
}

// Distance from a point to a wall segment; the player is a small circle
// that may never come closer than its radius to any nearby wall.
function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSq = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / lengthSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function positionIsFree(game, x, y) {
  const radius = RULES.playerRadiusCells;
  const { cols, rows, cells } = game.maze;
  if (x < radius || y < radius || x > cols - radius || y > rows - radius) return false;
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  for (let gy = cy - 1; gy <= cy + 1; gy += 1) {
    for (let gx = cx - 1; gx <= cx + 1; gx += 1) {
      if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) continue;
      const walls = cells[gy][gx].walls;
      if (walls.n && distanceToSegment(x, y, gx, gy, gx + 1, gy) < radius) return false;
      if (walls.s && distanceToSegment(x, y, gx, gy + 1, gx + 1, gy + 1) < radius) return false;
      if (walls.w && distanceToSegment(x, y, gx, gy, gx, gy + 1) < radius) return false;
      if (walls.e && distanceToSegment(x, y, gx + 1, gy, gx + 1, gy + 1) < radius) return false;
    }
  }
  return true;
}

export function updateGame(game, input, dt) {
  game.now += dt;
  if (game.screen !== "playing") return;

  game.elapsedSeconds += dt;
  const depth = DEPTHS[game.depthIndex];
  game.oil -= depth.oilDrainPerSecond * dt;
  if (game.oil <= 0) {
    game.oil = 0;
    game.screen = "lost";
    sound.lose();
    sound.stopAmbient();
    return;
  }

  // Smooth eight-way movement, resolved one axis at a time so the player
  // slides along walls instead of sticking to them.
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const length = Math.hypot(mx, my);
  game.player.moving = length > 0;
  if (length > 0) {
    mx /= length;
    my /= length;
    if (mx !== 0) game.player.facing = mx > 0 ? 1 : -1;
    const speed = RULES.playerSpeedCellsPerSecond * dt;
    const nextX = game.player.x + mx * speed;
    if (positionIsFree(game, nextX, game.player.y)) game.player.x = nextX;
    const nextY = game.player.y + my * speed;
    if (positionIsFree(game, game.player.x, nextY)) game.player.y = nextY;
    game.player.walkPhase += dt * 11;
    if (game.now >= game.stepSoundAt) {
      sound.step();
      game.stepSoundAt = game.now + 0.27;
    }
  }

  // Count a step whenever the explorer enters a new cell.
  const cellKey = `${Math.floor(game.player.x)},${Math.floor(game.player.y)}`;
  if (cellKey !== game.lastCellKey) {
    game.lastCellKey = cellKey;
    game.steps += 1;
  }

  revealAroundPlayer(game);
  collectPickups(game);
  checkExit(game);
}

function nearCellCentre(game, cell, reach = 0.42) {
  return Math.hypot(game.player.x - (cell.x + 0.5), game.player.y - (cell.y + 0.5)) <= reach;
}

function collectPickups(game) {
  for (const key of game.keys) {
    if (!key.taken && nearCellCentre(game, key)) {
      key.taken = true;
      game.keysHeld += 1;
      game.keysTotalCollected += 1;
      sound.key();
      if (gateIsOpen(game)) {
        sound.gateOpen();
        showMessage(game, "All 3 brass keys — the golden gate is open!", 3.2);
      } else {
        showMessage(game, `Brass key ${game.keysHeld} of ${RULES.keysPerDepth}`, 2.2);
      }
    }
  }
  for (const bottle of game.oils) {
    if (!bottle.taken && nearCellCentre(game, bottle)) {
      bottle.taken = true;
      game.oil = Math.min(RULES.oilStart, game.oil + RULES.oilBottleRefill);
      sound.oil();
      showMessage(game, "Lantern oil refilled", 2);
    }
  }
}

function checkExit(game) {
  if (!nearCellCentre(game, game.exitCell, 0.4)) return;
  if (!gateIsOpen(game)) {
    if (game.now > (game.lockedHintAt || 0)) {
      game.lockedHintAt = game.now + 3;
      sound.denied();
      showMessage(game, `The golden gate is locked — ${RULES.keysPerDepth - game.keysHeld} key(s) still missing`, 2.6);
    }
    return;
  }
  if (game.depthIndex >= DEPTHS.length - 1) {
    game.screen = "won";
    sound.win();
    sound.stopAmbient();
    return;
  }
  sound.depthClear();
  loadDepth(game, game.depthIndex + 1);
  showBanner(game, DEPTHS[game.depthIndex].name, 2.6);
}

// Compass pulse: a brief needle toward the nearest remaining key, or to
// the gate once every key is held. Limited per depth, shown in the HUD.
export function fireCompass(game) {
  if (game.screen !== "playing") return;
  if (game.compassLeft <= 0) {
    sound.denied();
    showMessage(game, "No compass pulses left on this depth", 2.2);
    return;
  }
  game.compassLeft -= 1;
  game.compassUntil = game.now + RULES.compassPulseSeconds;
  sound.compass();
}

export function compassTarget(game) {
  const remaining = game.keys.filter((k) => !k.taken);
  if (remaining.length === 0) return { ...game.exitCell, label: "gate" };
  let best = remaining[0];
  let bestDist = Infinity;
  for (const key of remaining) {
    const d = Math.hypot(key.x + 0.5 - game.player.x, key.y + 0.5 - game.player.y);
    if (d < bestDist) {
      bestDist = d;
      best = key;
    }
  }
  return { ...best, label: "key" };
}

// Chalk: click a floor cell near the explorer to mark the route; click a
// marked cell again to rub it out. Marks show in the world and on the map.
export function toggleChalk(game, cellX, cellY) {
  if (game.screen !== "playing") return;
  const { cols, rows } = game.maze;
  if (cellX < 0 || cellY < 0 || cellX >= cols || cellY >= rows) return;
  const reach = Math.hypot(cellX + 0.5 - game.player.x, cellY + 0.5 - game.player.y);
  if (reach > 3.2) {
    showMessage(game, "Too far to chalk — marks go near your lantern", 2);
    return;
  }
  const key = `${cellX},${cellY}`;
  if (game.chalk.has(key)) {
    game.chalk.delete(key);
  } else if (game.chalk.size >= RULES.maxChalkMarks) {
    showMessage(game, `Chalk pouch empty (${RULES.maxChalkMarks} marks max)`, 2.2);
    sound.denied();
    return;
  } else {
    game.chalk.add(key);
  }
  sound.chalk();
}

export function formatClock(totalSeconds) {
  const whole = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
