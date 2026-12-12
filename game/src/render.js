// World rendering: flooded stone floors, bevelled mossy walls, wall
// torches, the golden gate, pickups, chalk marks and the lantern-lit
// explorer. Canvas 2D only, everything drawn from code.

import { COLOURS, RULES, VIEW } from "./config.js";
import { cellHash } from "./maze.js";
import { compassTarget, gateIsOpen } from "./state.js";

// Fit the current maze into the play field and centre it.
export function fieldGeometry(game) {
  const { cols, rows } = game.maze;
  const tile = Math.floor(Math.min(VIEW.field.w / cols, VIEW.field.h / rows));
  const w = tile * cols;
  const h = tile * rows;
  return {
    tile,
    x: VIEW.field.x + Math.floor((VIEW.field.w - w) / 2),
    y: VIEW.field.y + Math.floor((VIEW.field.h - h) / 2),
    w,
    h,
  };
}

export function cellToPixels(geo, cellX, cellY) {
  return { x: geo.x + (cellX + 0.5) * geo.tile, y: geo.y + (cellY + 0.5) * geo.tile };
}

export function drawBackdrop(ctx, game) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, "#081827");
  gradient.addColorStop(0.55, "#0a1f33");
  gradient.addColorStop(1, "#06121f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Faint drowned arches behind everything, purely decorative.
  ctx.strokeStyle = "rgba(90,150,190,0.10)";
  ctx.lineWidth = 10;
  for (let i = 0; i < 6; i += 1) {
    const ax = 60 + i * 210;
    ctx.beginPath();
    ctx.arc(ax, 760, 150, Math.PI, 0);
    ctx.stroke();
  }
  void game;
}

function drawFloor(ctx, game, geo) {
  const theme = game.theme;
  const { cols, rows } = game.maze;
  ctx.fillStyle = theme.grout;
  ctx.fillRect(geo.x - 6, geo.y - 6, geo.w + 12, geo.h + 12);

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const px = geo.x + x * geo.tile;
      const py = geo.y + y * geo.tile;
      const varied = cellHash(x, y, game.depthIndex) > 0.5;
      ctx.fillStyle = varied ? theme.floorA : theme.floorB;
      ctx.fillRect(px + 1, py + 1, geo.tile - 2, geo.tile - 2);

      // Stone slab seams and a worn corner highlight.
      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 3.5, py + 3.5, geo.tile - 7, geo.tile - 7);

      // Shallow floodwater puddles that catch the lantern light.
      const puddle = cellHash(x, y, 40 + game.depthIndex);
      if (puddle > 0.8) {
        const cx = px + geo.tile * (0.3 + cellHash(x, y, 41) * 0.4);
        const cy = py + geo.tile * (0.35 + cellHash(x, y, 42) * 0.35);
        const rx = geo.tile * (0.22 + puddle * 0.14);
        ctx.fillStyle = theme.water;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, rx * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.75;
        ctx.strokeStyle = "rgba(220,245,255,0.8)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(cx - rx * 0.18, cy - rx * 0.12, rx * 0.55, rx * 0.2, 0, Math.PI * 1.05, Math.PI * 1.75);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Cracked flagstones here and there.
      if (cellHash(x, y, 77) > 0.82) {
        ctx.strokeStyle = "rgba(0,0,0,0.35)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px + geo.tile * 0.2, py + geo.tile * 0.75);
        ctx.lineTo(px + geo.tile * 0.45, py + geo.tile * 0.5);
        ctx.lineTo(px + geo.tile * 0.72, py + geo.tile * 0.62);
        ctx.stroke();
      }
    }
  }
}

