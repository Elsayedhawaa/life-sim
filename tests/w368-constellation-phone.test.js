import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderSocialConstellationSvg } from '../src/ui/editorialSketches.js';

/* W368 — the kinship constellation redrawn for the 390px column.
   The diagram used to be an 840x304 canvas squeezed into the phone column, so
   every portrait came out around 7px and the name tags around 3px, with the
   fixed 268px height letterboxing the drawing. These checks pin the things a
   future restyle could quietly undo: the phone-sized canvas, portrait nodes,
   readable name tags, the ring names and both legend lines. */

const mk = () => {
  const s = createNewLifeState({ seed: 41, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4; s.player.age = 40; s.pacing = 'monthly';
  return s;
};

{
  const s = mk();
  const svg = renderSocialConstellationSvg(s);
  assert.ok(!/undefined|NaN/.test(svg), 'no leaked values in the diagram');
  assert.match(svg, /viewBox="0 0 360 300"/, 'the canvas is sized for the phone column');
  assert.match(svg, /width:100%;max-width:520px;height:auto/, 'the drawing scales instead of letterboxing');
  assert.ok(!/height="268"/.test(svg), 'the fixed 268px height is gone');
  assert.match(svg, /<image[^>]+width="32" height="32"/, 'orbit portraits are phone-sized, not 27px on an 840 canvas');
  assert.match(svg, /<image[^>]+width="48" height="48"/, 'the player portrait is phone-sized');
  assert.match(svg, /font-size="9\.2"/, 'name tags are set at a readable size');
  assert.ok(svg.includes('YOUR HOUSEHOLD') && svg.includes('YOUR FAMILY') && svg.includes('FRIENDS \&amp; WORK'), 'all three ring names survive');
  assert.match(svg, /letter-spacing="0\.5"/, 'the ring names sit in the top legend line');
  assert.ok(svg.includes('Deep Bond (70%+)') && svg.includes('Open Promise'), 'the bond legend keeps both lines');
  /* v455: the tag rect is drawn in the portrait's own group, so its x and y are group-local and the tag
     sits just under its portrait instead of at a fixed y="20". */
  const tags = [...svg.matchAll(/<g transform="translate\((-?[\d.]+), (-?[\d.]+)\)">\s*<circle cx="0" cy="0" r="17\.5"[\s\S]*?<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="(\d+)" height="14"/g)]
    .map(m => ({ nodeX: Number(m[1]), nodeY: Number(m[2]), tagX: Number(m[3]), tagY: Number(m[4]) }));
  assert.ok(tags.length >= 2, 'every orbit node carries a name tag');
  const svgHeight = Number((svg.match(/viewBox="0 0 360 (\d+)"/) || [])[1]);
  for (const t of tags) {
    const left = t.nodeX + t.tagX;
    const top = t.nodeY + t.tagY;
    assert.ok(left >= 0 && left + 78 <= 360, `name tag stays inside the canvas (left=${left.toFixed(1)})`);
    assert.ok(top >= 0 && top + 14 <= svgHeight, `name tag stays inside the canvas (top=${top.toFixed(1)})`);
  }
  const portraits = (svg.match(/assets\/portraits\//g) || []).length;
  assert.ok(portraits >= 3, 'the player and the orbiting people all keep their ink portraits');
}

console.log('w368 constellation phone layout: ok');
