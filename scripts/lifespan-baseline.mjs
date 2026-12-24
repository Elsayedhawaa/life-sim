/* Lifespan baseline: a measurement tool, deliberately NOT a gate test.

   It runs a fixed set of 20 seeded lives and prints the death age each
   one reached, so two trees can be compared life by life:

     node scripts/lifespan-baseline.mjs                 # print this tree's ages
     node scripts/lifespan-baseline.mjs --compare       # diff against the fixture
     node scripts/lifespan-baseline.mjs --write-fixture # regenerate the fixture

   The fixture (tests/fixtures/lifespan-baseline.json) records the ages
   main produced on 2026-12-24. Those numbers are NOT a contract: any
   change that adds, removes or reorders a card past 60 legitimately
   moves them while the mortality roll still reads the scene stream.
   The property worth checking is the one this tool exists for: the same
   20 lives, run the same way, should produce the same ages whether or
   not a card is inserted past 60. Do not add this to
   scripts/release-gate-files.txt. */
import { readFileSync, writeFileSync } from 'node:fs';

globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const hunt = await import('./bug-hunt-lib.mjs');

const SPECS = [];
{
  let i = 0;
  for (const country of ['uae', 'egy', 'usa', 'gbr', 'jpn']) {
    for (let s = 1; s <= 4; s++) {
      i++;
      SPECS.push({
        country,
        wealthClass: ['poor', 'middle', 'rich'][s % 3],
        birthYear: 1960 + ((s * 7) % 40),
        seed: 1000 + s * 977 + i,
        gender: s % 2 ? 'm' : 'f'
      });
    }
  }
}

const FIXTURE = new URL('../tests/fixtures/lifespan-baseline.json', import.meta.url);

const measure = () => SPECS.map(spec => {
  const r = hunt.runLife(spec);
  return { ...spec, diedAge: r.diedAge, endedBy: r.endedBy, finalAge: r.finalAge };
});

const rows = measure();

if (process.argv.includes('--write-fixture')) {
  writeFileSync(FIXTURE, JSON.stringify({ note: 'main d5158265, 2026-12-24; regenerate with node scripts/lifespan-baseline.mjs --write-fixture', lives: rows }, null, 2) + '\n');
  console.log('wrote', FIXTURE.pathname, rows.length, 'lives');
} else if (process.argv.includes('--compare')) {
  const base = JSON.parse(readFileSync(FIXTURE, 'utf8')).lives;
  let moved = 0;
  for (let i = 0; i < base.length; i++) {
    const a = base[i], b = rows[i];
    if (a.diedAge !== b.diedAge) {
      moved++;
      console.log(`${b.country} ${b.wealthClass} b${b.birthYear} seed ${b.seed}: ${a.diedAge} -> ${b.diedAge}`);
    }
  }
  console.log(`${moved} of ${base.length} lives moved`);
} else {
  for (const r of rows) console.log(`${r.country} ${r.wealthClass} b${r.birthYear} seed ${r.seed}: ${r.diedAge}`);
}
