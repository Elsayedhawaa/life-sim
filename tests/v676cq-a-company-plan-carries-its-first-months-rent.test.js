// A company pays its first month's rent the moment it is created, so the plan that says what opening costs has to carry it: "To open"
// is the cash the press takes, and the rent is named beside it with the unit it is for. The rent comes off the projection the total
// already comes from, not from a district quote a company never has.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const be = await import('../src/systems/businessEngine.js');
const { renderLaunchScreen } = await import('../src/ui/businessScreens.js');
const num = t => Number(String(t).replace(/[^\d−-]/g, '').replace('−', '-'));
const mk = (c) => { const S = createNewLifeState({ seed: 7, country: c, birthYear: 1990, familyTier: 'wealthy', gender: 'm' }); ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 9e8; return S; };
for (const c of ['gbr', 'usa', 'egy']) {
  const card = mk(c);
  const html = renderLaunchScreen(card, be.findVentureRow(card, 'enterprise_facility'), {});
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const toOpen = num((html.match(/To open<\/span><strong>([^<]*)/) || [])[1]);
  assert.ok(toOpen > 0, `${c}: the company plan prints what opening costs: ${text.slice(0, 200)}`);
  // what the engine actually takes when the company is created
  const press = mk(c);
  const cash0 = press.money.cash;
  const made = be.createBusiness(press, 'enterprise_facility', 'P', { mode: 'full_time' });
  assert.ok(made && made.biz, `${c}: the facility can be created`);
  const spent = Math.round(cash0 - press.money.cash);
  assert.equal(toOpen, spent, `${c}: "To open" is the cash the press takes (${toOpen} against ${spent})`);
  const rent = Math.round(Number((made.biz.premises || {}).monthlyRentLocal) || 0);
  assert.ok(rent > 0, `${c}: the company opens with a rent`);
  assert.match(text, new RegExp(`First month's rent: [\\d,]+ [A-Z]{3} for ${(made.biz.premises || {}).label}`), `${c}: the plan names the month of rent and the unit it is for`);
  const rentNote = num((text.match(/First month's rent: ([\d,]+)/) || [])[1]);
  assert.equal(rentNote, rent, `${c}: the note prints the rent the engine charges`);
  assert.ok(!/First stock:/.test(text), `${c}: a company buys no stock at the press`);
}
console.log('PASS v676cq-a-company-plan-carries-its-first-months-rent');
