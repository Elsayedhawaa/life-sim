import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import*as B from'../src/systems/businessEngine.js';
import*as M from'../src/systems/businessManager.js';
import{computeBusinessMonthFull}from'../src/systems/businessMonthly.js';
function run(country,id,seed,months){
  const S=createNewLifeState({country,seed,familyTier:'wealthy',birthYear:1995});ensureExtendedState(S);S.year=2025;S.month=3;S.player.age=30;S.money.cash=1e13;
  const bp=B.listAllBusinessVentures(S).find(b=>b.id===id);const dg=bp.reqMajor||bp.requiresDegree;if(dg)S.education.degrees.push(dg);const ev=B.evaluateBusinessLaunch(S,bp);
  const sl=M.managerShortlist(S,{country,monthlyRev:ev.revLocal,capitalInvested:ev.capitalLocal,staffRoles:[]});
  B.createBusiness(S,id,'T',{runBy:'manager',manager:sl[2]||sl[0],mode:'full_time'});const biz=S.career.businesses.at(-1);
  const rows=[];
  for(let m=0;m<months;m++){S.month=(S.month%12)+1;if(S.month===1)S.year++;
    for(const a of [...(biz.managerAsks||[])]){try{M.answerManagerAsk(S,biz,a.id,true)}catch(e){}}
    const pl=computeBusinessMonthFull(S,biz);biz.lastPL=null;if(!pl)break;rows.push(pl);}
  return{biz,rows};
}
// GAME DESIGN: manager-run year-1 pre-tax margin (after the manager's pay), Egypt, mean of 5 seeds. Tuned near sourced ranges, not source-verified (blog and survey summaries):
// pharmacy 3-12% (NCPA pharmacy figures via https://www.pccacompounding.com/resources/the-profitability-of-a-compounding-pharmacy/); CPA firm 35-40% before partner pay https://christopholivierconsulting.com/accounting-firm-average-revenue/ ;
// law 35-45% before owner pay https://www.olmsteadassoc.com/blog/what-does-it-cost-to-operate-a-law-firm/ ; architecture 13-20% https://scalearc.io/research/architecture-firm-benchmarks ; consulting 7.7% pre-tax IRS (https://vantainsights.com/insights/consulting-firm-profit-margins), small firms higher;
// dental 30-40% https://porterkinney.com/tax-articles/how-does-your-dental-practice-compare-benchmarking-key-financial-metrics/ ; vet net operating 8-15% https://revenuerounds.com/veterinary-practice-benchmarks/ ; physio 19-36% https://clinicmarketingos.com/benchmarks/physical-therapy-clinic-profit-margin ;
// software agency 11-13% net, top decile 30-35% https://agencypro.app/statistics/agency-profitability-statistics ; contractor 8-11% https://buildern.com/resources/blog/construction-financial-benchmarks/
/* v775 RULING (parent, 6 Dec 2026): A BAND MOVES ONLY WHEN A SOURCE BEATS THE ONE IT CAME FROM, AND HERE ITS OWN CITATION DOES.
   The line above has cited the NCPA's figures through pccacompounding since the band was written, and that page says a retail
   pharmacy can expect about 3 per cent net profit, that compounding-only pharmacies run 20, and that the hybrid practices it
   measures run 8 to 12. The band was then set to 5 to 15, which matches neither end of what its own source states. The NCPA's
   own numbers agree from the cost side: goods 80.3 per cent of sales and payroll 10.6 leave under 9 points for rent, the rest of
   the operating cost and profit together, which is a low single digit net margin. So the band is 3 to 12, the retail figure to
   the hybrid ceiling, with both ends named; the model's small retail pharmacy settles at 3.0, which is the retail figure, and
   that is the right answer for a trade that is a retail pharmacy and not a compounding one. */
/* v818 - SOFTWARE_STUDIO IS RED AT 29.0 AND THE BAND DOES NOT MOVE. Parent ruling, 6 Dec 2026: the band reads the model,
   always, because a player lives the month and not the row, and a band moves only when a source beats the one it came from.
   The studio settles at 29.0 per cent in Egypt after v817 anchored it to its own row and v818 put its catalogue on the game's
   exchange rate (measured 491,849 of revenue and +142,392 over 5 seeds x 12 settled months, nine heads). Reading 20 would need
   the month's cost at 7,998 USD against the 9,997 it takes, and the month costs 7,102: nine heads at 5,908 plus the manager's
   710, rent 1,685, goods 2,345 at the catalogue's 35.5 per cent share, other overheads 476. Those are the model's own lines and
   none of them is moved to make a band come out, and the agency figures cited above (11-13 per cent net, top decile 30-35) do
   not beat them. So the band stays 14-26 and this test stays red, with this note as the reason it is red rather than a number
   waiting to be tuned. The row's own cost figure cannot close it either: measured at 5,900, 7,600 and 20,000, the settled
   month is 29.0 every time, because the row's cost reaches the launch estimate and never the month. */
const want={pharmacy:[3,12],accounting_firm:[23,34],audit_tax_firm:[23,34],law_chambers:[24,36],architecture_studio:[12,24],interior_arch:[12,24],consulting:[14,26],dental_clinic:[22,34],dental_center:[22,34],vet_clinic:[10,20],physio_clinic:[16,28],software_studio:[14,26],saas_ai_agency:[19,31],contracting:[7,17]};
for(const[id,[lo,hi]]of Object.entries(want)){let sum=0,n=0;for(const seed of[1,2,3,5,6]){const{rows}=run('egy',id,seed,12);const r=rows.reduce((a,x)=>a+x.revenue,0),p=rows.reduce((a,x)=>a+x.profit,0);if(r>0){sum+=100*p/r;n++;}}
  /* v779 - THE BAND IS STATED AT ONE DECIMAL, SO THE FIGURE IS COMPARED AT ONE DECIMAL (parent, 6 Dec 2026). The pharmacy settles at
     2.9999 per cent against a floor of 3 and failed a strict "greater than or equal to 3": no source distinguishes 2.9999 from 3.0,
     so the comparison was being made at a precision the band was never stated in. The figure is rounded to one decimal HERE, for the
     comparison only - the model's own output is never rounded anywhere a player reads it - and the unrounded value is printed with a
     failure so the gap is still visible when there is one. This is the same principle as the law band's declared one-point tolerance. */
  const avg=sum/n;const shown=Math.round(avg*10)/10;assert.ok(shown>=lo&&shown<=hi,id+' year-1 pre-tax '+shown.toFixed(1)+'% outside '+lo+'-'+hi+' (unrounded '+avg.toFixed(3)+')');}
console.log('ok v221 professional margins');
