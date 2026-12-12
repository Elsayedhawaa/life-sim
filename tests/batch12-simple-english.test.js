/* Batch12 simple English: remaining hard words in building specs (and a few
   elsewhere) read plain, each renamed row keeps one short help line, and
   ids/numbers/logic are untouched. Judge-pinned words are named and left:
   Mobilisation/Structure/Envelope/Finish stage labels, Chalet + resort land,
   standing 'prime', Municipal fine journal, DEED PRICE, Egyptian finish
   labels (Mahara/Super Lux/Ultra Super Lux) and their exact intl labels,
   Standard elevator / catalogue refusal sentences. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const land = read('src/systems/landSpec.js');
const views = read('src/ui/views.js');
const life = read('src/systems/completeLifeSystems.js');
const biz = read('src/systems/businessAcquisitions.js');
const all = land + views + life + biz;

/* Building specs: hard word gone, plain words in its place. */
for (const [hard, plain] of [
  ['Townhouse row', 'Row of attached homes'],
  ['Apartment building', 'Building of flats'],
  ['Core and shell', 'Bare walls, no finish'],
  ['Semi-finished', 'Half finished'],
  ['Super lux', 'Very fancy finish'],
  ['Ultra super lux', 'Most fancy finish'],
  ['Top him up to return', 'Pay him more to come back'],
  ['Enforce the penalty clause', 'Make him pay the late fine'],
  ['Demolish and redo', 'Knock it down and build again'],
  ['Accept the defect', 'Keep it as it is'],
  ['Local assembler', 'Made locally'],
  ['Sell it for scrap', 'Sell it as old metal'],
  ['Have it stripped out', 'Take it out for good'],
  ['Split air conditioning', 'Air conditioning with a unit outside'],
  ['Gas cylinders', 'Gas bottles'],
  ['Rubbish chute', 'Rubbish drop tube'],
  ['Aluminium sliding windows', 'Metal sliding windows'],
  ['Plastic windows (uPVC)', 'Plastic windows'],
  ['label:\'Lawn\'', 'label:\'Grass\''],
  ['with a deck', 'with a sitting area by it'],
  ['label:\'Hedge\'', 'label:\'Thick bushes\''],
  ['Granite entrance hall', 'Hard stone entrance hall'],
  ['Fitted kitchen', 'Kitchen ready to use'],
  ['No fitted wardrobes', 'No built-in cupboards'],
  ['Horizontal windows', 'Wide windows'],
  ['Arched windows', 'Curved-top windows'],
  ['Wood screens (wood screens)', 'Wood screens over the windows'],
  ['Door with columns', 'Door with tall posts'],
  ["'Patterned tile',0.006", 'Tile with a pattern'],
  ['Glass rail', 'Glass barrier'],
  ['This plot is zoned for', 'This land is for'],
  ['mixed_use:\'mixed use\'', 'shops and homes together'],
  ['Buy the tenant out', 'Pay the tenant to leave'],
  ['Facilitate permit', 'Pay extra to get the permit faster'],
  ['Demolish old building', 'Pull down old building'],
  ['Apply for permit', 'Ask for building permit'],
  ['Build without permit', 'Build with no permit'],
  ['Zoning: ${esc(zoningWord', 'Land is for: ${esc(zoningWord'],
  ['Plot area includes the entire deed', 'The price is for all this land'],
  ['Accepted defect', 'Fault you kept'],
  ['Contractor quality', 'Builder quality'],
  ['Cairo Cream Limestone', 'Cream stone'],
  ['Modern Anthracite & Travertine', 'Dark stone and glass'],
  ['Kensington Heritage Brick', 'Old red brick'],
  ['Not enough cash for demolition', 'Not enough cash to pull the old building down'],
  ['with facilitation', 'with extra pay to speed it up'],
  ['Permit pending,', 'Waiting for the permit answer,'],
  ['maximum municipal', 'biggest allowed'],
  ['Due diligence on', 'Checking ${listing.name} first'],
  ['Review business &amp; purchase', 'Look at the business and buy it'],
  ['Repatriate Permanently', 'Move back for good'],
  ['Legal Residence Accrued', 'Years living here legally'],
  ['Naturalization Citizenship', 'Citizenship after'],
  ['Submit Biometrics', 'Give fingerprints'],
]) {
  assert.ok(!all.includes(hard), 'hard wording still shown: ' + hard);
  assert.ok(all.includes(plain), 'plain wording missing: ' + plain);
}

/* Renamed building rows keep exactly one short plain help line each. */
for (const title of ['What holds it up', 'Shape of the stairs', 'Open sitting area', 'Cupboards for clothes']) {
  assert.ok(views.includes(`row('${title}'`), 'plain row title missing: ' + title);
  const help = views.match(new RegExp(`'${title}': '([^']+)'`));
  assert.ok(help && help[1].length >= 10 && help[1].length <= 110 && !help[1].includes('. '),
    'one short plain help line missing for: ' + title);
}

/* Words only: ids, route keys and numbers are the same as before. */
for (const id of ['townhouse_row', 'apartment_building', 'core_shell', 'semi_finished',
  'super_lux', 'ultra_super_lux', 'top_up', 'penalty', 'accept_defect', 'permit_facilitate',
  'biz-buy-diligence', 'renew-passport']) {
  assert.ok(all.includes(id), 'id changed: ' + id);
}
const { SPEC_FINISH_MULT, BUILD_STAGES, BUILD_ROUTES, SPEC_TYPES } = await import('../src/systems/landSpec.js');
assert.deepEqual(SPEC_FINISH_MULT, { core_shell: 0.46, semi_finished: 0.67, standard: 1.0, super_lux: 1.17, ultra_super_lux: 1.37 });
assert.deepEqual(BUILD_STAGES.map(x => x.share), [0.35, 0.30, 0.20, 0.15]);
assert.deepEqual(Object.keys(BUILD_ROUTES), ['replace', 'top_up', 'wait', 'court', 'accept_delay', 'penalty', 'extra_crews', 'redo', 'accept_defect']);
assert.equal(SPEC_TYPES.find(t => t.id === 'townhouse_row').typeMult, 1.05);

/* Judge-pinned words left as they are (named in the header). */
for (const pinned of ['Mobilisation', 'Envelope', 'Chalet', 'resort land', 'Municipal fine', 'DEED PRICE', 'Standard elevator']) {
  assert.ok(all.includes(pinned), 'pinned word should be left: ' + pinned);
}
console.log('batch12 simple english ok');
