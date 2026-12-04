// v534: the job-offer refusal and the raise refusal say the freeze the way the payslip does (payFreezeSentence), never the old "while the crisis lasts".
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { payFreezeSentence } from '../src/systems/moneyTruth.js';
import { negotiateWithOffer } from '../src/systems/careerMarket.js';
import { requestRaiseOrPromotion } from '../src/systems/careerEducationEngine.js';
const mk = () => { const S = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1990 }); ensureExtendedState(S); S.year = 2023; S.career.employed = true;
  S.career.job = { employer: 'Delta Co', monthlyGross: 20000, performance: 80, payFrozenUntilYear: 2024, payFreezeReason: 'The War in Ukraine' }; return S; };
const S = mk(), one = payFreezeSentence(S.career.job);
S.career.market = S.career.market || {}; 
const r = requestRaiseOrPromotion(S);
assert.equal(r.ok, false); assert.ok(r.msg.includes(one), r.msg); assert.ok(!/crisis lasts|Pay is frozen/.test(r.msg), r.msg);
const T = mk(); const before = T.journal?.length;
try { const { ensureCareerMarket } = await import('../src/systems/careerMarket.js'); ensureCareerMarket(T).offer = { status: 'open', employer: 'Nile Ltd' }; } catch (e) { T.career.market = { offer: { status: 'open', employer: 'Nile Ltd' } }; }
const n = negotiateWithOffer(T);
assert.equal(n.ok, false); assert.ok(n.msg.includes(one) && /Nile Ltd/.test(n.msg), n.msg); assert.ok(!/crisis lasts|Pay is frozen/.test(n.msg), n.msg);
const log = JSON.stringify(T.journal || T.log || '');
assert.ok(log.includes(one) && !/crisis lasts/.test(log), 'the journal line uses the one sentence');
console.log('v534 ok');
/* the yearly-review journal note ("no rise this year") uses the same sentence */
{
  const { tickCareerMonthly } = await import('../src/systems/careerEducationEngine.js');
  const U = mk(); U.player.age = 33; const { CAREER_TRACKS } = await import('../src/data/institutions.js');
  const tk = Object.keys(CAREER_TRACKS)[0];
  Object.assign(U.career.job, { track: tk, level: 0, monthsInRole: 11, monthsAtFirm: 11, performance: 50, payFrozenUntilYear: 2023 });
  const one2 = payFreezeSentence(U.career.job);
  try { tickCareerMonthly(U); } catch (e) { console.log('tick threw', e.message); }
  const lines = JSON.stringify(U.journal || []);
  assert.ok(lines.includes('rise'), 'the yearly review wrote its no-rise note');
  assert.ok(lines.includes(one2) && !/crisis lasts/.test(lines), 'the no-rise note carries the one sentence: ' + lines.slice(0, 300));
}
console.log('v534 note ok');
