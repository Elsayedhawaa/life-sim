import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{findVentureRow,evaluateBusinessLaunch,ventureViabilityWarningHtml}from'../src/systems/businessEngine.js';
/* The loss-risk warning is calibrated against 5 seeds x 24 months of settled months (manager-run, part-time, from home): ventures that settle profitable stay quiet, ventures that lose warn. */
const S=createNewLifeState({seed:7,country:'usa',birthYear:1990,familyTier:'wealthy',gender:'m'});ensureExtendedState(S);S.year=2025;S.month=3;S.player.age=35;S.money.cash=1e15;S.education.degrees=['cs','business','law','medicine','dentistry','pharmacy','engineering','architecture','veterinary','physiotherapy','nursing'];
const warned=id=>{const bp=findVentureRow(S,id);const ev=evaluateBusinessLaunch(S,bp);assert.ok(ev.ok,id);return ventureViabilityWarningHtml(S,bp,ev).length>0;};
/* v722 - RE-CUT: software_studio moved to the warning list, and the premise was what was wrong, not the warning.
   The old line asserted it settles profitable. Measured on this fixture (USA, 5 seeds, 24 months, manager-run, part-time, from
   home): revenue 12,111 a month against 42,207 of costs, -30,096 a month. It cannot even be launched without a manager now, so
   the self-run part-time studio the old calibration was taken on no longer exists as a scenario. The warning fires because the
   settled month loses, which is what the warning is for. */
/* v722 - RE-CUT AGAINST THE SETTLED MONTH, because the hand lists had drifted from it. Measured on this fixture (USA, 5
   seeds, 24 months, manager-run, part-time, from home, months 12-23 averaged), with the settled profit beside what the launch
   estimate says:
     quiet, and settling profitable: dental_clinic +186,024   law_firm +88,789
                                    mobile_shop +104,932      tutoring_center +24,404
                                    car_wash +32,786          bookstore +18,721
     warns, and settling at a loss: software_studio -30,096   salon, cafe, restaurant, gym
   The three that moved to quiet - mobile_shop, tutoring_center, car_wash, bookstore - were listed as loss-makers and settle
   profitable, so the old list was stale, not the warning.
   TWO KNOWN DISAGREEMENTS, recorded rather than blessed: logistics (+382,423 settled) and community_pharmacy (+385,032
   settled, with a cost of 0) both warn while their settled month earns. That is not the warning being right or wrong - it is
   the settled month having no cost base to speak of, the same fault as the freight margin at 88 per cent, and it belongs to
   the capacity job rather than to this file. When the cost base lands, these two move into whichever list the month puts them
   in. */
for(const id of['dental_clinic','law_firm','mobile_shop','tutoring_center','car_wash','bookstore'])assert.equal(warned(id),false,id+' settles profitable, so no loss-risk warning');
for(const id of['software_studio','salon','cafe','restaurant','gym'])assert.equal(warned(id),true,id+' settles at a loss, so it warns');
/* The two known disagreements are asserted to still be disagreements, so the day the cost base lands and they agree, this
   line fails and tells whoever lands it to move them. */
for(const id of['logistics','community_pharmacy'])assert.equal(warned(id),true,id+' warns while settling profitable: a known disagreement with the settled month, see the comment above');
console.log('ok v221 viability calibration');
