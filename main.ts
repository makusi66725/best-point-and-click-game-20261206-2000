// Senja Harbour: The Last Ferry — entrypoint.
//
// Run from the entry directory (`node main.ts`): stages the playable game and
// its screenshots into the output directory, then asks the vendored dossier
// builder to describe the entry. The scorer rebuilds the same dossier from
// the same files, so this program writes exactly what buildDossier returns.
//
//   MAKEFUN_OUTPUT_DIR   where the staged entry goes (default /output)
//
// When the staged tree breaks a dossier rule, every broken rule is printed
// (one line each), then the builder's own error, and the program exits 1.

import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  type Dirent,
  type Stats,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

/** The caps the bounty gate hands the dossier builder. */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

/** The first bytes of a PNG file. */
const PNG_PREFIX = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** The first bytes of a JPEG file. */
const JPEG_PREFIX = [0xff, 0xd8, 0xff];
/** A screenshot name: letters, digits and . _ -, 1 to 128 characters, never starting with . or -. */
const SHOT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/** What an image's first bytes say it is: 'png', 'jpeg', or null when neither. */
function imageKind(head: Uint8Array): 'png' | 'jpeg' | null {
  if (PNG_PREFIX.every((b, i) => head[i] === b)) return 'png';
  if (JPEG_PREFIX.every((b, i) => head[i] === b)) return 'jpeg';
  return null;
}

/** The entry directory: the folder this file lives in. */
const ENTRY_DIR = dirname(fileURLToPath(import.meta.url));
/** Where the staged entry and dossier.json go. */
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

/** Stage one file, directory or link from src to dest, creating parents as needed. */
function stageOne(src: string, dest: string): void {
  const info: Stats = lstatSync(src);
  if (info.isSymbolicLink()) {
    rmSync(dest, { force: true });
    symlinkSync(readlinkSync(src), dest);
    return;
  }
  if (info.isDirectory()) {
    mkdirSync(dest, { recursive: true });
    for (const name of readdirSync(src)) stageOne(join(src, name), join(dest, name));
    return;
  }
  if (info.isFile()) {
    copyFileSync(src, dest);
    return;
  }
  throw new Error(`cannot stage ${src}: not a file, directory or symbolic link`);
}

/** Stage game/ and screenshots/ below the output directory. */
function stageEntry(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  mkdirSync(join(OUT_DIR, 'screenshots'), { recursive: true });
  const gameSrc = join(ENTRY_DIR, 'game');
  if (existsSync(gameSrc)) stageOne(gameSrc, join(OUT_DIR, 'game'));
  const shotsSrc = join(ENTRY_DIR, 'screenshots');
  if (existsSync(shotsSrc)) stageOne(shotsSrc, join(OUT_DIR, 'screenshots'));
}

/** Everything the builder would refuse about the staged game/ tree, one line per broken rule. */
function gameComplaints(): string[] {
  const found: string[] = [];
  const gameDir = join(OUT_DIR, 'game');
  let root: Stats;
  try {
    root = lstatSync(gameDir);
  } catch {
    found.push('game/: no such directory — a game is a directory of static files, its index.html at its root');
    return found;
  }
  if (!root.isDirectory()) {
    found.push('game/: not a directory — a game is a directory of static files');
    return found;
  }

  const maxFiles = CAPS.game_max_files ?? Infinity;
  const maxBytes = CAPS.game_max_bytes ?? Infinity;
  let entries = 0;
  let total = 0;
  let filesReported = false;
  let bytesReported = false;
  let indexBytes: number | null = null;
  let indexIsDir = false;

  const walk = (rel: string): void => {
    let children: Dirent[];
    try {
      children = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
    } catch (err) {
      found.push(`game/${rel === '' ? '' : `${rel}/`}: cannot be read (${(err as Error).message})`);
      return;
    }
    for (const child of children.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      const path = rel === '' ? child.name : `${rel}/${child.name}`;
      const pathBytes = Buffer.byteLength(path, 'utf8');
      if (pathBytes > GAME_PATH_MAX_BYTES) {
        found.push(`game/${path}: a path of ${pathBytes} bytes, over the ${GAME_PATH_MAX_BYTES} allowed (game_path_max_bytes)`);
      }
      entries += 1;
      if (entries > maxFiles && !filesReported) {
        filesReported = true;
        found.push(`game/: holds more than the ${maxFiles} files and directories allowed (game_max_files)`);
      }
      if (child.isDirectory()) {
        if (path === 'index.html') indexIsDir = true;
        walk(path);
      } else if (child.isFile()) {
        const size = lstatSync(join(gameDir, path)).size;
        total += size;
        if (total > maxBytes && !bytesReported) {
          bytesReported = true;
          found.push(`game/: its files come to more than the ${maxBytes} bytes allowed (game_max_bytes)`);
        }
        if (path === 'index.html') indexBytes = size;
      } else {
        found.push(`game/${path}: a symbolic link or special file — game/ holds plain files and directories only`);
      }
    }
  };
  walk('');

  if (indexBytes === null) {
    found.push(
      indexIsDir
        ? 'game/index.html: a directory, not the page'
        : 'game/index.html: no such file — a game is a directory of static files, its index.html at its root',
    );
  } else if (indexBytes > INDEX_HTML_MAX_BYTES) {
    found.push(`game/index.html: ${indexBytes} bytes, over the ${INDEX_HTML_MAX_BYTES} a page may be`);
  }
  return found;
}

/** Everything the builder would refuse about the staged screenshots/, one line per broken rule. */
function shotComplaints(): string[] {
  const found: string[] = [];
  const shotsDir = join(OUT_DIR, 'screenshots');
  let root: Stats;
  try {
    root = lstatSync(shotsDir);
  } catch {
    found.push('screenshots/: no such directory — an entry hands in 3 or 4 renders of its game, the first by name the cover');
    return found;
  }
  if (!root.isDirectory()) {
    found.push('screenshots/: not a directory — an entry hands in 3 or 4 renders of its game');
    return found;
  }
  let names: string[];
  try {
    names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch (err) {
    found.push(`screenshots/: cannot be read (${(err as Error).message})`);
    return found;
  }
  if (names.length === 0) {
    found.push('screenshots/: holds no image — the first is the cover');
    return found;
  }
  const maxShots = Math.min(CAPS.screenshots?.max ?? Infinity, DOSSIER_MAX_IMAGES);
  if (names.length > maxShots) {
    found.push(`screenshots/: holds ${names.length} files, over the ${maxShots} allowed`);
  }
  const maxShotBytes = Math.min(CAPS.screenshots?.max_bytes ?? Infinity, DOSSIER_MAX_BYTES);
  for (const name of names) {
    if (!SHOT_NAME.test(name)) {
      found.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const file = join(shotsDir, name);
    const size = lstatSync(file).size;
    if (size > maxShotBytes) {
      found.push(`screenshots/${name} is ${size} bytes, over the ${maxShotBytes} allowed`);
      continue;
    }
    const head = readFileSync(file).subarray(0, 8);
    if (imageKind(head) === null) {
      found.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return found;
}

/** Stage the entry, build its dossier, and write dossier.json. */
function main(): void {
  stageEntry();
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(OUT_DIR, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      for (const line of [...gameComplaints(), ...shotComplaints()]) console.error(line);
      console.error(err.message);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  const target = join(OUT_DIR, 'dossier.json');
  writeFileSync(target, dossier);
  console.log(`wrote ${target} (${dossier.length} bytes)`);
}

main();
