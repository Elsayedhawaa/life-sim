/* W108 emotional life trajectories — prototype slice.
   A read-only mirror of the recorded life. Every line derives from records
   the game already keeps (per-person deed memories, contact/drift stamps,
   household, goals). Nothing here invents feelings: a thread appears only
   when its evidence exists, and each line says what it counted.
   Design calls (all GAME DESIGN, disclosed here):
   - No global "life score". The fix queue bans equating single/childless
     status with failure, so the mirror reports threads, never a judgement.
   - Solitude is split into "chosen solitude" (few household bonds but a
     recorded full inner/work life or close friends) vs "isolation" (few
     bonds plus drift/neglect records). Neither is framed as failure.
   - Thresholds: close bond = affection ≥ 70; lapsed = no contact for 24+
     months or an active drift; a thread needs ≥ 2 evidence items (1 for
     bereavement). GAME DESIGN. */
export function computeLifeReflection(S){
  const people=Object.values(S.people||{}).filter(p=>p&&p.id!=='player');
  const friendIds=new Set(S.relations?.friendIds||[]);
  let showedUp=0,letDown=0,closeBonds=0,lapsed=0,lost=0;
  const now=S.year*12+(S.month||1);
  for(const p of people){
    for(const m of (p.rel?.memories||[])){
      if(['helped_money','gift','supported_crisis','visited','kept_promise','proud_moment'].includes(m.kind))showedUp++;
      if(['refused_help','broke_promise','neglected','insulted'].includes(m.kind))letDown++;
    }
    if(p.alive){
      if((p.rel?.affection||0)>=70)closeBonds++;
      /* Lapsed mirrors the game's own drift rule (socialEnergy): friends
         only — family has its own ties — and never on a guessed last
         contact. A friend counts when their drift is already under way
         or a real contact record is 24+ months old. */
      if(friendIds.has(p.id)){
        const drifted=p.rel?.driftState==='drifting'||p.rel?.driftState==='noticed';
        const known=p.rel?.lastContactYear&&!p.rel?.lastContactUnknown;
        const months=known?now-(p.rel.lastContactYear*12+(p.rel.lastContactMonth||1)):null;
        if(drifted||(months!==null&&months>=24))lapsed++;
      }
    }else if((p.rel?.affection||0)>=60||['father','mother','sibling','child','spouse','friend'].includes(p.role))lost++;
  }
  const threads=[];
  if(showedUp>=2)threads.push({id:'showed_up',title:'You showed up for people.',detail:`${showedUp} recorded times you helped, visited, gave, or kept your word.`});
  if(letDown>=2)threads.push({id:'let_down',title:'Some people remember being let down.',detail:`${letDown} recorded times you refused, neglected, or broke your word.`});
  if(closeBonds>=1)threads.push({id:'bonds',title:`${closeBonds} close ${closeBonds===1?'bond':'bonds'} right now.`,detail:'People whose affection for you runs deep.'});
  if(lapsed>=2)threads.push({id:'lapsed',title:`${lapsed} relationships have gone quiet.`,detail:'No contact for over two years, or a drift already under way.'});
  if(lost>=1)threads.push({id:'lost',title:lost===1?'You have lost someone close.':`You have lost ${lost} people close to you.`,detail:'Deaths recorded in your family and close circle.'});
  const single=!S.relations?.spouseIds?.length&&!(S.relations?.childIds||[]).length;
  if(single&&(S.player?.age||0)>=40){
    if(closeBonds>=2)threads.push({id:'solitude',title:'A life lived unmarried, not unloved.',detail:'No spouse or children on record, and real close bonds besides — chosen solitude, not isolation.'});
    else if(lapsed>=2||letDown>=2)threads.push({id:'isolation',title:'Your circle has been narrowing.',detail:'Few close bonds, and quiet or strained relationships on record.'});
  }
  return{threads,hasRecords:showedUp+letDown+lost>0||closeBonds>0};
}
