// OPTION B (parent ruling, 11 Dec 2026): where the counter is covered, part-time means owner hours only, and the card says
// exactly that. Where nobody is behind the counter the v806 door cut stands and the card says that instead. No economics
// move with this line: it only names which of the two shops the player is looking at.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness, findVentureRow } = await import('../src/systems/businessEngine.js');
const { partTimeOwnerHoursLine } = await import('../src/systems/businessCostLines.js');
const { renderLaunchScreen } = await import('../src/ui/businessScreens.js');

const life = (country = 'egy') => {
  const S = createNewLifeState({ seed: 7, country, birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
  ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000;
  return S;
};
const shop = (S, type = 'cafe', mode = 'part_time', staff = []) => {
  const r = createBusiness(S, type, 'Fixture', { runBy: 'self', mode });
  assert.ok(r.ok, r.msg);
  const b = r.biz;
  b.mode = mode; delete b.manager;
  b.staff = staff.map(([role, wageLocal], i) => ({ id: 's' + i, name: 'P' + i, role, wageLocal, skill: 50, morale: 70, monthlyHours: 160 }));
  return b;
};
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/* (1) the counter is covered and he is in the country: owner hours only, and the hours are named */
{
  const S = life('egy');
  const b = shop(S, 'cafe', 'part_time', [['chef', 1520], ['waiter', 760]]);
  const line = partTimeOwnerHoursLine(S, b);
  assert.match(line, /Your hours only/, line);
  assert.match(line, /the crew keeps this shop open, so part-time costs you no trade/, line);
  assert.match(line, /frees 22 of your hours/, line);
}

/* (2) the counter is covered but the shop is in a country he is not in: the shop frees no hours he was never spending */
{
  const S = life('egy');
  const b = shop(S, 'cafe', 'part_time', [['chef', 1520], ['waiter', 760]]);
  b.country = 'gbr'; b.figuresCurrency = 'gbr';
  const line = partTimeOwnerHoursLine(S, b);
  assert.match(line, /Your hours only/, line);
  assert.match(line, /your hours are not what the shop runs on/, line);
  assert.ok(!/frees \d+ of your hours/.test(line), 'a shop abroad must not promise to free hours he does not spend there: ' + line);
}

/* (3) nobody is behind the counter: the v806 door cut stands, and the line says so rather than claiming owner hours only */
{
  const S = life('egy');
  const b = shop(S, 'cafe', 'part_time', [['cleaner', 760]]);
  const line = partTimeOwnerHoursLine(S, b);
  assert.match(line, /Nobody but you is behind the counter/, line);
  assert.match(line, /opens the shop 18 of the 40 hours a week/, line);
  assert.match(line, /takings run at 60 per cent/, line);
  assert.ok(!/Your hours only/.test(line), 'nobody is keeping it open, so the door cut is the truth: ' + line);
}

/* (4) full time and a manager-run shop have no owner-hours story to tell */
{
  const S = life('egy');
  assert.equal(partTimeOwnerHoursLine(S, shop(S, 'cafe', 'full_time', [['chef', 1520]])), '', 'full time has no shorter week to explain');
  const S2 = life('egy');
  const m = shop(S2, 'cafe', 'part_time', [['chef', 1520]]);
  m.manager = { name: 'M', wage: 900, skill: 60 };
  assert.equal(partTimeOwnerHoursLine(S2, m), '', 'a manager runs the hours, so none of them are the owner\'s');
}

/* (5) THE CARD CARRIES IT, and it carries the one that is true for the shop the row opens */
{
  const S = life('egy');
  const h = renderLaunchScreen(S, findVentureRow(S, 'cafe'), {});
  const t = text(h);
  assert.match(t, /Your hours only: the crew keeps this shop open, so part-time costs you no trade and frees 22 of your hours\./, 'the launch card names what part-time costs on this shop');
  assert.ok(!/takings follow what the counter can serve/.test(t), 'the old blanket claim is gone: part time does not cut a covered counter\'s trade');
}
console.log('part-time-owner-hours-line ok');
