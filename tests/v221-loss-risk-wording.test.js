// The classic Loss-risk warning says sales may come in higher or lower than the estimate; numbers are unchanged.
import assert from 'node:assert/strict';
const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {findVentureRow,evaluateBusinessLaunch,ventureViabilityWarningHtml}=await import('../src/systems/businessEngine.js');
const S=createNewLifeState({seed:7,country:'usa',birthYear:1990,familyTier:'wealthy',gender:'m'});ensureExtendedState(S);S.year=2025;S.month=3;S.player.age=35;
/* A venture that is genuinely a loss on its own assumptions keeps the classic Loss-risk wording. The usa 2025 retail shop is one:
   assumed part-time sales of 93,290 USD/mo against costs 175 USD/mo higher. (This case used to be the cafe; since 0148/0149 the cafe
   earns a small profit with a manager, so it prints the thin-margin sentence instead and is asserted below.) */
const loss=findVentureRow(S,'retail'),html=ventureViabilityWarningHtml(S,loss,evaluateBusinessLaunch(S,loss));
assert.match(html,/Loss risk/);assert.match(html,/sales may come in higher or lower than this estimate/);assert.match(html,/Scenario check: if sales match the assumed/);
/* The cafe now leaves a small profit with a manager: it must say so, and must not call it a loss. */
const bp=findVentureRow(S,'cafe'),thin=ventureViabilityWarningHtml(S,bp,evaluateBusinessLaunch(S,bp)).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
/* TEST UPDATED FOR THE v663 ROTA RULING, NOT A FAULT FIXED (parent, 4 Dec 2026). The card now quotes the 5-head launch rota, so the
   USA 2025 cafe with a manager costs about 69,473 USD/mo against 52,040 sales: a gap of 17,433, where it used to leave only 1,103
   after 50,937. A loss is not a thin margin, so the card says "Loses money", prints the gap once, and does not offer the manager as
   the obvious move. */
assert.match(thin,/Loses money if a manager runs it/);assert.doesNotMatch(thin,/Thin margin/);assert.match(thin,/With a manager, expected full-time sales of 52,040 USD\/mo leave a gap of 17,433 USD after about 69,473 USD\/mo of costs/);assert.equal((thin.match(/gap of/g)||[]).length,1,'the gap prints once');assert.match(thin,/do not hand it to a manager/);/* also re-derived for the v663 rota: the part-time launch month itself is now a loss on the rota (assumed 31,224 against costs 5,539 higher, and 23,562 higher once part time is cut once, not twice: TEST UPDATED FOR THE ONE-CUT RULING, NOT A FAULT FIXED; the 3-head part-time roster is now paid as hired, no 18/40 on top), so the classic Loss-risk line is correct and is asserted here instead of forbidden */assert.match(thin,/Loss risk/);assert.match(thin,/costs run about 23,562 USD\/mo higher/);
console.log('PASS v221-loss-risk-wording');
