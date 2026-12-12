// Lantern Deep — shared constants: canvas layout, depths, palette.

export const VIEW = {
  width: 1280,
  height: 720,
  // Play field (the maze) on the left, information panel on the right.
  field: { x: 28, y: 92, w: 884, h: 600 },
  panel: { x: 936, y: 24, w: 320, h: 672 },
};

// Three depths: each one bigger, loopier and thirstier than the last.
export const DEPTHS = [
  {
    name: "Depth I — The Drowned Steps",
    cols: 15,
    rows: 11,
    loops: 5,
    oilDrainPerSecond: 0.5,
    theme: {
      floorA: "#1d3a4a",
      floorB: "#17303f",
      grout: "#0d2230",
      wall: "#3d5a6b",
      wallTop: "#6f93a6",
      wallSide: "#223c4b",
      water: "#2e7f9e",
      moss: "#3f9e6e",
      glow: "#ffd98a",
    },
  },
  {
    name: "Depth II — The Sunken Gallery",
    cols: 19,
    rows: 13,
    loops: 8,
    oilDrainPerSecond: 0.58,
    theme: {
      floorA: "#22344e",
      floorB: "#1a2a40",
      grout: "#101d2e",
      wall: "#46587a",
      wallTop: "#8296bd",
      wallSide: "#27354f",
      water: "#3a7fc4",
      moss: "#4aa37a",
      glow: "#ffd98a",
    },
  },
  {
    name: "Depth III — The Golden Deep",
    cols: 23,
    rows: 15,
    loops: 12,
    oilDrainPerSecond: 0.66,
    theme: {
      floorA: "#2c2c4e",
      floorB: "#222240",
      grout: "#14142a",
      wall: "#554d80",
      wallTop: "#968cc4",
      wallSide: "#322c52",
      water: "#4a6fd4",
      moss: "#57b08a",
      glow: "#ffe3a1",
    },
  },
];

export const RULES = {
  keysPerDepth: 3,
  oilBottlesPerDepth: 3,
  oilStart: 100,
  oilBottleRefill: 38,
  compassPulsesPerDepth: 3,
  compassPulseSeconds: 2.6,
  maxChalkMarks: 14,
  playerSpeedCellsPerSecond: 3.4,
  playerRadiusCells: 0.27,
  revealRadiusCells: 2.35,
};

export const COLOURS = {
  ink: "#eaf4ff",
  muted: "#9db8cc",
  gold: "#f5c542",
  goldBright: "#ffe08a",
  brass: "#d9a441",
  panel: "#0d1c2c",
  panelEdge: "#2a4a63",
  danger: "#ff7a6b",
  chalk: "#f4f8ff",
  teal: "#39d0c4",
};
