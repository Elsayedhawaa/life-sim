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
assert.match(thin,/Thin margin if a manager runs it/);assert.match(thin,/With a manager, expected full-time sales of 52,040 USD\/mo leave only 1,103 USD after about 50,937 USD\/mo of costs/);assert.doesNotMatch(thin,/Loss risk/);
console.log('PASS v221-loss-risk-wording');
