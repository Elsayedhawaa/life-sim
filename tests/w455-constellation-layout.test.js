// w455: the kinship constellation has no overlaps. Before this, portraits sat on top of each other, name tags
// ran into the centre portrait, and the leftmost tag was cut off at the canvas edge ("udrey · 100%").
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderPeopleTabHtml } = await import('../src/ui/views.js');
const { solveConstellationLayout } = await import('../src/ui/editorialSketches.js');

const NODE_R = 17.5, TAG_W = 78, TAG_H = 14;
const hit = (a, b, gap = 0) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

const TOP = 50; /* the legend line owns the top band of the canvas */
function checkLayout(layout, label) {
  const { width, height, cx, cy, nodes } = layout;
  const circles = nodes.map(n => ({ x: n.x - NODE_R, y: n.y - NODE_R, w: NODE_R * 2, h: NODE_R * 2 }));
  const centre = { x: cx - 27, y: cy - 27, w: 54, h: 54 };
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    /* inside the canvas */
    assert.ok(n.x - NODE_R >= 0 && n.x + NODE_R <= width, `${label}: portrait ${i} leaves the canvas sideways`);
    assert.ok(n.y - NODE_R >= TOP && n.y + NODE_R <= height, `${label}: portrait ${i} leaves the canvas vertically or sits on the legend`);
    assert.ok(n.tag.x >= 0 && n.tag.x + n.tag.w <= width, `${label}: tag ${i} is cut off at the edge`);
    assert.ok(n.tag.y >= 0 && n.tag.y + n.tag.h <= height, `${label}: tag ${i} leaves the canvas`);
    /* the tag belongs to its own portrait */
    assert.equal(Math.round(n.tag.x + n.tag.w / 2), Math.round(n.x), `${label}: tag ${i} is not centred on its portrait`);
    assert.equal(Math.round(n.tag.y), Math.round(n.y + NODE_R + 4), `${label}: tag ${i} drifted off its portrait`);
    /* the centre never touches a portrait or a tag */
    assert.ok(!hit(circles[i], centre), `${label}: portrait ${i} overlaps the centre portrait`);
    assert.ok(!hit(n.tag, centre), `${label}: tag ${i} overlaps the centre portrait`);
    for (let j = i + 1; j < nodes.length; j++) {
      /* v455b: two tags must never sit on each other. A reused grid cell put two people on one spot and drew
         one name tag over another, which showed on screen as faint text behind a neighbour's tag. */
      assert.ok(!hit(n.tag, nodes[j].tag, 1), `${label}: tag ${i} overlaps tag ${j}`);
      assert.ok(!hit(circles[i], circles[j]), `${label}: portraits ${i} and ${j} overlap`);
      assert.ok(!hit(n.tag, nodes[j].tag), `${label}: tags ${i} and ${j} overlap`);
      assert.ok(!hit(n.tag, circles[j]), `${label}: tag ${i} covers portrait ${j}`);
      assert.ok(!hit(nodes[j].tag, circles[i]), `${label}: tag ${j} covers portrait ${i}`);
    }
  }
}

/* A cast of this size is what a played save holds; the clones are only there to fill the diagram. */
function withCast(S, n) {
  const base = Object.values(S.people).find(p => p && p.rel) || Object.values(S.people)[0];
  let i = 0;
  while (Object.keys(S.people).length < n) {
    const id = 'cast' + (i++);
    const clone = JSON.parse(JSON.stringify(base));
    clone.id = id; clone.fullName = 'Cast ' + i; clone.firstName = 'Cast' + i; clone.alive = true;
    S.people[id] = clone;
    if (!Array.isArray(S.relations.friendIds)) S.relations.friendIds = [];
    S.relations.friendIds.push(id);
  }
  return S;
}

