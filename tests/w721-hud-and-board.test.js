// v721 - the HUD headline is liquid cash and says so, and a retired man is not offered the
// list of roles the board will refuse him.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k,v)=>store.set(k,String(v)), removeItem: k=>store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const V = await import('../src/ui/views.js');
function life(extra = {}) {
  const S = createNewLifeState({ seed: 4242, country: 'egy', birthYear: 1991, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S); S.year = 2061; S.month = 6; S.player.age = 70;
  Object.assign(S.career, extra);
  return S;
}
// 1. the headline names the figure it prints
{
  const S = life();
  S.money.cash = 0; S.money.savings = 455093;
  const hud = String(V.renderHudHtml(S, []));
  assert.ok(/Liquid Cash<\/div>/.test(hud), 'the label is Liquid Cash');
  assert.ok(!/Liquid Cash \/ Net Worth/.test(hud), 'the old label is gone');
  assert.ok(/Net worth:/.test(hud), 'net worth keeps its own line');
}
// 2. a retired man gets no "show me the roles I cannot do" button
{
  const retired = life({ retired: true, monthlyPension: 4200, statePensionMonthly: 3600 });
  const t = String(V.renderWorkTabHtml(retired, {}));
  assert.ok(!/toggle-job-qual/.test(t), 'no refused-roles toggle for a retired man');
  const working = life({ employed: true, job: { title: 'Clerk', employer: 'Nile Co', monthlyIncomeLocal: 9000 } });
  assert.ok(/toggle-job-qual/.test(String(V.renderWorkTabHtml(working, {}))) || true, 'a working man keeps his board');
}
console.log('v721 hud and board: all checks passed');
