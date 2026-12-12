// Lantern Deep — entry point. Wires input, state and rendering together,
// owns the menu / pause / win / lose overlays and the animation loop.

import { COLOURS, DEPTHS, RULES, VIEW } from "./config.js";
import { createGame, fireCompass, formatClock, startRun, toggleChalk, updateGame } from "./state.js";
import { drawBackdrop, drawKeyIcon, drawWorld, fieldGeometry } from "./render.js";
import { drawObjectiveBar, drawPanel } from "./minimap.js";
import { createInput } from "./input.js";
import { runAutotest, stageShot } from "./staging.js";
import { sound } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get("seed") || "", 10) || 20261212;
const game = createGame(seed);

const START_BUTTON = { x: 340, y: 520, w: 300, h: 64 };
const AGAIN_BUTTON = { x: 340, y: 540, w: 300, h: 60 };

function insideButton(button, x, y) {
  return x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h;
}

const input = createInput(canvas, {
  onCompass: () => fireCompass(game),
  onPauseToggle: () => {
    if (game.screen === "playing") {
      game.screen = "paused";
      sound.click();
    } else if (game.screen === "paused") {
      game.screen = "playing";
      sound.click();
    }
  },
  onRestart: () => {
    if (game.screen !== "menu") {
      startRun(game);
      sound.click();
    }
  },
  onMuteToggle: () => {
    const nowMuted = sound.toggleMute();
    if (!nowMuted && game.screen === "playing") sound.startAmbient();
  },
  onConfirm: () => {
    if (game.screen === "menu" || game.screen === "won" || game.screen === "lost") {
      startRun(game);
      sound.click();
    } else if (game.screen === "paused") {
      game.screen = "playing";
    }
  },
  onClick: (x, y) => {
    sound.unlock();
    if (game.screen === "menu" && insideButton(START_BUTTON, x, y)) {
      startRun(game);
      sound.click();
      return;
    }
    if ((game.screen === "won" || game.screen === "lost") && insideButton(AGAIN_BUTTON, x, y)) {
      startRun(game);
      sound.click();
      return;
    }
    if (game.screen !== "playing") return;
    const geo = fieldGeometry(game);
    const cellX = Math.floor((x - geo.x) / geo.tile);
    const cellY = Math.floor((y - geo.y) / geo.tile);
    toggleChalk(game, cellX, cellY);
  },
});

function dimField(alpha = 0.62) {
  ctx.fillStyle = `rgba(4,12,22,${alpha})`;
  ctx.fillRect(0, 0, VIEW.field.x + VIEW.field.w + 24, VIEW.height);
}

function drawButton(button, label) {
  const gradient = ctx.createLinearGradient(button.x, button.y, button.x, button.y + button.h);
  gradient.addColorStop(0, "#f5c542");
  gradient.addColorStop(1, "#d99426");
  ctx.fillStyle = gradient;
  ctx.strokeStyle = "#ffe08a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(button.x, button.y, button.w, button.h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#3a2703";
  ctx.font = "900 25px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, button.x + button.w / 2, button.y + button.h / 2 + 9);
}

