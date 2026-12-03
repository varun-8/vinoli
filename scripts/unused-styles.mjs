// Reports StyleSheet.create keys that are never referenced as styles.<key> in the same file.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const roots = process.argv.slice(2);
const files = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    if (['node_modules', '.expo', 'dist'].includes(f)) continue;
    const p = join(d, f);
    statSync(p).isDirectory() ? walk(p) : /\.tsx$/.test(f) && files.push(p);
  }
};
roots.forEach(walk);
let total = 0;
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  const m = s.match(/const (\w+) = StyleSheet\.create\(\{([\s\S]*?)\n\}\);/);
  if (!m) continue;
  const [, name, body] = m;
  const keys = [...body.matchAll(/^  (\w+):/gm)].map((x) => x[1]);
  const dead = keys.filter((k) => !s.includes(`${name}.${k}`));
  if (dead.length) {
    total += dead.length;
    console.log(`${f}: ${dead.join(', ')}`);
  }
}
console.log(total ? `${total} unused style entries` : 'no unused style entries');
process.exit(total ? 1 : 0);
