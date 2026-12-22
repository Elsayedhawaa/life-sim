/* Food varies with recorded nights. Housing/utilities do not shrink
   linearly, and court support remains a separate obligation. A custody
   split with a parent who has since died is no split at all: the child
   eats here full time, not three nights in fourteen forever. */
export function childFoodEquivalent(S){return(S.relations.childIds||[]).reduce((n,id)=>{const ch=S.people[id];if(!ch?.alive||ch.age>=18||ch.residenceCountry!==S.country)return n;if(ch.custody){const other=ch.custody.otherParentId?S.people[ch.custody.otherParentId]:null;if(other&&!other.alive)return n+1;return n+Math.max(0,Math.min(14,ch.custody.playerNightsPer14||0))/14;}return n+(!ch.householdWith||ch.householdWith==='player'?1:0);},0);}

/* Adult children who actually live at home eat from this household too.
   Unknown legacy residence is not guessed; explicit move/leftHome data wins. */
export function residentAdultChildren(S){return(S.relations.childIds||[]).map(id=>S.people[id]).filter(ch=>ch?.alive&&ch.age>=18&&ch.residenceCountry===S.country&&ch.leftHome!==true&&(ch.householdWith==='player'||!ch.householdWith&&ch.leftHome===false));}
