// Lantern Deep hand-in program.
//
// Copies the playable game and its screenshots next to this file into the
// output directory the grader provides, then builds dossier.json there
// with the vendored helper. Node standard library only; paths are
// resolved from this file's own location, never from the working
// directory, so the program behaves the same wherever it is launched.

import { cp, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildDossier } from "./vendor/makefun-game.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

async function main() {
  // Create the output directory if needed; never remove it or its
  // existing contents beyond the files this program writes.
  await mkdir(outputDir, { recursive: true });

  await cp(path.join(here, "game"), path.join(outputDir, "game"), {
    recursive: true,
    force: true,
  });
  await cp(path.join(here, "screenshots"), path.join(outputDir, "screenshots"), {
    recursive: true,
    force: true,
  });

  const dossier = await buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });

  const dossierPath = path.join(outputDir, "dossier.json");
  if (dossier instanceof Uint8Array) {
    // The helper hands back the finished dossier as raw bytes.
    await writeFile(dossierPath, dossier);
  } else if (typeof dossier === "string") {
    await writeFile(dossierPath, dossier.endsWith("\n") ? dossier : dossier + "\n");
  } else if (dossier !== undefined && dossier !== null) {
    await writeFile(dossierPath, JSON.stringify(dossier, null, 2) + "\n");
  } else if (!existsSync(dossierPath)) {
    throw new Error("buildDossier returned no dossier and wrote no dossier.json");
  }

  console.log(`Lantern Deep hand-in written to ${outputDir}`);
}

await main();
