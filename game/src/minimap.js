// Side panel: run HUD (timer, steps, keys, lantern oil, compass pulses)
// and the minimap that fills in cell by cell as the explorer walks.

import { COLOURS, DEPTHS, RULES, VIEW } from "./config.js";
import { formatClock, gateIsOpen } from "./state.js";
import { drawKeyIcon } from "./render.js";

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = COLOURS.panel;
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

export function drawMinimap(ctx, game, x, y, w, h) {
  const { cols, rows, cells } = game.maze;
  const cell = Math.floor(Math.min(w / cols, h / rows));
  const mapW = cell * cols;
  const mapH = cell * rows;
  const ox = x + Math.floor((w - mapW) / 2);
  const oy = y + Math.floor((h - mapH) / 2);

  // Unexplored depths stay dark; explored cells draw their real walls.
  ctx.fillStyle = "#071422";
  ctx.fillRect(ox, oy, mapW, mapH);

  for (let cy = 0; cy < rows; cy += 1) {
    for (let cx = 0; cx < cols; cx += 1) {
      if (!game.explored.has(`${cx},${cy}`)) continue;
      const px = ox + cx * cell;
      const py = oy + cy * cell;
      ctx.fillStyle = "#27506b";
      ctx.fillRect(px, py, cell, cell);
      ctx.strokeStyle = "#a9cbe0";
      ctx.lineWidth = Math.max(1.4, cell * 0.16);
      ctx.beginPath();
      const walls = cells[cy][cx].walls;
      if (walls.n) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (walls.s) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (walls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      if (walls.e) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      ctx.stroke();
    }
  }

  // Chalk marks the player left behind.
  ctx.strokeStyle = COLOURS.chalk;
  ctx.lineWidth = 1.8;
  for (const mark of game.chalk) {
    const [cx, cy] = mark.split(",").map(Number);
    const px = ox + (cx + 0.5) * cell;
    const py = oy + (cy + 0.5) * cell;
    const s = Math.max(2.4, cell * 0.24);
    ctx.beginPath();
    ctx.moveTo(px - s, py - s);
    ctx.lineTo(px + s, py + s);
    ctx.moveTo(px + s, py - s);
    ctx.lineTo(px - s, py + s);
    ctx.stroke();
  }

  // Keys appear on the map once the lantern has actually seen them.
  game.keys.forEach((key, i) => {
    if (key.taken || !game.seenKeys.has(i)) return;
    const px = ox + (key.x + 0.5) * cell;
    const py = oy + (key.y + 0.5) * cell;
    ctx.fillStyle = COLOURS.gold;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(3, cell * 0.3), 0, Math.PI * 2);
    ctx.fill();
  });

  // The golden gate is always marked in gold on the map (the known goal
  // of every depth) — and pulses once it is open.
  {
    void game.gateSeen;
    const px = ox + (game.exitCell.x + 0.5) * cell;
    const py = oy + (game.exitCell.y + 0.5) * cell;
    const pulse = gateIsOpen(game) ? 1 + Math.sin(game.now * 5) * 0.22 : 1;
    ctx.fillStyle = COLOURS.goldBright;
    ctx.strokeStyle = "#7a5a10";
    ctx.lineWidth = 1.6;
    const s = Math.max(4, cell * 0.42) * pulse;
    ctx.beginPath();
    ctx.moveTo(px, py - s);
    ctx.lineTo(px + s, py);
    ctx.lineTo(px, py + s);
    ctx.lineTo(px - s, py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Explorer dot with a lantern halo.
  const px = ox + game.player.x * cell;
  const py = oy + game.player.y * cell;
  const halo = ctx.createRadialGradient(px, py, 1, px, py, cell * 1.7);
  halo.addColorStop(0, "rgba(255,215,130,0.75)");
  halo.addColorStop(1, "rgba(255,215,130,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(px, py, cell * 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#0d5f6b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(3.4, cell * 0.32), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(ox, oy, mapW, mapH);
}

function statRow(ctx, x, y, label, value, colour = COLOURS.ink) {
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = COLOURS.muted;
  ctx.fillText(label, x, y);
  ctx.font = "800 21px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillStyle = colour;
  ctx.fillText(value, x + 272, y + 1);
}

export function drawPanel(ctx, game) {
  const { x, y, w, h } = VIEW.panel;
  panelBox(ctx, x, y, w, h);
  const innerX = x + 24;
  let cursor = y + 42;

  ctx.textAlign = "left";
  ctx.fillStyle = COLOURS.goldBright;
  ctx.font = "900 27px Georgia, serif";
  ctx.fillText("LANTERN DEEP", innerX, cursor);
  cursor += 26;
  ctx.fillStyle = COLOURS.muted;
  ctx.font = "600 14.5px system-ui, sans-serif";
  ctx.fillText(DEPTHS[game.depthIndex].name, innerX, cursor);
  cursor += 30;

  statRow(ctx, innerX, cursor, "⏱  TIME", formatClock(game.elapsedSeconds));
  cursor += 32;
  statRow(ctx, innerX, cursor, "👣  STEPS", String(game.steps));
  cursor += 32;
  statRow(ctx, innerX, cursor, "DEPTH", `${game.depthIndex + 1} / ${DEPTHS.length}`);
  cursor += 34;

  // Brass keys held, as icons plus the x/3 count.
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = COLOURS.muted;
  ctx.fillText("BRASS KEYS", innerX, cursor);
  for (let i = 0; i < RULES.keysPerDepth; i += 1) {
    const held = i < game.keysHeld;
    drawKeyIcon(ctx, innerX + 128 + i * 38, cursor - 6, 24, held ? COLOURS.gold : "rgba(140,165,185,0.4)");
  }
  ctx.font = "800 21px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillStyle = gateIsOpen(game) ? COLOURS.goldBright : COLOURS.ink;
  ctx.fillText(`${game.keysHeld}/${RULES.keysPerDepth}`, innerX + 272, cursor + 1);
  cursor += 22;
  ctx.font = "600 13.5px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = gateIsOpen(game) ? COLOURS.goldBright : COLOURS.muted;
  ctx.fillText(
    gateIsOpen(game) ? "Golden gate OPEN — head for EXIT" : "Golden gate locked — find 3 keys",
    innerX,
    cursor,
  );
  cursor += 30;

  // Lantern oil: the cost of wandering. Bottles in the maze refill it.
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.fillStyle = COLOURS.muted;
  ctx.fillText("🪔  LANTERN OIL", innerX, cursor);
  ctx.textAlign = "right";
  ctx.fillStyle = game.oil < 25 ? COLOURS.danger : COLOURS.ink;
  ctx.font = "800 17px system-ui, sans-serif";
  ctx.fillText(`${Math.ceil(game.oil)}%`, innerX + 272, cursor);
  cursor += 10;
  ctx.fillStyle = "#12293d";
  ctx.beginPath();
  ctx.roundRect(innerX, cursor, 272, 15, 7);
  ctx.fill();
  const oilWidth = Math.max(0, Math.min(1, game.oil / RULES.oilStart)) * 272;
  const oilGradient = ctx.createLinearGradient(innerX, 0, innerX + 272, 0);
  oilGradient.addColorStop(0, game.oil < 25 ? "#ff7a6b" : "#f5a623");
  oilGradient.addColorStop(1, "#ffd98a");
  ctx.fillStyle = oilGradient;
  if (oilWidth > 4) {
    ctx.beginPath();
    ctx.roundRect(innerX, cursor, oilWidth, 15, 7);
    ctx.fill();
  }
  cursor += 36;

  // Compass pulses remaining.
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = COLOURS.muted;
  ctx.fillText("🧭  COMPASS  [Space]", innerX, cursor);
  ctx.textAlign = "right";
  ctx.font = "800 19px system-ui, sans-serif";
  ctx.fillStyle = COLOURS.ink;
  ctx.fillText("◆".repeat(game.compassLeft) + "◇".repeat(RULES.compassPulsesPerDepth - game.compassLeft), innerX + 272, cursor);
  cursor += 34;

  // The filling-in map.
  ctx.font = "800 16px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = COLOURS.ink;
  ctx.fillText("MAP", innerX, cursor);
  ctx.font = "500 12.5px system-ui, sans-serif";
  ctx.fillStyle = COLOURS.muted;
  ctx.fillText("fills in as you walk", innerX + 52, cursor);
  cursor += 10;
  drawMinimap(ctx, game, innerX, cursor, 272, 196);
  cursor += 210;

  // Controls, always on screen.
  ctx.font = "600 13px system-ui, sans-serif";
  ctx.fillStyle = COLOURS.muted;
  const lines = [
    "Move  WASD / arrow keys",
    "Chalk mark  click floor near you",
    "Compass pulse  Space    Pause  P",
    "Restart  R    Mute  M",
  ];
  for (const line of lines) {
    ctx.fillText(line, innerX, cursor);
    cursor += 19;
  }
}

// Objective strip above the maze, plus transient banner/message lines.
export function drawObjectiveBar(ctx, game) {
  const { x, y, w } = VIEW.field;
  ctx.fillStyle = "rgba(13,28,44,0.92)";
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, 24, w, 54, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = COLOURS.goldBright;
  ctx.font = "800 19px system-ui, sans-serif";
  const objective = gateIsOpen(game)
    ? "Gate open — reach the golden EXIT!"
    : `Find ${RULES.keysPerDepth} brass keys to open the golden gate`;
  ctx.fillText(objective, x + 20, 58);

  ctx.textAlign = "right";
  ctx.fillStyle = COLOURS.ink;
  ctx.font = "800 19px system-ui, sans-serif";
  ctx.fillText(`⏱ ${formatClock(game.elapsedSeconds)}   👣 ${game.steps} steps`, x + w - 20, 58);
  void y;

  if (game.now < game.bannerUntil) {
    ctx.textAlign = "center";
    ctx.font = "900 40px Georgia, serif";
    ctx.fillStyle = "rgba(6,18,30,0.72)";
    const bw = ctx.measureText(game.banner).width + 56;
    ctx.beginPath();
    ctx.roundRect(VIEW.field.x + (VIEW.field.w - bw) / 2, 118, bw, 62, 14);
    ctx.fill();
    ctx.fillStyle = COLOURS.goldBright;
    ctx.fillText(game.banner, VIEW.field.x + VIEW.field.w / 2, 160);
  }

  if (game.now < game.messageUntil && game.message) {
    ctx.font = "700 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    const mw = ctx.measureText(game.message).width + 40;
    ctx.fillStyle = "rgba(6,18,30,0.85)";
    ctx.strokeStyle = COLOURS.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(VIEW.field.x + (VIEW.field.w - mw) / 2, 648, mw, 40, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLOURS.ink;
    ctx.fillText(game.message, VIEW.field.x + VIEW.field.w / 2, 674);
  }
}
