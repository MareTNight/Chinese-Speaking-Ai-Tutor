import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../resources/dictionaries');
const OUT_FILE = path.join(OUT_DIR, 'cedict_1_0_ts_utf-8_mdbg.txt.gz');
const CEDICT_URL =
  'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz';

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'AI-Chinese-Speaking-Tutor/4.0 (CC-CEDICT Downloader)',
        },
        timeout: 30_000,
      },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          download(res.headers.location, dest).then(resolve).catch(reject);
          return;
        }
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode} downloading ${url}`));
          return;
        }
        const tmpDest = `${dest}.tmp`;
        const out = fs.createWriteStream(tmpDest);
        res.pipe(out);
        out.on('finish', () => {
          out.close(() => {
            fs.renameSync(tmpDest, dest);
            resolve();
          });
        });
        out.on('error', (err) => {
          fs.rmSync(tmpDest, { force: true });
          reject(err);
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('CC-CEDICT download timed out')));
  });
}

fs.mkdirSync(OUT_DIR, { recursive: true });

if (fs.existsSync(OUT_FILE) && fs.statSync(OUT_FILE).size > 1_000_000) {
  const sizeMb = (fs.statSync(OUT_FILE).size / 1048576).toFixed(2);
  console.log(`CC-CEDICT already downloaded: ${OUT_FILE} (${sizeMb} MB)`);
  process.exit(0);
}

console.log(`Downloading official CC-CEDICT (CC BY-SA 4.0) from ${CEDICT_URL}...`);
await download(CEDICT_URL, OUT_FILE);
const stat = fs.statSync(OUT_FILE);
console.log(`Saved ${OUT_FILE} (${(stat.size / 1048576).toFixed(2)} MB)`);
