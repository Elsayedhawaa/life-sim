/* Visible nonsense sweep 2026-12-17: live-screen defects, whole sentences. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(k) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const views = await import('../src/ui/views.js');

function life(age = 53, year = 2074) {
  const S = createNewLifeState({ seed: 4242, country: 'egy', birthYear: year - age, familyTier: 'rich', gender: 'f' });
  ensureExtendedState(S);
  S.year = year; S.month = 1; S.player.age = age; S.money.cash = 153380828;
  S.education.stage = 'completed'; S.education.highSchoolScore = 65;
  return S;
}

/* Float leak + parents-pay at 53 + public budget label + study abroad sentence. */
{
  const html = views.renderEducationTabHtml(life(), {});
  assert.ok(!/score [\d.]+\/100 is [\d.]{6,}/.test(html), 'no raw float in score sentence');
  assert.match(html, /is 28\.3 below the entry index 93\.3\/100|below the entry index/);
  assert.match(html, /At your age this is your own bill\./);
  assert.ok(!html.includes('parents can pay from savings'), 'no parents-pay wording at 53');
  assert.match(html, /Public budgets are similar at public universities; the entry index is what differs\./);
  assert.match(html, /paid from your own money or a university fees award\./);
}

/* Developer canonical names + only best cash plan + doubled area. */
{
  assert.equal(views.canonicalDeveloperName('TMG'), 'Talaat Moustafa Group');
  assert.equal(views.canonicalDeveloperName('Talaat Moustafa Group'), 'Talaat Moustafa Group');
  assert.equal(views.canonicalDeveloperName('ORA'), 'ORA Developers');
  assert.equal(views.canonicalDeveloperName('Ora Developers'), 'ORA Developers');
  const plans = views.visiblePaymentPlans('egy', 2074);
  assert.equal(plans.filter(p => Number(p.years) === 0).length, 1, 'one cash plan');
  const html = views.renderRealEstateTabHtml(life(), { reSub: 'compounds' });
  assert.ok(!html.includes('(90 m²) (90 m²)'), 'no doubled area');
  assert.ok(!html.includes('Pay all cash (10% off)'), 'worse cash discount hidden');
  assert.ok(!html.includes('Pay all cash (5% off)'), 'worse cash discount hidden');
  assert.equal((html.match(/_big/g) || []).length, 0, 'no duplicate selected-unit art');
}

/* Shop future successor + selected tile CSS + more-choices grid + one count. */
{
  const html = views.renderLifestyleTabHtml(life(), { lifeSub: 'shop', shopCat: 'phone' });
  assert.match(html, /current model/);
  assert.ok(!html.includes('iPhone 16 Pro Max'), '2024 model not sold by name in 2074');
  assert.equal((html.match(/cataloguePagerHtml/g) || []).length, 0);
  const css = fs.readFileSync('styles/main.css', 'utf8');
  assert.match(css, /\.shop-category\.selected \.muted\{color:#dbe4f0\}/);
  assert.match(css, /\.shop-more-actions\{display:grid/);
  assert.match(css, /\.npc-grid > details\[open\] \{ grid-column: 1 \/ -1; \}/);
}

/* Orphan pending person stands in People list. */
{
  const S = life(40, 2026);
  S.people.essam_test = { id: 'essam_test', firstName: 'Essam', fullName: 'Essam Samir', age: 45, alive: true, role: 'friend', gender: 'm',
    rel: { affection: 50, trust: 50, respect: 50, closeness: 50 }, vitals: { health: 80, happiness: 70 },
    mind: { pending: { kind: 'money', amount: 8200 } }, career: {}, residenceCountry: 'egy' };
  const html = views.renderPeopleTabHtml(S, { peopleSub: 'circle' });
  assert.match(html, /Essam Samir · Age 45/);
}

/* Quiet years get no review card; car variants carry no nested Buy. */
{
  const main = fs.readFileSync('src/main.js', 'utf8');
  assert.match(main, /A year with nothing recorded gets no card/);
  const src = fs.readFileSync('src/ui/views.js', 'utf8');
  assert.match(src, /Also sold as \$\{vs\.map\(v => esc\(v\.label\)\)\.join\(', '\)\} — search that name to buy it\./);
  assert.ok(!src.includes('Also sold as:'), 'old nested-buy variant line gone');
}

console.log('visible-nonsense-2026-12-17: all assertions passed');
