import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const DATA_DIR = path.resolve(ROOT, 'node_modules/hanzi-writer-data');
const OUT_DIR = path.resolve(ROOT, 'resources/dictionaries');
const OUT_FILE = path.join(OUT_DIR, 'hanzi-strokes.json.gz');

if (!fs.existsSync(DATA_DIR)) {
  console.error('Missing node_modules/hanzi-writer-data. Run `npm install` first.');
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const files = fs
  .readdirSync(DATA_DIR)
  .filter((name) => name.endsWith('.json') && name !== 'package.json' && name !== 'all.json');

const bundle = {};
let count = 0;

for (const file of files) {
  const char = file.slice(0, -'.json'.length);
  if (Array.from(char).length !== 1) continue;
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
    if (Array.isArray(parsed.strokes) && Array.isArray(parsed.medians)) {
      bundle[char] = {
        strokes: parsed.strokes,
        medians: parsed.medians,
        ...(Array.isArray(parsed.radStrokes) ? { radStrokes: parsed.radStrokes } : {}),
      };
      count += 1;
    }
  } catch {
    // Skip malformed file
  }
}

const jsonStr = JSON.stringify(bundle);
const gz = zlib.gzipSync(Buffer.from(jsonStr, 'utf8'), { level: 9 });
fs.writeFileSync(OUT_FILE, gz);

console.log(
  `Packed ${count} Hanzi characters into ${path.relative(ROOT, OUT_FILE)} (${(
    gz.length /
    (1024 * 1024)
  ).toFixed(2)} MB gzipped)`
);
