// v2.24: pilots draw the real aviation template, and a work skill is
// never shown as a separator-stripped id ('Aviationpilot work').
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { assignCareerWork, renderCareerWorkHtml, ensureCareerWork } = await import('../src/systems/careerWork.js');

function employedState(track, title) {
  const S = createNewLifeState({ seed: 7, country: 'egypt', birthYear: 2000, gender: 'm' });
  ensureExtendedState(S);
  S.year = 2025; S.month = 3;
  S.career.employed = true;
  S.career.job = { title, track, employer: 'Test Co', startYear: 2022 };
  ensureCareerWork(S);
  return S;
}

// 1. The pilot track resolves to the aviation template: flying skill, flying work.
{
  const S = employedState('aviation_pilot', 'Cadet Pilot');
  const w = assignCareerWork(S);
  assert.equal(w.skillId, 'flying');
  assert.equal(w.skillLabel, 'Flying');
  assert.ok(/fly|flight|land|sector|weather/i.test(w.title + ' ' + w.detail), 'pilot work is about flying: ' + w.title);
}

// 2. New skill records carry a readable label and the render uses it.
{
  const S = employedState('aviation_pilot', 'Cadet Pilot');
  assignCareerWork(S);
  const rec = S.career.workSkills.flying;
  assert.equal(rec.label, 'Flying');
  const html = renderCareerWorkHtml(S);
  assert.ok(html.includes('Flying'), 'render names the Flying skill');
  assert.ok(!/Aviationpilot|craft_/.test(html), 'no stripped id leaks into the render');
}

// 3. A generic track still gets readable words on the record.
{
  const S = employedState('submarine_welding', 'Submarine Welder');
  const w = assignCareerWork(S);
  assert.ok(/^craft_/.test(w.skillId), 'generic template still keyed by craft id');
  const rec = S.career.workSkills[w.skillId];
  assert.equal(rec.label, 'Submarine Welding work');
  const html = renderCareerWorkHtml(S);
  assert.ok(html.includes('Submarine Welding work'), 'render uses the stored label');
  assert.ok(!/Submarinewelding/.test(html));
}

// 4. A legacy record without a stored label re-derives from the current track.
{
  const S = employedState('aviation_pilot', 'Cadet Pilot');
  S.career.workSkills.craft_aviationpilot = { level: 32, lastUsedIdx: S.year * 12 + S.month };
  const html = renderCareerWorkHtml(S);
  assert.ok(html.includes('Aviation Pilot work 32%'), 'legacy craft id renders as words: ' + html.match(/Skills that grow by doing[^<]*/)?.[0]);
  assert.ok(!/Aviationpilot/.test(html));
}

// 5. The same legacy record still resolves after a job change, via trackExperience.
{
  const S = employedState('engineering', 'Site Engineer');
  S.career.trackExperience = { aviation_pilot: 2, engineering: 1 };
  S.career.workSkills.craft_aviationpilot = { level: 33, lastUsedIdx: S.year * 12 + S.month };
  const html = renderCareerWorkHtml(S);
  assert.ok(html.includes('Aviation Pilot work 33%'), 'legacy craft id resolves from trackExperience: ' + html.match(/Skills that grow by doing[^<]*/)?.[0]);
  assert.ok(!/Aviationpilot/.test(html));
}

console.log('PASS v224-work-skill-labels');