function drawWallSegment(ctx, theme, x1, y1, x2, y2, thickness) {
  const horizontal = y1 === y2;
  const half = thickness / 2;
  // Side face (shadowed), then the lit top face, then a bright bevel line.
  ctx.fillStyle = theme.wallSide;
  if (horizontal) ctx.fillRect(x1 - half, y1 - half + 3, x2 - x1 + thickness, thickness);
  else ctx.fillRect(x1 - half + 3, y1 - half, thickness, y2 - y1 + thickness);
  ctx.fillStyle = theme.wall;
  if (horizontal) ctx.fillRect(x1 - half, y1 - half, x2 - x1 + thickness, thickness);
  else ctx.fillRect(x1 - half, y1 - half, thickness, y2 - y1 + thickness);
  ctx.fillStyle = theme.wallTop;
  if (horizontal) ctx.fillRect(x1 - half, y1 - half, x2 - x1 + thickness, Math.max(2, thickness * 0.34));
  else ctx.fillRect(x1 - half, y1 - half, Math.max(2, thickness * 0.34), y2 - y1 + thickness);
}

function drawWallsAndTorches(ctx, game, geo) {
  const theme = game.theme;
  const { cols, rows, cells } = game.maze;
  const thickness = Math.max(7, geo.tile * 0.24);

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const cell = cells[y][x];
      const px = geo.x + x * geo.tile;
      const py = geo.y + y * geo.tile;
      // Draw north and west walls for every cell, plus the far borders,
      // so each shared wall is painted exactly once.
      if (cell.walls.n) drawWallSegment(ctx, theme, px, py, px + geo.tile, py, thickness);
      if (cell.walls.w) drawWallSegment(ctx, theme, px, py, px, py + geo.tile, thickness);
      if (y === rows - 1 && cell.walls.s) drawWallSegment(ctx, theme, px, py + geo.tile, px + geo.tile, py + geo.tile, thickness);
      if (x === cols - 1 && cell.walls.e) drawWallSegment(ctx, theme, px + geo.tile, py, px + geo.tile, py + geo.tile, thickness);

      // Moss creeping over some wall tops.
      if (cell.walls.n && cellHash(x, y, 91) > 0.55) {
        ctx.fillStyle = theme.moss;
        ctx.globalAlpha = 0.85;
        for (let i = 0; i < 3; i += 1) {
          const mx = px + geo.tile * (0.18 + cellHash(x, y, 92 + i) * 0.64);
          ctx.beginPath();
          ctx.arc(mx, py - thickness * 0.18, Math.max(2, geo.tile * 0.055), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  // Wall torches on a sparse, deterministic subset of north walls.
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (!cells[y][x].walls.n) continue;
      if (cellHash(x, y, 123) < 0.86) continue;
      const px = geo.x + (x + 0.5) * geo.tile;
      const py = geo.y + y * geo.tile + thickness * 0.4;
      const flicker = Math.sin(game.now * 9 + x * 1.7 + y) * 1.6;
      const glow = ctx.createRadialGradient(px, py + 6, 2, px, py + 6, geo.tile * 0.95);
      glow.addColorStop(0, "rgba(255,190,90,0.4)");
      glow.addColorStop(1, "rgba(255,150,50,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py + 6, geo.tile * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#5a3a20";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py + geo.tile * 0.22);
      ctx.stroke();
      ctx.fillStyle = "#ffb84d";
      ctx.beginPath();
      ctx.ellipse(px, py - 3 + flicker * 0.4, 4.6, 8 + flicker, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe9a8";
      ctx.beginPath();
      ctx.ellipse(px, py - 1, 2.2, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawKeyIcon(ctx, cx, cy, size, colour = COLOURS.gold) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(2.4, size * 0.16);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx - size * 0.32, cy, size * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.05, cy);
  ctx.lineTo(cx + size * 0.55, cy);
  ctx.moveTo(cx + size * 0.38, cy);
  ctx.lineTo(cx + size * 0.38, cy + size * 0.3);
  ctx.moveTo(cx + size * 0.55, cy);
  ctx.lineTo(cx + size * 0.55, cy + size * 0.38);
  ctx.stroke();
}

function drawPickups(ctx, game, geo) {
  for (const bottle of game.oils) {
    if (bottle.taken) continue;
    const { x, y } = cellToPixels(geo, bottle.x, bottle.y);
    const bob = Math.sin(game.now * 2.4 + bottle.x) * 1.6;
    const s = geo.tile * 0.3;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, geo.tile * 0.55);
    glow.addColorStop(0, "rgba(80,230,215,0.35)");
    glow.addColorStop(1, "rgba(80,230,215,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, geo.tile * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1d7f86";
    ctx.beginPath();
    ctx.roundRect(x - s * 0.42, y - s * 0.5 + bob, s * 0.84, s * 1.05, s * 0.3);
    ctx.fill();
    ctx.fillStyle = COLOURS.teal;
    ctx.beginPath();
    ctx.roundRect(x - s * 0.42, y - s * 0.05 + bob, s * 0.84, s * 0.6, s * 0.26);
    ctx.fill();
    ctx.fillStyle = "#8a5a2b";
    ctx.fillRect(x - s * 0.16, y - s * 0.78 + bob, s * 0.32, s * 0.3);
  }

  for (const key of game.keys) {
    if (key.taken) continue;
    const { x, y } = cellToPixels(geo, key.x, key.y);
    const bob = Math.sin(game.now * 2.8 + key.y * 1.3) * 2;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, geo.tile * 0.62);
    glow.addColorStop(0, "rgba(245,197,66,0.5)");
    glow.addColorStop(1, "rgba(245,197,66,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, geo.tile * 0.62, 0, Math.PI * 2);
    ctx.fill();
    drawKeyIcon(ctx, x, y + bob, geo.tile * 0.52);
  }
}

function drawExitGate(ctx, game, geo) {
  const { x, y } = cellToPixels(geo, game.exitCell.x, game.exitCell.y);
  const open = gateIsOpen(game);
  const w = geo.tile * 0.78;
  const h = geo.tile * 0.92;
  const left = x - w / 2;
  const top = y - h / 2;

  const glow = ctx.createRadialGradient(x, y, 4, x, y, geo.tile * 1.05);
  glow.addColorStop(0, open ? "rgba(255,215,110,0.65)" : "rgba(245,197,66,0.34)");
  glow.addColorStop(1, "rgba(245,197,66,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, geo.tile * 1.05, 0, Math.PI * 2);
  ctx.fill();

  // Arched golden doorway.
  ctx.fillStyle = open ? "#ffe9ad" : "#8a6a24";
  ctx.beginPath();
  ctx.moveTo(left, top + h);
  ctx.lineTo(left, top + h * 0.34);
  ctx.quadraticCurveTo(x, top - h * 0.16, left + w, top + h * 0.34);
  ctx.lineTo(left + w, top + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLOURS.goldBright;
  ctx.lineWidth = 3;
  ctx.stroke();

  if (open) {
    // Bright passage beyond, with steps going down.
    ctx.fillStyle = "#fff6d8";
    ctx.beginPath();
    ctx.moveTo(left + w * 0.14, top + h);
    ctx.lineTo(left + w * 0.14, top + h * 0.4);
    ctx.quadraticCurveTo(x, top + h * 0.02, left + w * 0.86, top + h * 0.4);
    ctx.lineTo(left + w * 0.86, top + h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(180,130,40,0.75)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const sy = top + h * (0.72 + i * 0.11);
      ctx.beginPath();
      ctx.moveTo(left + w * (0.22 + i * 0.05), sy);
      ctx.lineTo(left + w * (0.78 - i * 0.05), sy);
      ctx.stroke();
    }
  } else {
    // Barred, padlocked gate: unmistakably locked until 3 keys are held.
    ctx.strokeStyle = "#5e4714";
    ctx.lineWidth = Math.max(2.4, geo.tile * 0.07);
    for (let i = 1; i <= 3; i += 1) {
      const bx = left + (w * i) / 4;
      ctx.beginPath();
      ctx.moveTo(bx, top + h * 0.2);
      ctx.lineTo(bx, top + h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(left, top + h * 0.55);
    ctx.lineTo(left + w, top + h * 0.55);
    ctx.stroke();
    const lockR = Math.max(6, geo.tile * 0.17);
    ctx.fillStyle = COLOURS.gold;
    ctx.beginPath();
    ctx.roundRect(x - lockR, y - lockR * 0.4, lockR * 2, lockR * 1.7, 4);
    ctx.fill();
    ctx.strokeStyle = COLOURS.goldBright;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - lockR * 0.45, lockR * 0.62, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#4a3608";
    ctx.beginPath();
    ctx.arc(x, y + lockR * 0.35, lockR * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // EXIT label so the goal reads at a glance in any screenshot.
  ctx.font = `700 ${Math.max(10, geo.tile * 0.26)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(6,18,30,0.78)";
  const label = open ? "EXIT ▸ OPEN" : "EXIT · LOCKED";
  const labelWidth = ctx.measureText(label).width + 12;
  // Keep the label inside the field: below the gate when it hugs the top
  // edge, and nudged sideways when it hugs a corner.
  const labelY = top - geo.tile * 0.34 < geo.y + 2 ? top + h + 4 : top - geo.tile * 0.34;
  const labelX = Math.max(
    geo.x + labelWidth / 2 + 2,
    Math.min(geo.x + geo.w - labelWidth / 2 - 2, x),
  );
  ctx.beginPath();
  ctx.roundRect(labelX - labelWidth / 2, labelY, labelWidth, geo.tile * 0.32, 6);
  ctx.fill();
  ctx.fillStyle = COLOURS.goldBright;
  ctx.fillText(label, labelX, labelY + geo.tile * 0.24);
}

function drawChalkMarks(ctx, game, geo) {
  ctx.strokeStyle = COLOURS.chalk;
  ctx.lineCap = "round";
  for (const mark of game.chalk) {
    const [cx, cy] = mark.split(",").map(Number);
    const { x, y } = cellToPixels(geo, cx, cy);
    const s = geo.tile * 0.14;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = Math.max(2, geo.tile * 0.055);
    ctx.beginPath();
    ctx.moveTo(x - s, y - s);
    ctx.lineTo(x + s, y + s);
    ctx.moveTo(x + s, y - s);
    ctx.lineTo(x - s, y + s);
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(x, y, s * 1.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawExplorer(ctx, game, geo) {
  const px = geo.x + game.player.x * geo.tile;
  const py = geo.y + game.player.y * geo.tile;
  const s = geo.tile;
  const bob = game.player.moving ? Math.abs(Math.sin(game.player.walkPhase)) * s * 0.05 : 0;
  const swing = game.player.moving ? Math.sin(game.player.walkPhase) * s * 0.1 : 0;
  const facing = game.player.facing;

  // Soft shadow.
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(px, py + s * 0.3, s * 0.26, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Boots stepping alternately.
  ctx.fillStyle = "#3a2a1c";
  ctx.beginPath();
  ctx.ellipse(px - s * 0.11 + swing, py + s * 0.3, s * 0.09, s * 0.06, 0, 0, Math.PI * 2);
  ctx.ellipse(px + s * 0.11 - swing, py + s * 0.3, s * 0.09, s * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();

  // Teal cloak.
  ctx.fillStyle = "#177e89";
  ctx.beginPath();
  ctx.moveTo(px, py - s * 0.34 - bob);
  ctx.quadraticCurveTo(px + s * 0.3, py - s * 0.05 - bob, px + s * 0.24, py + s * 0.3);
  ctx.quadraticCurveTo(px, py + s * 0.38, px - s * 0.24, py + s * 0.3);
  ctx.quadraticCurveTo(px - s * 0.3, py - s * 0.05 - bob, px, py - s * 0.34 - bob);
  ctx.fill();
  ctx.strokeStyle = "rgba(120,240,230,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px, py - s * 0.3 - bob);
  ctx.quadraticCurveTo(px + facing * s * 0.2, py, px + facing * s * 0.16, py + s * 0.28);
  ctx.stroke();

  // Hooded head with a warm face.
  ctx.fillStyle = "#0f5f6b";
  ctx.beginPath();
  ctx.arc(px, py - s * 0.3 - bob, s * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath();
  ctx.arc(px + facing * s * 0.04, py - s * 0.27 - bob, s * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#26313d";
  ctx.beginPath();
  ctx.arc(px + facing * s * 0.09, py - s * 0.29 - bob, s * 0.028, 0, Math.PI * 2);
  ctx.fill();

  // The lantern itself, swung out to one side.
  const lx = px + facing * s * 0.34;
  const ly = py + s * 0.02 - bob + swing * 0.4;
  ctx.strokeStyle = "#6b4a22";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(px + facing * s * 0.16, py - s * 0.05 - bob);
  ctx.lineTo(lx, ly - s * 0.14);
  ctx.stroke();
  ctx.fillStyle = "#3d2c14";
  ctx.beginPath();
  ctx.roundRect(lx - s * 0.1, ly - s * 0.14, s * 0.2, s * 0.28, 3);
  ctx.fill();
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath();
  ctx.roundRect(lx - s * 0.065, ly - s * 0.09, s * 0.13, s * 0.18, 2);
  ctx.fill();
}

function drawLanternLight(ctx, game, geo) {
  const px = geo.x + game.player.x * geo.tile;
  const py = geo.y + game.player.y * geo.tile;
  const oilFraction = Math.max(0.25, game.oil / RULES.oilStart);
  const radius = geo.tile * (3.1 + oilFraction * 2.2);

  // Warm pool of light around the explorer.
  const warm = ctx.createRadialGradient(px, py, 4, px, py, radius);
  warm.addColorStop(0, "rgba(255,205,110,0.34)");
  warm.addColorStop(0.55, "rgba(255,180,80,0.14)");
  warm.addColorStop(1, "rgba(255,170,70,0)");
  ctx.fillStyle = warm;
  ctx.beginPath();
  ctx.arc(px, py, radius, 0, Math.PI * 2);
  ctx.fill();

  // Gentle darkness toward the field edges — the maze stays readable,
  // the lantern still clearly matters.
  const dark = ctx.createRadialGradient(px, py, radius * 0.45, px, py, radius * 2.5);
  dark.addColorStop(0, "rgba(2,8,20,0)");
  dark.addColorStop(1, "rgba(2,8,20,0.52)");
  ctx.save();
  ctx.beginPath();
  ctx.rect(geo.x - 6, geo.y - 6, geo.w + 12, geo.h + 12);
  ctx.clip();
  ctx.fillStyle = dark;
  ctx.fillRect(geo.x - 6, geo.y - 6, geo.w + 12, geo.h + 12);
  ctx.restore();
}

function drawCompassNeedle(ctx, game, geo) {
  if (game.now >= game.compassUntil) return;
  const target = compassTarget(game);
  const px = geo.x + game.player.x * geo.tile;
  const py = geo.y + game.player.y * geo.tile;
  const angle = Math.atan2(target.y + 0.5 - game.player.y, target.x + 0.5 - game.player.x);
  const remaining = game.compassUntil - game.now;
  ctx.save();
  ctx.globalAlpha = Math.min(1, remaining / 0.5);
  ctx.translate(px, py);
  ctx.rotate(angle);
  ctx.fillStyle = COLOURS.goldBright;
  ctx.beginPath();
  ctx.moveTo(geo.tile * 0.95, 0);
  ctx.lineTo(geo.tile * 0.55, -geo.tile * 0.18);
  ctx.lineTo(geo.tile * 0.66, 0);
  ctx.lineTo(geo.tile * 0.55, geo.tile * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.font = "700 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = COLOURS.goldBright;
  const labelY = Math.max(geo.y + 16, py - geo.tile * 0.72);
  const labelX = Math.max(geo.x + 52, Math.min(geo.x + geo.w - 52, px));
  ctx.fillText(target.label === "gate" ? "to the gate" : "to a brass key", labelX, labelY);
}

export function drawWorld(ctx, game) {
  const geo = fieldGeometry(game);
  drawFloor(ctx, game, geo);
  drawChalkMarks(ctx, game, geo);
  drawPickups(ctx, game, geo);
  drawWallsAndTorches(ctx, game, geo);
  drawExitGate(ctx, game, geo);
  drawExplorer(ctx, game, geo);
  drawLanternLight(ctx, game, geo);
  drawCompassNeedle(ctx, game, geo);
  return geo;
}
