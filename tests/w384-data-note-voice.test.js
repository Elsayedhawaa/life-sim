// v384: rendered data-table fields (insurance-law notes, fee notes, unemployment notes,
// every export of the data files) carry no dev voice. Deep-walks the exports.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const BAD = /GAME DESIGN|game anchor|\bGame (cash|limit|rule)\b|\bmodell?ed\b|\bgame (number|tax|month|tuition|pathway|model|rule|policy|budget|route|care|split)\b|simplified game|first noticed|unsourced|\bgames? (?!(?:boy|room))[a-z]|game (relief|effects|rent|models)/i;
const SKIP_KEYS = new Set(['src', 'foundedSrc', 'source', 'basis']); // basis/source are provenance notes, not rendered text
const found = new Set();
const walk = (v, where, depth = 0) => {
  if (depth > 7 || v == null) return;
  if (typeof v === 'string') { if (BAD.test(v)) found.add(`${where}: ${v.slice(0, 120)}`); return; }
  if (typeof v !== 'object') return;
  for (const [k, x] of Object.entries(v)) { if (SKIP_KEYS.has(k)) continue; walk(x, `${where}.${k}`, depth + 1); }
};
const dir = new URL('../src/data/', import.meta.url);
for (const f of fs.readdirSync(dir).filter(n => n.endsWith('.js') && n !== 'megaCareerEduMedical.js' && n !== 'anchorRegister.js')) {
  let mod; try { mod = await import(new URL(f, dir)); } catch { continue; }
  for (const [name, val] of Object.entries(mod)) if (typeof val === 'object') walk(val, `${f}:${name}`);
}
assert.equal(found.size, 0, 'dev voice in data fields:\n' + [...found].slice(0, 40).join('\n'));
const { CAR_INSURANCE_LAW, CAR_INSURANCE_LAW_DEFAULT } = await import('../src/data/megaCarsAndShop.js');
assert.ok(Object.values(CAR_INSURANCE_LAW).every(r => !BAD.test(r.note)) && !BAD.test(CAR_INSURANCE_LAW_DEFAULT.note), 'traffic-fine notes are plain');
console.log('w384 ok');
