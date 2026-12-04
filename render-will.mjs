const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
import fs from 'node:fs';
const { createNewLifeState, ensureExtendedState, createPerson } = await import('/tmp/lsw/src/core/schema.js');
const { renderLegacyScreenHtml } = await import('/tmp/lsw/src/ui/views.js');
const { estateSettlement } = await import('/tmp/lsw/src/systems/estateShares.js');
function build({ label, country, religion, named }) {
  const S = ensureExtendedState(createNewLifeState({ seed: 41, country, birthYear: 1960 }));
  S.year = 2024; S.month = 6; S.player.religion = religion; S.money.cash = 400000; S.money.savings = 1200000;
  const wife = createPerson(S, { firstName: 'Nour', familyName: S.player.familyName, gender: 'f', role: 'wife', birthYear: 1964 }); wife.age = S.year - 1964;
  S.people[wife.id] = wife; S.relations.spouseIds = [wife.id];
  const kids = [];
  for (const [g, n, by] of [['m', 'Karim', 1990], ['f', 'Salma', 1994]]) {
    const c = createPerson(S, { firstName: n, familyName: S.player.familyName, gender: g, role: 'child', birthYear: by }); c.age = S.year - by;
    c.alive = true; S.people[c.id] = c; S.relations.childIds.push(c.id); kids.push(c);
  }
  S.willPlan = { charityPct: 0, primaryHeirId: named ? kids[1].id : null, draftedYear: 2024 };
  S.player.alive = false; S.gameOver = true; S.player.deathCause = 'natural causes';
  const st = estateSettlement(S, 'player');
  const html = `<!DOCTYPE html><html><head><base href="file:///tmp/lsw/"><link rel="stylesheet" href="file:///tmp/lsw/styles/main.css"></head><body data-theme="light"><main style="max-width:980px;margin:24px auto;padding:20px">${renderLegacyScreenHtml(S)}</main></body></html>`;
  fs.writeFileSync(`/downloads/${label}.html`, html);
  console.log(label, st.law, st.lines.map(l => `${l.name} ${l.amount} ${(l.fraction*100).toFixed(2)}%`).join(' | '));
}
build({ label: 'will-usa-family', country: 'usa', religion: 'christian', named: false });
build({ label: 'will-usa-named', country: 'usa', religion: 'christian', named: true });
