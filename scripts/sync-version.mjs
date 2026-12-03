// Sets the app version from the number of commits on the current branch: 1.<commits>.0
// Usage: node scripts/sync-version.mjs [--next]   (--next counts the commit you are about to make)
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const count = Number(execSync('git rev-list --count HEAD', { cwd: root }).toString().trim()) + (process.argv.includes('--next') ? 1 : 0);
const version = `1.${count}.0`;

for (const file of ['mobile/package.json', 'mobile/app.json']) {
  const p = join(root, file);
  const raw = readFileSync(p, 'utf8');
  const next = raw.replace(/("version":\s*")[^"]+(")/, `$1${version}$2`);
  if (next !== raw) writeFileSync(p, next);
}
console.log(`version -> ${version}`);
