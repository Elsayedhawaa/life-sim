// v223: every Sit button names its exam and the fee, and the fee is what sitting charges. A bare "Sit Exam" said neither.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { sitExamOrLicensingBoard } = await import('../src/systems/completeLifeSystems.js');
const { renderEducationTabHtml } = await import('../src/ui/views.js');
const mk = () => { const S = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 2010; S.month = 5; S.player.age = 40; S.money.cash = 50000000; S.education.degrees = ['business']; return S; };
const S = mk();
const html = renderEducationTabHtml(S, {});
const btns = [...html.matchAll(/<button[^>]*data-action="sit-exam" data-kind="(\w+)" data-id="(\w+)"[^>]*>([\s\S]*?)<\/button>/g)].map(m => ({ kind: m[1], id: m[2], text: m[3].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim() }));
assert.ok(btns.length >= 5, 'sit buttons render: ' + btns.length);
for (const b of btns) {
  assert.ok(!/^Sit (Exam|Board)$/.test(b.text), `${b.id} no longer bare: ${b.text}`);
  const m = b.text.match(/^Sit (.+) · ([\d,]+) EGP$/);
  assert.ok(m, `${b.id} says exam and fee: ${b.text}`);
  const T = mk(); const before = T.money.cash;
  sitExamOrLicensingBoard(T, b.kind, b.id);
  const r = sitExamOrLicensingBoard; assert.equal(before - T.money.cash, Number(m[2].replace(/,/g, '')), `${b.id}: the printed fee is what sitting charges (button ${m[2]}, charged ${before - T.money.cash})`);
}
console.log('v223 sit buttons name exam and fee - OK');