/* 1. the real diagram, for every country, at two cast sizes */
let realChecked = 0;
for (const [country, castSize] of [['usa', 9], ['egy', 14], ['deu', 9], ['jpn', 6], ['gbr', 11]]) {
  const S = createNewLifeState({ country, seed: 21, birthYear: 1994, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.player.age = 31; S.year = 2026;
  withCast(S, castSize);
  const html = renderPeopleTabHtml(S, {});
  const svg = html.match(/<svg viewBox="0 0 360 (\d+)"[\s\S]*?<\/svg>/);
  assert.ok(svg, `${country}: no constellation diagram`);
  const height = Number(svg[1]);
  const groups = [...svg[0].matchAll(/<g transform="translate\(([\d.]+), ([\d.]+)\)">\s*<circle cx="0" cy="0" r="17\.5"/g)].map(m => ({ x: Number(m[1]), y: Number(m[2]) }));
  const tags = [...svg[0].matchAll(/<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="(\d+)" height="14"/g)].map(m => ({ x: Number(m[1]), y: Number(m[2]), w: Number(m[3]), h: 14 }));
  assert.ok(groups.length > 0, `${country}: no portraits placed`);
  assert.equal(tags.length, groups.length, `${country}: ${tags.length} tags for ${groups.length} portraits`);
  /* the tag rect is drawn in the portrait's own group, so its stored x/y are group-local */
  const nodes = groups.map((g, i) => ({ x: g.x, y: g.y, tag: { x: g.x + tags[i].x, y: g.y + tags[i].y, w: tags[i].w, h: 14 } }));
  const cx = Number((svg[0].match(/<circle cx="(\d+)" cy="(\d+)" r="27"/) || [])[1]);
  const cy = Number((svg[0].match(/<circle cx="(\d+)" cy="(\d+)" r="27"/) || [])[2]);
  checkLayout({ width: 360, height, cx, cy, nodes }, `${country} rendered`);
  for (const n of nodes) assert.ok(n.y - NODE_R >= TOP, `${country}: a portrait covers the ring names`);
  realChecked += nodes.length;
}
assert.ok(realChecked >= 20, `only ${realChecked} rendered portraits checked`);

/* 2. bigger casts than any single save holds, through the same solver the screen uses */
for (const count of [9, 16, 24]) {
  const synthetic = Array.from({ length: count }, (_, i) => {
    const ring = i < 4 ? 42 : i < 10 ? 76 : 108;
    const ang = (i / count) * Math.PI * 2;
    return { p: { id: 'p' + i }, x: 180 + Math.cos(ang) * ring * 1.42, y: 176 + Math.sin(ang) * ring * 0.6 };
  });
  const height = Math.min(560, 300 + Math.max(0, count - 8) * 16);
  const layout = solveConstellationLayout(synthetic, { cx: 180, cy: 176, width: 360, height, nodeR: NODE_R, tagW: TAG_W, tagH: TAG_H, top: TOP });
  checkLayout(layout, `cast of ${count}`);
}

/* 3. v455 should-fix (reviewer, agreed): the tag used to be a fixed 78px, and Maximilian, Abdelrahman and
   Chukwuemeka ran past its edge (the longest measured 89px in the browser). The tag width is now measured
   from the label, so every rendered label must fit inside its own rect, and the full label must still be on
   the node as its <title> whenever the drawing had to shorten it. */
const LONG_NAMES = ['Maximilian', 'Abdelrahman', 'Chukwuemeka', 'Bartholomew', 'Konstantinos'];
let fitChecked = 0;
for (const country of ['deu', 'egy', 'usa']) {
  const S = createNewLifeState({ country, seed: 33, birthYear: 1994, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.player.age = 31; S.year = 2026;
  withCast(S, 10);
  const orbit = Object.values(S.people).filter(p => p && p.id !== 'player' && p.rel);
  orbit.slice(0, LONG_NAMES.length).forEach((p, i) => { p.firstName = LONG_NAMES[i]; p.fullName = LONG_NAMES[i] + ' Test'; });
  const html = renderPeopleTabHtml(S, {});
  const svg = html.match(/<svg viewBox="0 0 360 (\d+)"[\s\S]*?<\/svg>/);
  assert.ok(svg, country + ': no constellation diagram with long names');
  const tags = [...svg[0].matchAll(/<g transform="translate\((-?[\d.]+), (-?[\d.]+)\)">[\s\S]*?<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="(\d+)" height="14"[\s\S]*?font-size="9\.2"[^>]*>([^<]*)<\/text>\s*<title>([^<]*)<\/title>\s*<\/g>/g)]
    .map(m => ({ nodeX: Number(m[1]), nodeY: Number(m[2]), x: Number(m[3]), y: Number(m[4]), w: Number(m[5]), text: m[6], full: m[7] }));
  assert.ok(tags.length >= 5, country + ': only ' + tags.length + ' tags parsed with long names');
  for (const tag of tags) {
    fitChecked++;
    const drawn = tag.text.length * 5.05;
    assert.ok(drawn <= tag.w - 6, country + ': "' + tag.text + '" needs ' + drawn.toFixed(0) + 'px in a ' + tag.w + 'px tag');
    assert.ok(tag.full.length > 0, country + ': a tag lost its full name');
    /* A name that fits in the widest tag the layout allows must be drawn in full. Under a fixed 78px tag the
       label was ellipsized instead, which is the regression this guards: Maximilian needs about 88px. */
    if (tag.full.length * 5.05 <= 92) assert.equal(tag.text, tag.full, country + ': "' + tag.full + '" was shortened although the tag could hold it');
    assert.ok(tag.full.endsWith(tag.text.slice(tag.text.indexOf(' \u00b7 '))), country + ': the drawn label and the full name disagree: ' + tag.text + ' vs ' + tag.full);
  }
  assert.ok(tags.some(tag => tag.text.includes('\u2026') || LONG_NAMES.some(n => tag.text.startsWith(n))), country + ': no long name reached the diagram');
}
assert.ok(fitChecked >= 15, 'only ' + fitChecked + ' long-name tags checked');

/* 4. v455b: a cast big enough that the grid has to seat every person. The grid used to wrap with
   cells[i % cells.length], which put two people on one spot and drew one name tag over another; on screen
   that read as faint text behind a neighbour's tag. Twenty-three people is the largest cast the three rings
   can hold (eight each), so it is the worst case the screen can actually produce. */
const BIG_NAMES = ['Guinevere', 'Venkatesh', 'Maximilian', 'Abdelrahman', 'Chukwuemeka', 'Bartholomew', 'Konstantinos', 'Anastasia', 'Wilhelmina', 'Oluwaseun', 'Srinivas', 'Gwendolyn', 'Theodore', 'Isabella', 'Rajaratnam', 'Fatimah', 'Kwabena', 'Santiago', 'Yelizaveta', 'Muhammad', 'Ozymandias', 'Priscilla', 'Tashi'];
let bigTags = 0;
for (const country of ['deu', 'egy']) for (const theme of ['light', 'dark']) {
  localStorage.setItem('world_life_2_theme', theme);
  const S = createNewLifeState({ country, seed: 21, birthYear: 1994, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.player.age = 31; S.year = 2026;
  const base = Object.values(S.people).find(p => p && p.rel) || Object.values(S.people)[0];
  const mk = i => {
    const id = 'big' + i;
    const clone = JSON.parse(JSON.stringify(base));
    clone.id = id; clone.firstName = BIG_NAMES[i % BIG_NAMES.length]; clone.fullName = clone.firstName + ' Test'; clone.alive = true;
    S.people[id] = clone;
    return id;
  };
  S.relations.childIds = Array.from({ length: 7 }, (_, i) => mk(i));
  S.relations.siblingIds = Array.from({ length: 6 }, (_, i) => mk(10 + i));
  S.relations.friendIds = Array.from({ length: 8 }, (_, i) => mk(20 + i));
  const html = renderPeopleTabHtml(S, {});
  const svg = html.match(/<svg viewBox="0 0 360 (\d+)"[\s\S]*?<\/svg>/);
  assert.ok(svg, country + ' ' + theme + ': no diagram for the 23-person cast');
  const height = Number(svg[1]);
  const groups = [...svg[0].matchAll(/<g transform="translate\((-?[\d.]+), (-?[\d.]+)\)">\s*<circle cx="0" cy="0" r="17\.5"/g)].map(m => ({ x: Number(m[1]), y: Number(m[2]) }));
  const rects = [...svg[0].matchAll(/<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="(\d+)" height="14"/g)].map(m => ({ x: Number(m[1]), y: Number(m[2]), w: Number(m[3]) }));
  assert.ok(groups.length >= 20, country + ' ' + theme + ': only ' + groups.length + ' portraits for a 23-person cast');
  const tags = rects.map((r, i) => ({ x: groups[i].x + r.x, y: groups[i].y + r.y, w: r.w, h: 14 }));
  for (let i = 0; i < tags.length; i++) {
    assert.ok(tags[i].x >= 0 && tags[i].x + tags[i].w <= 360, country + ' ' + theme + ': tag ' + i + ' leaves the canvas');
    assert.ok(tags[i].y >= TOP && tags[i].y + tags[i].h <= height, country + ' ' + theme + ': tag ' + i + ' leaves the canvas');
    for (let j = i + 1; j < tags.length; j++) {
      assert.ok(!hit(tags[i], tags[j], 1), country + ' ' + theme + ': tag ' + i + ' overlaps tag ' + j);
    }
  }
  bigTags += tags.length;
}
assert.ok(bigTags >= 80, 'only ' + bigTags + ' tags checked on the biggest casts');
console.log(`w455 constellation layout: ok (${realChecked} rendered portraits, casts of 9, 16 and 24, ${fitChecked} long-name tags, ${bigTags} tags on the 23-person casts)`);
