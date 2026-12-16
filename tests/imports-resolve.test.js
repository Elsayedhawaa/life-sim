/* Import resolution: no test imports src/main.js (the ones that mention it read it as text),
   so a broken browser entry passed a green gate and shipped nothing. This test loads nothing:
   it resolves every relative import under src/ and checks each named import against that
   module's exports, which is the check that would have caught it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = [];
(function walk(d) {
  for (const e of readdirSync(d)) {
    const p = resolve(d, e);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js')) files.push(p);
  }
})(resolve(root, 'src'));

const exportsOf = new Map();
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  const names = new Set();
  for (const m of src.matchAll(/export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z0-9_$]+)/g)) names.add(m[1]);
  for (const m of src.matchAll(/export\s+(?:const|let|var)\s+([^;]+);/g))
    for (const part of m[1].split(',')) {
      const n = part.trim().split('=')[0].trim();
      if (/^[A-Za-z0-9_$]+$/.test(n)) names.add(n);
    }
  for (const m of src.matchAll(/export\s*\{([^}]*)\}/g))
    for (const part of m[1].split(',')) {
      const t = part.trim().split(/\s+as\s+/);
      const n = (t[1] || t[0] || '').trim();
      if (n) names.add(n);
    }
  if (/export\s+default/.test(src)) names.add('default');
  exportsOf.set(f, names);
}

test('every relative import under src/ resolves to a real module and export', () => {
  const faults = [];
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)) {
      const names = m[1].replace(/\/\*[\s\S]*?\*\//g, '').split(',')
        .map(x => x.trim().split(/\s+as\s+/)[0].trim()).filter(Boolean);
      const spec = m[2];
      if (!spec.startsWith('.')) continue;
      const target = resolve(dirname(f), spec);
      if (!exportsOf.has(target)) { faults.push(`${relative(root, f)} -> ${spec} (no such module)`); continue; }
      const have = exportsOf.get(target);
      for (const n of names) if (!have.has(n)) faults.push(`${relative(root, f)} imports ${n} from ${spec}`);
    }
  }
  assert.deepEqual(faults, [], `unresolved imports:\n${faults.join('\n')}`);
});
