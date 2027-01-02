import * as fs from 'node:fs';
import * as path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'resources', 'dictionaries');
const DEST_DIR = path.join(ROOT, 'dist', 'dictionaries');

const FILES = ['cedict_1_0_ts_utf-8_mdbg.txt.gz', 'hanzi-strokes.json.gz'];

fs.mkdirSync(DEST_DIR, { recursive: true });

let copied = 0;
for (const file of FILES) {
  const src = path.join(SRC_DIR, file);
  const dest = path.join(DEST_DIR, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    const sizeMb = (fs.statSync(dest).size / (1024 * 1024)).toFixed(2);
    console.log(`[android-assets] Copied ${file} (${sizeMb} MB) -> dist/dictionaries/`);
    copied += 1;
  } else {
    console.warn(`[android-assets] Missing ${src}. Run "npm run setup:data" first.`);
  }
}

if (copied === 0) {
  process.exitCode = 1;
}
