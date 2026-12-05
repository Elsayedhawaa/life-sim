/* era-c1 0010: the "New this year" badge on the rendered card follows shopLaunchedIn like the pill and filter. Before: at 1960 all 28 cards on the page carried the badge while the pill read "0 new". The era control is hidden when it would hold only "ALL YEARS". */
import assert from 'node:assert/strict';
const store=new Map();globalThis.localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(String(k),String(v)),removeItem:k=>store.delete(k)};
globalThis.window={addEventListener(){},scrollTo(){}};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {renderLifestyleTabHtml}=await import('../src/ui/views.js');
const {SHOP_MEGA_CATALOG,shopAvailableIn,brandStockedIn,shopLaunchedIn}=await import('../src/data/megaCarsAndShop.js');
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
/* v676j: the unfiltered page prints every card the pill counts, so the badges on it must add up to the pill */
const n98=render(1998,{shopEra:'new'});
/* v676s: the badge follows the shelf, so it counts the launches the shop actually stocks. Seven rows launch in 1998 and the
   seventh is the IKEA TERTIAL lamp, which no Cairo shop sold until IKEA opened there in 2013. The expected number comes from
   the same helpers the shop reads, so this test cannot drift away from what the shop does. */
const launches98=SHOP_MEGA_CATALOG.filter(i=>shopAvailableIn(i,1998)&&shopLaunchedIn(i,1998)&&brandStockedIn(i.brand,'egy',1998)).length;
assert.equal(launches98,6,'1998: seven rows launch and six are stocked in Egypt');
assert.equal(badges(n98),launches98,'1998: exactly the stocked launches carry the badge, on the card');
assert.ok(badges(h98)>=1&&badges(h98)<=launches98,'1998 unfiltered: a badge appears only on launch cards');
assert.ok(/data-filter="shopEra"/.test(h98)&&/value="new"/.test(h98),'1998: control and option present');
assert.equal(cards(n98),launches98,'1998 filter: the same stocked launch cards');
/* v676j: the grid no longer stops at 28 cards, so a launch card is on the unfiltered page. The badge count must
   reconcile with the pill's own count rather than with the old cap. Updated for v676j, not a fault fixed. */
const pillNew=h=>Number((h.match(/hud-pill">\d+ items · \d+ · (\d+) new/)||[])[1]);
const h61=render(1961);
assert.equal(badges(h61),pillNew(h61),'1961: the badges on the cards add up to the pill\'s new count');
assert.equal(badges(h98),pillNew(h98),'1998 unfiltered: the badges on the cards add up to the pill\'s new count');
console.log('shop badge ok');
