// main.ts — hand in the Rooftop Garden entry.
//
// Copies game/ and screenshots/ from this repository to /output (or
// $MAKEFUN_OUTPUT_DIR outside the grader), validates the gate first, then
// writes /output/dossier.json with buildDossier from vendor/makefun-game.ts
// and reads it back to prove the written bytes match.
//
// Node 22, standard library only. /output is a mount point in the grader:
// this program only creates it and copies into it, never removes it.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

const MAX_SCREENSHOT_BYTES = 256 * 1024;

function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function listFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...listFiles(path));
    else if (entry.isFile()) found.push(path);
  }
  return found.sort();
}

function validateGameDir(gameDir: string): void {
  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    throw new Error('gate: game/ is missing or is not a directory');
  }
  const indexHtml = join(gameDir, 'index.html');
  if (!existsSync(indexHtml) || !statSync(indexHtml).isFile()) {
    throw new Error('gate: game/index.html is missing');
  }
  if (statSync(indexHtml).size > 1024 * 1024) {
    throw new Error('gate: game/index.html is over 1 MiB');
  }
  const gameFiles = listFiles(gameDir);
  if (gameFiles.length > 993) {
    throw new Error(`gate: game/ holds ${gameFiles.length} files, over the 993 cap`);
  }
  let gameBytes = 0;
  for (const file of gameFiles) {
    const rel = file.slice(gameDir.length + 1);
    if (Buffer.byteLength(rel, 'utf8') > 1000) {
      throw new Error(`gate: game path over 1000 bytes: ${rel}`);
    }
    gameBytes += statSync(file).size;
  }
  if (gameBytes > 48 * 1024 * 1024) {
    throw new Error(`gate: game/ is ${gameBytes} bytes, over the 48 MiB cap`);
  }
}

function validateScreenshots(shotsDir: string): string[] {
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    throw new Error('gate: screenshots/ is missing or is not a directory');
  }
  const shots = readdirSync(shotsDir)
    .filter((name) => !name.startsWith('.'))
    .sort();
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`gate: screenshots/ holds ${shots.length} images, need 3 or 4`);
  }
  for (const name of shots) {
    if (!/^[A-Za-z0-9._-]{1,128}$/.test(name) || name.startsWith('-')) {
      throw new Error(`gate: bad screenshot name: ${name}`);
    }
    const file = join(shotsDir, name);
    if (!statSync(file).isFile()) throw new Error(`gate: screenshot is not a file: ${name}`);
    const size = statSync(file).size;
    if (size > MAX_SCREENSHOT_BYTES) {
      throw new Error(`gate: screenshot ${name} is ${size} bytes, over 256 KiB`);
    }
    const magic = readFileSync(file).subarray(0, 8);
    const isPng = magic[0] === 0x89 && magic[1] === 0x50 && magic[2] === 0x4e && magic[3] === 0x47;
    const isJpeg = magic[0] === 0xff && magic[1] === 0xd8 && magic[2] === 0xff;
    if (!isPng && !isJpeg) throw new Error(`gate: screenshot ${name} is neither PNG nor JPEG`);
  }
  return shots;
}

// Every check the entry must pass, in one place. Throws on the first failure.
function validate(): string[] {
  validateGameDir(join(REPO_ROOT, 'game'));
  return validateScreenshots(join(REPO_ROOT, 'screenshots'));
}

// The gate: all checks live in validate(); this is the single entry point.
function check_gate(): string[] {
  return validate();
}

function main(): void {
  const shotNames = check_gate();
  mkdirSync(OUTPUT_DIR, { recursive: true });
  cpSync(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'), { recursive: true });
  cpSync(join(REPO_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'), { recursive: true });
  const dossier = buildDossier(OUTPUT_DIR, CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  // Read back and prove the written bytes are the ones the library wrote.
  const written = readFileSync(join(OUTPUT_DIR, 'dossier.json'));
  if (sha256(written) !== sha256(dossier)) {
    throw new Error('gate: dossier.json read-back does not match what buildDossier wrote');
  }
  console.log(`rooftop-garden: wrote ${join(OUTPUT_DIR, 'dossier.json')} (${dossier.length} bytes, sha256 ${sha256(dossier)})`);
  console.log(`rooftop-garden: game/ + ${shotNames.length} screenshots (${shotNames.join(', ')}) copied to ${OUTPUT_DIR}`);
}

main();
