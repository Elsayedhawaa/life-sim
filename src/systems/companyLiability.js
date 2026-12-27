/* Weak19-A: co-owner percentages that sum past the room left by the
   founder paid out more than the residual (external -1,400 on a 1,000
   residual). They scale into the room that exists; nobody is paid
   money the exit did not raise. */
/* Game agreement: company bills come first; founder guarantees uncovered bills.
   Other part-owners receive residual equity and do not guarantee new losses. */
export function exitWaterfall(b,grossFounder,fullGross=null){const share=Math.max(0,Math.min(100,b.equityOwned??100))/100,full=fullGross==null?(share?Math.max(0,Math.round(grossFounder/share)):0):Math.max(0,Math.round(fullGross)),debt=Math.max(0,Math.round(b.debtLocal||0)),debtPaid=Math.min(full,debt),residual=full-debtPaid,proceeds=Math.round(residual*share),othersRaw=[...(b.familyCoOwners||[]),...(b.divorceCoOwners||[])],othersPct=othersRaw.reduce((n,c)=>n+Math.max(0,Number(c.equityPercent)||0),0),room=Math.max(0,100-share*100),scale=othersPct>room&&othersPct>0?room/othersPct:1,others=othersRaw.map(c=>({...c,amount:Math.round(residual*Math.max(0,Number(c.equityPercent)||0)*scale/100)}));return{full,debt,debtPaid,shortfall:debt-debtPaid,residual,proceeds,others,external:Math.max(0,residual-proceeds-others.reduce((n,c)=>n+c.amount,0))};}
export function ownedCompanyNetValue(b,full){const share=Math.max(0,Math.min(100,b.equityOwned??100))/100,debt=Math.max(0,Number(b.debtLocal)||0),value=Math.max(0,Number(full)||0);return value>=debt?Math.round((value-debt)*share):value-debt;}
