// v224: the Doctors & hospitals operation list is read for a man and for a woman. Breast augmentation, ovarian drilling, tube surgery and
// endometriosis excision are not offered to a man; varicocele repair is not offered to a woman; the rest are. "Rhinoplasty (nose)" prints
// as "Rhinoplasty". Inline fixture.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const V = await import('../src/ui/views.js');
const page = g => { const S = sc.createNewLifeState({ seed: 3, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: g }); sc.ensureExtendedState(S); S.year = 2005; S.month = 5; S.player.age = 30; return V.renderLifestyleTabHtml(S, { lifeSub: 'medical' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
const m = page('m'), f = page('f');
for (const w of ['Breast Augmentation', 'Ovarian Drilling', 'Fallopian Tube Surgery', 'Endometriosis Excision']) { assert.ok(!m.includes(w), 'a man is not offered ' + w); assert.ok(f.includes(w) || w === 'Breast Augmentation', 'a woman is offered ' + w); }
assert.ok(f.includes('Breast Augmentation'), 'a woman is offered breast augmentation');
assert.ok(m.includes('Varicocele Repair') && !f.includes('Varicocele Repair'), 'varicocele repair is for a man only');
assert.ok(m.includes('Mastectomy') && f.includes('Mastectomy'), 'mastectomy stays for both');
assert.ok(m.includes('Rhinoplasty') && !m.includes('(nose)'), 'rhinoplasty prints as its name');
const n = (m.match(/books once he has found the cause \((\d+)\)/) || [])[1]; assert.ok(n, 'the held-back list is there');
console.log('v224 surgery list fits the player - OK');
