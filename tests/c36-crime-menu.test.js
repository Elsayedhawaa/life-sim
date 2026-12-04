// c36: the crime list sits behind one collapsed line, and four empty dispute rows become one sentence.
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const v = await import('../src/ui/views.js');
const s=createNewLifeState({country:'egy',seed:77}); ensureExtendedState(s); s.player.age=30; s.year=1997;
const h=v.renderLifestyleTabHtml(s,{lifeSub:'legal'});
const t=h.replace(/<[^>]+>/g,' ');
assert.ok(/<details>\s*<summary><strong>Break the law/.test(h),'crimes are collapsed');
assert.ok(!/Crimes you could commit/.test(t),'old heading');
assert.ok(!/>Do it</.test(h),'old button wording');
assert.equal((t.match(/No dispute on file/g)||[]).length,0,'empty dispute rows');
assert.ok(/No dispute is on file/.test(t),'one sentence instead');
console.log('c36 ok');
