/* The Team tab put a bare "Skill 74" tile beside "Manager 940 EGP"; the manager's own skill is 72. The tile is the roster's average. */
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const bs = await import('../src/ui/businessScreens.js');
const S = createNewLifeState({ country: 'egy', seed: 9, birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5;
const e = (id, role, skill) => ({ id, name: 'P' + id, gender: 'm', role, wageLocal: 400, morale: 70, skill, hiredYear: 1997, hiredMonth: 1, hoursPerWeek: 40 });
const biz = { id: 'b1', typeId: 'cafe', name: 'Cafe', country: 'egy', figuresCurrency: 'egy', level: 1, brandValue: 1000, repeatRate: 0.5, monthlyRev: 30000, monthlyCost: 20000, capitalInvested: 50000, totalCapitalIn: 50000,
  staff: [e('1', 'barista', 80), e('2', 'waiter', 74), e('3', 'cashier', 68), e('4', 'manager', 72)], manager: { name: 'Hassan', skill: 72, wage: 940 }, history: [] };
S.career.businesses = [biz];
const html = bs.renderBusinessWorkspace(S, biz, 'team');
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.ok(/Team skill 74/.test(text), 'the average of 80, 74, 68, 72 is 73.5, printed 74 and it is labelled as the team: ' + (text.match(/People[^]{0,120}/) || [''])[0]);
assert.ok(!/Manager [^ ]+ EGP Skill /.test(text), 'a bare Skill tile does not sit beside the Manager tile');
console.log('v223 T-team: the Team tab labels its skill tile as the team - OK');
