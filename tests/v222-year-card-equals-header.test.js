// The year card's net-worth line is the header's change over the same twelve months, rising or falling.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const gl = await import('../src/core/gameLoop.js'); const v = await import('../src/ui/views.js');
const S = sc.createNewLifeState({ country: 'egy', seed: 3, birthYear: 1990, gender: 'male' }); sc.ensureExtendedState(S);
const { formatMoney } = await import('../src/data/countries.js');
const cardText = (ey) => { const t = v.renderYearReviewHtml(S, ey).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); const m = /Net worth (grew|fell) (.+?) over the year/.exec(t); return m ? m[1] + ' ' + m[2] : null; };
const said = (n) => (n >= 0 ? 'grew ' : 'fell ') + formatMoney(Math.abs(n), 'egy', true);
const cardLine = (ey) => cardText(ey);
const live = () => Math.round(sc.computeNetWorthLocal(S));
const turn = () => { gl.advanceSingleTurn(S); S.activeScene = null; return live(); };
while (S.player.age < 24 && !S.gameOver) turn();
while (!(S.month === 1)) turn();
let prevHeader = live(), checked = 0, rose = 0, fell = 0;
for (let y = 0; y < 5 && !S.gameOver; y++) {
  const ey = S.year; let header;
  for (let i = 0; i < 12; i++) header = turn();
  const line = cardLine(ey);
  const want = header - prevHeader;
  if (line !== null || want !== 0) { assert.ok(line !== null, 'the card prints a figure for ' + ey); assert.equal(line, said(want), `card for ${ey} equals the header change`); checked++; if (want > 0) rose++; if (want < 0) fell++; }
  prevHeader = header;
  /* a loss the player takes after the turn, before the next year: it lands in the next year's header change and so in the next card */
  if (y === 1) S.money.cash -= 4000000;
  if (y === 3) S.money.cash += 9000000;
}
assert.ok(rose >= 1 && fell >= 1, 'both a rising and a falling year were checked');
assert.ok(checked >= 3, 'years checked: ' + checked);
const nowLine = (ey) => { const t = v.renderYearReviewHtml(S, ey).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); const m = /Net worth now (.+?) (?:Continue|$)/.exec(t); return { now: m ? m[1].trim() : null, delta: /Net worth (grew|fell)/.test(t) }; };
/* A start snapshot a render wrote in the middle of a year, or in another currency, is not the header of that month: the card prints no figure rather than a contradicting one. */
{ const ey = S.year - 1, snap = S.financeHistory.find(h => h.year === ey); assert.ok(snap && cardLine(ey) !== null, 'a turn snapshot gives a figure');
  const keep = { ...snap };
  snap.month = (S.month % 12) + 1; snap.netWorth -= 1538188; assert.equal(cardLine(ey), null, 'a mid-year snapshot prints no change'); { const n = nowLine(ey); assert.equal(n.delta, false); assert.ok(n.now && n.now.startsWith(formatMoney(live(), 'egy', true)), 'it prints the header\'s own figure, no change: ' + n.now + ' vs ' + live()); }
  Object.assign(snap, keep, { currency: 'USD' }); assert.equal(cardLine(ey), null, 'another currency prints no change');
  Object.assign(snap, keep); assert.notEqual(cardLine(ey), null); }
console.log('PASS v222-year-card-equals-header', { checked, rose, fell });
