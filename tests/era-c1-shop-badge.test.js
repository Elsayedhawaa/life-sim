/* era-c1 0010: the "New this year" badge on the rendered card follows shopLaunchedIn like the pill and filter. Before: at 1960 all 28 cards on the page carried the badge while the pill read "0 new". The era control is hidden when it would hold only "ALL YEARS". */
import assert from 'node:assert/strict';
const store=new Map();globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(String(k),String(v)),removeItem:k=>store.delete(k)};
globalThis.window={addEventListener(){},scrollTo(){}};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {renderLifestyleTabHtml}=await import('../src/ui/views.js');
const render=(year,ui={})=>{const S=createNewLifeState({seed:777,country:'egy',birthYear:year-30,familyTier:'middle',gender:'m',ambition:'entrepreneur'});ensureExtendedState(S);S.year=year;S.month=1;S.player.age=30;
 return renderLifestyleTabHtml(S,{lifeSub:'shop',shopCat:'all',shopQuery:'',...ui});};
const badges=h=>(h.match(/<span class="shop-era">New this year<\/span>/g)||[]).length;
const cards=h=>(h.match(/data-action="buy-shop-item"/g)||[]).length;
const h60=render(1960);
assert.ok(cards(h60)>0,'cards render at 1960');
assert.equal(badges(h60),0,'1960: no card carries the badge');
assert.ok(!/data-filter="shopEra"/.test(h60),'1960: the era control is not drawn, it would hold only ALL YEARS');
assert.ok(cards(render(1960,{shopEra:'new'}))>0,'1960 with a stale "new" choice: the list is not left empty');
const h98=render(1998);
/* the unfiltered page lists only the first 28 cards, so the 6 launches are counted through the filter */
const n98=render(1998,{shopEra:'new'});
assert.equal(badges(n98),6,'1998: exactly the 6 recorded launches carry the badge, on the card');
assert.ok(badges(h98)>=1&&badges(h98)<=6,'1998 unfiltered: a badge appears only on launch cards');
assert.ok(/data-filter="shopEra"/.test(h98)&&/value="new"/.test(h98),'1998: control and option present');
assert.equal(cards(n98),6,'1998 filter: the same 6 cards');
assert.equal(badges(render(1961)),0);
console.log('shop badge ok');
