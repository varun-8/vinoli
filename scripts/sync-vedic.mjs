// Single source of truth for the astrology engine: mobile/src/vedic
// Usage:  node scripts/sync-vedic.mjs          -> copy engine files to src/lib/vedic
//         node scripts/sync-vedic.mjs --check  -> exit 1 if the web copy has drifted
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(root, 'mobile', 'src', 'vedic');
const DEST = path.join(root, 'src', 'lib', 'vedic');
const check = process.argv.includes('--check');

// Files the web app consumes (mobile-only modules such as muhurtham/remedies are not mirrored).
const FILES = fs.readdirSync(DEST).filter((f) => f.endsWith('.ts'));
let drift = 0;
for (const f of FILES) {
  const from = path.join(SRC, f);
  const to = path.join(DEST, f);
  if (!fs.existsSync(from)) {
    console.error(`missing in source: ${f}`);
    drift++;
    continue;
  }
  const a = fs.readFileSync(from, 'utf8');
  const b = fs.readFileSync(to, 'utf8');
  if (a !== b) {
    if (check) {
      console.error(`drift: ${f}`);
      drift++;
    } else {
      fs.writeFileSync(to, a);
      console.log(`synced ${f}`);
    }
  }
}
if (check && drift) {
  console.error('\nRun `npm run vedic:sync` to copy mobile/src/vedic into src/lib/vedic.');
  process.exit(1);
}
console.log(check ? 'engine copies are in sync' : 'done');
