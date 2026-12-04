// main.ts — the entrypoint of the Vela Drift entry (Node 22, standard
// library only). It hands the game in: copies this repository's game/ and
// screenshots/ to /output and writes /output/dossier.json with buildDossier
// from the kit's vendored library. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Fail fast with a plain message when a hand-in folder is missing. */
function verifyInputs(root) {
  for (const name of ['game', 'screenshots']) {
    if (!existsSync(join(root, name))) {
      throw new Error(`main.ts: ${name}/ is missing beside main.ts`);
    }
  }
  if (!existsSync(join(root, 'game', 'index.html'))) {
    throw new Error('main.ts: game/index.html is missing');
  }
}

verifyInputs(here);

// The scorer's own caps (competition.yaml's gate): only text_max_bytes shapes
// the dossier's bytes; the others refuse an entry the scorer would refuse —
// more than 4 screenshots or one over 256 KiB, more than 993 entries in
// game/ or 48 MiB of game files in all, or a path under game/ over 1000
// bytes. game/ counts beside /output's own 1000-entry cap, its screenshots/
// and dossier.json.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; the grader keeps a run's output
  // from you, so a local run (above) is where you read this before you submit.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