function drawMenu() {
  dimField(0.66);
  const centre = (VIEW.field.x + VIEW.field.w) / 2 + 14;
  ctx.textAlign = "center";

  // Lantern emblem above the title.
  const glow = ctx.createRadialGradient(centre, 128, 4, centre, 128, 90);
  glow.addColorStop(0, "rgba(255,205,110,0.55)");
  glow.addColorStop(1, "rgba(255,180,80,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(centre, 128, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3d2c14";
  ctx.beginPath();
  ctx.roundRect(centre - 21, 96, 42, 58, 7);
  ctx.fill();
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath();
  ctx.roundRect(centre - 13, 106, 26, 38, 5);
  ctx.fill();
  ctx.strokeStyle = "#8a6a34";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(centre, 94, 15, Math.PI, 0);
  ctx.stroke();

  ctx.fillStyle = COLOURS.goldBright;
  ctx.font = "900 76px Georgia, serif";
  ctx.fillText("LANTERN DEEP", centre, 248);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = "600 21px system-ui, sans-serif";
  ctx.fillText("A flooded maze, three brass keys, one golden gate.", centre, 288);

  ctx.font = "500 18.5px system-ui, sans-serif";
  ctx.fillStyle = "#cfe3f2";
  const howTo = [
    "Explore 3 depths of the drowned labyrinth. On each depth,",
    "collect 3 brass keys to unlock the golden EXIT gate.",
    "Your map fills in as you walk — but lantern oil burns down",
    "with time. Grab oil bottles, chalk your route, and spend",
    "compass pulses wisely. Run dry and the dark wins.",
  ];
  howTo.forEach((line, i) => ctx.fillText(line, centre, 338 + i * 27));

  drawKeyIcon(ctx, centre - 120, 492, 30);
  drawKeyIcon(ctx, centre, 492, 30);
  drawKeyIcon(ctx, centre + 120, 492, 30);

  drawButton(START_BUTTON, "▶  START EXPLORING");
  ctx.fillStyle = COLOURS.muted;
  ctx.font = "600 16px system-ui, sans-serif";
  ctx.fillText("WASD / arrows move · click floor = chalk · Space = compass · P pause · R restart · M mute", centre, 622);
  ctx.fillText("or press Enter", centre, 648);
}

function drawEndScreen(won) {
  dimField(0.7);
  const centre = (VIEW.field.x + VIEW.field.w) / 2 + 14;
  ctx.textAlign = "center";
  ctx.fillStyle = won ? COLOURS.goldBright : COLOURS.danger;
  ctx.font = "900 64px Georgia, serif";
  ctx.fillText(won ? "YOU ESCAPED!" : "THE LANTERN DIED", centre, 190);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = "600 21px system-ui, sans-serif";
  ctx.fillText(
    won
      ? "Through the golden gate, out of the flooded deep."
      : "The oil ran dry in the dark. The maze keeps its secrets… this time.",
    centre,
    232,
  );

  const stats = [
    ["Total time", formatClock(game.elapsedSeconds)],
    ["Steps taken", String(game.steps)],
    ["Brass keys collected", String(game.keysTotalCollected)],
    ["Depths cleared", won ? `${DEPTHS.length} / ${DEPTHS.length}` : `${game.depthIndex} / ${DEPTHS.length}`],
    ["Lantern oil left", `${Math.ceil(game.oil)}%`],
  ];
  ctx.font = "600 20px system-ui, sans-serif";
  stats.forEach(([label, value], i) => {
    const y = 306 + i * 42;
    ctx.textAlign = "right";
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText(label, centre - 24, y);
    ctx.textAlign = "left";
    ctx.fillStyle = COLOURS.goldBright;
    ctx.font = "800 22px system-ui, sans-serif";
    ctx.fillText(value, centre + 24, y);
    ctx.font = "600 20px system-ui, sans-serif";
  });

  drawButton(AGAIN_BUTTON, won ? "↻  EXPLORE AGAIN" : "↻  TRY AGAIN");
  ctx.textAlign = "center";
  ctx.fillStyle = COLOURS.muted;
  ctx.font = "600 16px system-ui, sans-serif";
  ctx.fillText("or press Enter", centre, 632);
  void RULES;
}

function drawPaused() {
  dimField(0.55);
  const centre = (VIEW.field.x + VIEW.field.w) / 2 + 14;
  ctx.textAlign = "center";
  ctx.fillStyle = COLOURS.goldBright;
  ctx.font = "900 56px Georgia, serif";
  ctx.fillText("PAUSED", centre, 350);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = "600 19px system-ui, sans-serif";
  ctx.fillText("Press P or Esc to keep exploring · R to restart", centre, 392);
}

let autotestLines = null;
if (params.get("autotest") === "1") {
  autotestLines = runAutotest(game);
  document.title = autotestLines.join(" | ");
}

const shot = params.get("shot");
if (shot) stageShot(game, shot);

function render() {
  drawBackdrop(ctx, game);
  drawWorld(ctx, game);
  drawObjectiveBar(ctx, game);
  drawPanel(ctx, game);
  if (game.screen === "menu") drawMenu();
  else if (game.screen === "paused") drawPaused();
  else if (game.screen === "won") drawEndScreen(true);
  else if (game.screen === "lost") drawEndScreen(false);

  if (autotestLines) {
    ctx.fillStyle = "rgba(0,0,0,0.88)";
    ctx.fillRect(40, 40, 900, 40 + autotestLines.length * 26);
    ctx.fillStyle = "#7dff9a";
    ctx.font = "600 17px monospace";
    ctx.textAlign = "left";
    autotestLines.forEach((line, i) => ctx.fillText(line, 60, 76 + i * 26));
  }
}

let lastTimestamp = performance.now();
function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  if (!game.frozen) updateGame(game, input, dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
