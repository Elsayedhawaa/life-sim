// w458: the call button says which call it is.
// A relative who lives in another country used to get the same "Call" button as a relative down the
// road, so the player could not tell a long call abroad from a local one. One action (npc-call), two
// labels: "Call" inside your own country, "Long Call Abroad" outside it. The energy cost is flat in
// the engine, so the label splits on location only and the cost chip keeps printing the real energy.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderPeopleTabHtml } = await import('../src/ui/views.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');
const { SOCIAL_ENERGY_COSTS } = await import('../src/systems/socialEnergy.js');

function stateWith(country, personCountry) {
  const S = createNewLifeState({ country, city: country === 'egy' ? 'Cairo' : 'Austin', year: 2026, playerName: 'Tester' });
  ensureExtendedState(S);
  S.year = 2026;
  S.player.age = 34;
  const id = Object.keys(S.people).find(k => S.people[k].role !== 'player');
  const p = S.people[id];
  p.age = 66;
  p.residenceCountry = personCountry;
  p.city = personCountry === country ? p.city : 'Singapore';
  return { S, id };
}

/* Buttons for one person, as the card renders them. */
function callButtons(S, id) {
  const html = renderPeopleTabHtml(S);
  const out = [];
  const re = new RegExp(`<button[^>]*data-action="npc-call"[^>]*data-id="${id}"[^>]*>([\\s\\S]*?)</button>`, 'g');
  let m;
  while ((m = re.exec(html))) out.push(m[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
  return out;
}

/* Every country: the pair splits on where the person lives, never on anything else. */
/* v459: this list used to carry codes that are not markets in COUNTRIES at
   all ('are' is the UAE passport code, and pak, nga, ken, zaf, mex, phl and
   idn are not in the roster), so those eight ran on Egypt's profile without
   saying so. It now covers every real market exactly once. */
const countries = COUNTRY_IDS;
for (const c of countries) {
  const home = stateWith(c, c);
  const homeLabels = callButtons(home.S, home.id);
  assert.equal(homeLabels.length, 1, `${c}: a same-country person should carry exactly one call button, got ${JSON.stringify(homeLabels)}`);
  assert.ok(/^Call/.test(homeLabels[0]), `${c}: a same-country call should read "Call", got "${homeLabels[0]}"`);

  const away = stateWith(c, c === 'usa' ? 'gbr' : 'usa');
  const awayLabels = callButtons(away.S, away.id);
  assert.equal(awayLabels.length, 1, `${c}: an abroad person should carry exactly one call button, got ${JSON.stringify(awayLabels)}`);
  assert.ok(/^Long Call Abroad/.test(awayLabels[0]), `${c}: an abroad call should read "Long Call Abroad", got "${awayLabels[0]}"`);
  assert.ok(!/^Call\b/.test(awayLabels[0]), `${c}: an abroad call still reads plain "Call"`);
}

/* The two labels are the same action, so the handler and the energy stay untouched. */
const { S, id } = stateWith('egy', 'sau');
const html = renderPeopleTabHtml(S);
assert.ok(html.includes(`data-action="npc-call" data-id="${id}"`), 'the call button lost its action');
assert.ok(!/data-action="npc-call-abroad"/.test(html), 'the label split turned into a second action');
const { energyCostFor } = await import('../src/systems/socialEnergy.js');
assert.equal(energyCostFor('call', S, S.people[id]), SOCIAL_ENERGY_COSTS.call, 'the abroad call must cost the same energy as a local one');
assert.equal(SOCIAL_ENERGY_COSTS.call, 1, 'the flat call cost moved; the label comment and the test both assume 1');

/* The journal still names the country on an abroad call, so the two records agree. */
const { callPerson } = await import('../src/systems/soulEngine.js');
S.money.cash = 1000000;
S.player.vitals.energy = 100;
const call = callPerson(S, id);
assert.ok(call.ok, 'the call itself failed: ' + call.msg);
const line = S.journal.map(e => e.text || e.msg || '').filter(t => /called .* in /.test(t)).pop() || '';
assert.ok(line, 'the journal should name where the person lives; entries: ' + JSON.stringify(S.journal.slice(-3).map(e => e.text || e.msg)));

console.log('w458 ok');
