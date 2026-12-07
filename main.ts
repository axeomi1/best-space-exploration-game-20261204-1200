// Starward Survey — the hand-in program (Node 22, standard library only).
//
// What it does, and all it does: take this repository's game/ and
// screenshots/ folders, write them byte for byte into the output folder
// (MAKEFUN_OUTPUT_DIR locally, /output in the grader), then ask the
// vendored make.fun library to build dossier.json from what landed there.
// The library's verdict is final: if it refuses, this program says why on
// stderr and exits 1 without writing a dossier.
//
// Files are copied by reading their bytes and writing them back out, never
// by a filesystem copy: a copy call can carry the source file's read-only
// mode into the output, and the grader's second run must be able to write
// the same bytes again. Every file written here is mode 0644, every
// directory 0755, so two runs of this program produce identical trees.

import {
  chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for this competition, as the kit's RULES.txt states them.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every path under `dir`, relative, sorted so the walk never wanders. */
function listTree(dir: string, base = ''): string[] {
  const found: string[] = [];
  const entries = readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1));
  for (const entry of entries) {
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...listTree(join(dir, entry.name), rel));
    else if (entry.isFile()) found.push(rel);
    else throw new Error(`refusing to hand in ${rel}: not a plain file`);
  }
  return found;
}

/** Write one folder of the repository into the output, byte for byte. */
function handIn(folder: string): void {
  const from = join(repoDir, folder);
  const to = join(outDir, folder);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  chmodSync(to, 0o755);
  const madeDirs = new Set<string>();
  for (const rel of listTree(from)) {
    const target = join(to, rel);
    const parent = target.slice(0, target.lastIndexOf('/'));
    if (!madeDirs.has(parent)) {
      mkdirSync(parent, { recursive: true });
      chmodSync(parent, 0o755);
      madeDirs.add(parent);
    }
    const bytes = readFileSync(join(from, rel));
    writeFileSync(target, bytes);
    chmodSync(target, 0o644);
  }
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  handIn('game');
  if (existsSync(join(repoDir, 'screenshots'))) handIn('screenshots');

  const dossierPath = join(outDir, 'dossier.json');
  rmSync(dossierPath, { force: true });
  try {
    const dossier = buildDossier(outDir, caps);
    writeFileSync(dossierPath, dossier);
    chmodSync(dossierPath, 0o644);
    const stats = statSync(dossierPath);
    console.log(`starward-survey: dossier.json written (${stats.size} bytes)`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`starward-survey: the dossier library refused this entry: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
