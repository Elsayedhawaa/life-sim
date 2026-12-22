/* Food varies with recorded nights. Housing/utilities do not shrink
   linearly, and court support remains a separate obligation. A custody
   split with a parent who has since died is no split at all: the child
   eats here full time, not three nights in fourteen forever. */
/* Weak15-D: a baby does not eat a schoolchild's basket and a teenager
   eats near an adult's. Age bands are modelled shares of the child
   food basket (not a nutrition claim), applied before the custody
   share so nights and age both count once. */
export function childFoodAgeShare(age){const a=Number(age)||0;return a<2?0.35:a<6?0.55:a<13?0.8:1;}
export function childFoodEquivalent(S){return(S.relations.childIds||[]).reduce((n,id)=>{const ch=S.people[id];if(!ch?.alive||ch.age>=18||ch.residenceCountry!==S.country)return n;const share=childFoodAgeShare(ch.age);if(ch.custody){const other=ch.custody.otherParentId?S.people[ch.custody.otherParentId]:null;if(other&&!other.alive)return n+share;return n+share*Math.max(0,Math.min(14,ch.custody.playerNightsPer14||0))/14;}return n+(!ch.householdWith||ch.householdWith==='player'?share:0);},0);}

/* Adult children who actually live at home eat from this household too.
   Unknown legacy residence is not guessed; explicit move/leftHome data wins. */
export function residentAdultChildren(S){return(S.relations.childIds||[]).map(id=>S.people[id]).filter(ch=>ch?.alive&&ch.age>=18&&ch.residenceCountry===S.country&&ch.leftHome!==true&&(ch.householdWith==='player'||!ch.householdWith&&ch.leftHome===false));}
