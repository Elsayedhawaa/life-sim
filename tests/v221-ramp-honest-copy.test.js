import assert from'node:assert/strict';import fs from'node:fs';
/* Decision: a 1-2 year loss while demand builds is realistic, so the launch card and the losing banner must say so. */
/* v676: the losing banner moved with the desk rebuild (v554): the ramp note now lives in the business screen, businessScreens.js. */
const v=fs.readFileSync(new URL('../src/ui/businessScreens.js',import.meta.url),'utf8'),b=fs.readFileSync(new URL('../src/systems/businessEngine.js',import.meta.url),'utf8');
assert.ok(/Still building customers[^`]*year or two/.test(v)&&/reach\)\|\|0\)<1\.2/.test(v),'losing banner explains the demand ramp for young trading companies');
assert.ok(/demand usually takes a year or two to build, so early losses are normal/.test(b),'launch card says early losses are normal');
{ const { rampNoteHtml } = await import('../src/ui/businessScreens.js');
  const yes = rampNoteHtml({ enterprise: { stage: 'trading', reach: 0.5 } }, { losing: true });
  assert.ok(/Still building customers/.test(yes), 'a young losing trading company is told early losses are normal');
  assert.equal(rampNoteHtml({ enterprise: { stage: 'trading', reach: 1.5 } }, { losing: true }), '', 'a grown company is not');
  assert.equal(rampNoteHtml({ enterprise: { stage: 'trading', reach: 0.5 } }, { losing: false }), '', 'not while it is making money');
  assert.equal(rampNoteHtml({ enterprise: { stage: 'ready', reach: 0 } }, { losing: true }), '', 'not before it trades'); }
console.log('ok v221 ramp honest copy');
