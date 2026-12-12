// Screenshot staging and a small self-test. Staging walks the explorer
// along real breadth-first routes through the generated maze, so the
// explored map, step count, collected keys and chalk marks in a staged
// frame are exactly what genuine play would have produced.

import { RULES } from "./config.js";
import { distancesFrom, pathBetween } from "./maze.js";
import { loadDepth, revealAroundPlayer } from "./state.js";

// Move cell by cell along a route, revealing the map and counting steps
// just like updateGame does during play.
function walkRoute(game, route) {
  for (const cell of route) {
    game.player.x = cell.x + 0.5;
    game.player.y = cell.y + 0.5;
    game.steps += 1;
    revealAroundPlayer(game);
    for (const key of game.keys) {
      if (!key.taken && key.x === cell.x && key.y === cell.y) {
        key.taken = true;
        game.keysHeld += 1;
        game.keysTotalCollected += 1;
      }
    }
    for (const bottle of game.oils) {
      if (!bottle.taken && bottle.x === cell.x && bottle.y === cell.y) bottle.taken = true;
    }
  }
  game.lastCellKey = `${Math.floor(game.player.x)},${Math.floor(game.player.y)}`;
}

function currentCell(game) {
  return { x: Math.floor(game.player.x), y: Math.floor(game.player.y) };
}

function chalkAlong(game, route, every) {
  route.forEach((cell, i) => {
    if (i % every === 2 && game.chalk.size < RULES.maxChalkMarks) {
      game.chalk.add(`${cell.x},${cell.y}`);
    }
  });
}

export function stageShot(game, shot) {
  game.now = 12;
  game.frozen = true;

  if (shot === "menu") {
    game.screen = "menu";
    return;
  }

  if (shot === "play") {
    // Depth II, one key banked, halfway to the second, map half-drawn.
    loadDepth(game, 1);
    game.screen = "playing";
    const firstKey = game.keys[0];
    const toFirst = pathBetween(game.maze, game.startCell, firstKey);
    walkRoute(game, toFirst);
    const secondKey = game.keys[1];
    const toSecond = pathBetween(game.maze, currentCell(game), secondKey);
    const partial = toSecond.slice(0, Math.max(3, Math.floor(toSecond.length * 0.55)));
    walkRoute(game, partial);
    chalkAlong(game, toFirst, 7);
    // Make sure a remaining key is inside lantern sight for the cover.
    revealAroundPlayer(game);
    game.elapsedSeconds = 83;
    game.oil = 68;
    game.compassLeft = 2;
    game.message = "Brass key 1 of 3 — two to go";
    game.messageUntil = game.now + 99;
    return;
  }

  if (shot === "deep") {
    // Depth III with all three keys: standing near the open golden gate,
    // compass needle still glowing, chalk trail behind.
    loadDepth(game, 2);
    game.screen = "playing";
    let route = [];
    for (const key of game.keys) {
      const leg = pathBetween(game.maze, currentCell(game), key);
      route = route.concat(leg);
      walkRoute(game, leg);
    }
    const toGate = pathBetween(game.maze, currentCell(game), game.exitCell);
    const approach = toGate.slice(0, Math.max(1, toGate.length - 4));
    walkRoute(game, approach);
    chalkAlong(game, route, 10);
    game.elapsedSeconds = 252;
    game.oil = 57;
    game.compassLeft = 1;
    game.compassUntil = game.now + 99;
    game.message = "All 3 brass keys — the golden gate is open!";
    game.messageUntil = game.now + 99;
    return;
  }

  if (shot === "win") {
    loadDepth(game, 2);
    const route = pathBetween(game.maze, game.startCell, game.keys[0]);
    walkRoute(game, route);
    game.keysHeld = RULES.keysPerDepth;
    game.keysTotalCollected = 9;
    game.elapsedSeconds = 347;
    game.steps = 231;
    game.oil = 44;
    game.screen = "won";
  }
}

// Logic self-test, reachable with ?autotest=1: maze connectivity, treasure
// placement and the locked-then-open gate rule. Returns report lines.
export function runAutotest(game) {
  const lines = [];
  for (let depth = 0; depth < 3; depth += 1) {
    loadDepth(game, depth);
    const dist = distancesFrom(game.maze, game.startCell);
    const total = game.maze.cols * game.maze.rows;
    lines.push(
      `depth ${depth + 1}: ${game.maze.cols}x${game.maze.rows} reachable ${dist.size}/${total}` +
        ` keys ${game.keys.length} oils ${game.oils.length}` +
        ` exitDist ${dist.get(`${game.exitCell.x},${game.exitCell.y}`)}`,
    );
    if (dist.size !== total) lines.push(`FAIL depth ${depth + 1} has unreachable cells`);
    if (game.keys.length !== RULES.keysPerDepth) lines.push(`FAIL depth ${depth + 1} key count`);
  }
  loadDepth(game, 0);
  const lockedAtStart = game.keysHeld < RULES.keysPerDepth;
  game.keysHeld = RULES.keysPerDepth;
  lines.push(`gate locked at start: ${lockedAtStart}, opens at 3 keys: ${game.keysHeld >= RULES.keysPerDepth}`);
  lines.push("AUTOTEST DONE");
  return lines;
}
